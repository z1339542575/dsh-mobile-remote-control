// 移动远控 · 反向代理 + 访问门控
//
// DSH 的 /api 浏览器信任栅栏只认 loopback。本代理监听 0.0.0.0，把入站 Host/Origin
// 改写成 127.0.0.1:<dshPort> 后转发给本机 dsh web，HTTP 与 WebSocket 全透传。
// 于是手机在局域网或公网隧道里看到的仍是完整的 DSH 界面，会话、审批、提问都能操作。

import { createServer, request as httpRequest } from 'node:http';
import { connect as netConnect } from 'node:net';
import { createHash, timingSafeEqual } from 'node:crypto';

const COOKIE = 'mr_token';
const COOKIE_AGE = 30 * 24 * 60 * 60;

// 非安全上下文（http://LAN-IP）缺少的浏览器 API，以及远程页面识别宿主所需的 transport。
// 只在缺失时补齐，不覆盖宿主自带实现。
const INJECT = `<script data-mobile-remote-shim="1">!function(){try{
if(self.crypto&&!self.crypto.randomUUID){self.crypto.randomUUID=function(){var b=new Uint8Array(16);self.crypto.getRandomValues(b);b[6]=b[6]&15|64;b[8]=b[8]&63|128;var h='';for(var i=0;i<16;i++){var x=b[i].toString(16);h+=(x.length<2?'0':'')+x;if(i===3||i===5||i===7||i===9)h+='-'}return h}}
if(self.AbortSignal&&!self.AbortSignal.any){self.AbortSignal.any=function(list){var c=new AbortController(),a=Array.from(list||[]),done=false;function clean(){a.forEach(function(s,i){try{s.removeEventListener('abort',h[i])}catch(e){}})}var h=a.map(function(s){return function(){if(done)return;done=true;clean();try{c.abort(s.reason)}catch(e){c.abort()}}});a.forEach(function(s,i){if(s.aborted)h[i]();else s.addEventListener('abort',h[i],{once:true})});return c.signal}}
var K='__DSH_TRANSPORT__',cur=globalThis[K];function patch(t){try{if(t&&typeof t==='object'){if(typeof t.createApiClient!=='function')Object.defineProperty(t,'createApiClient',{value:function(){return null},writable:true,configurable:true});if(t.ownsHost!==true)Object.defineProperty(t,'ownsHost',{value:true,writable:true,configurable:true,enumerable:true})}}catch(e){}return t}
cur=patch(cur===undefined?{ownsHost:true}:cur);Object.defineProperty(globalThis,K,{configurable:true,enumerable:true,get:function(){return cur},set:function(t){cur=patch(t)}})
try{if(/[?&]token=/.test(location.search)){var u=new URL(location.href);u.searchParams.delete('token');history.replaceState(null,'',u.pathname+u.search+u.hash)}}catch(e){}
}catch(e){}}();</script>`;

const HOP_BY_HOP = new Set([
  'connection', 'keep-alive', 'proxy-authenticate', 'proxy-authorization',
  'te', 'trailer', 'transfer-encoding', 'upgrade',
]);

/** 把 Host（可能带端口）拆成主机名。 */
function hostName(host) {
  const h = String(host ?? '').trim().toLowerCase();
  if (h.startsWith('[')) {
    const end = h.indexOf(']');
    return end >= 0 ? h.slice(1, end) : h;
  }
  return h.replace(/:\d+$/, '');
}

const PRIVATE_IPV4 = /^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.|100\.(?:6[4-9]|[7-9]\d|1(?:0\d|1\d|2[0-7]))\.)/;
const LOOPBACK_ADDR = /^(?:127\.|::1$|::ffff:127\.)/;

function isLoopbackName(name) {
  return name === '127.0.0.1' || name === 'localhost' || name === '::1' || name.endsWith('.localhost');
}

/**
 * 访问等级必须来自传输事实，而不是客户端可伪造的 Host 头：
 * - 回环连接 + 回环 Host → 本机/局域网页面
 * - 回环连接 + 其它 Host → 本地隧道代理回连（公网）
 * - 非回环连接 + 私网 Host → 局域网
 * - 公网隧道域名（active tunnel / manual URL）→ 公网
 */
export function classifyRequest(req, { lanOverride = '', publicHosts = [] } = {}) {
  const name = hostName(req.headers?.host);
  const remote = String(req.socket?.remoteAddress ?? '');
  const cf = Boolean(req.headers?.['cf-connecting-ip'] || req.headers?.['cf-visitor'] || req.headers?.['cf-ray']);
  if (cf) return 'public';
  const knownPublic = publicHosts.map((h) => hostName(h)).filter(Boolean);
  if (name && knownPublic.includes(name)) return 'public';
  if (LOOPBACK_ADDR.test(remote)) {
    return isLoopbackName(name) ? 'lan' : 'public';
  }
  const override = hostName(lanOverride);
  if ((name && PRIVATE_IPV4.test(name)) || name.endsWith('.local') || name.endsWith('.lan')) return 'lan';
  if (override && override === name) return 'lan';
  return 'public';
}

/** 兼容旧命名（测试/外部引用）。 */
export function classifyHost(host, lanOverride = '') {
  const name = hostName(host);
  if (isLoopbackName(name)) return 'lan';
  if (PRIVATE_IPV4.test(name) || name.endsWith('.local') || name.endsWith('.lan')) return 'lan';
  const override = hostName(lanOverride);
  if (override && override === name) return 'lan';
  return 'public';
}

/** 只信任真实 Cloudflare 边缘注入的头；自定义隧道不参与。 */
function clientIp(req) {
  const addr = String(req.socket?.remoteAddress ?? '');
  const cf = req.headers['cf-ray'] || req.headers['cf-visitor'];
  if (LOOPBACK_ADDR.test(addr) && cf) {
    return String(req.headers['cf-connecting-ip'] ?? '').trim() || addr;
  }
  return addr || 'unknown';
}

function cookieValue(pin, sessionKey) {
  return createHash('sha256').update(`${pin}:${sessionKey}`).digest('hex');
}

function safeEqual(a, b) {
  const aa = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  return aa.length === bb.length && timingSafeEqual(aa, bb);
}

function parseCookies(header) {
  const out = {};
  for (const part of String(header ?? '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = part.slice(i + 1).trim();
  }
  return out;
}

function isHttps(req, kind) {
  if (String(req.headers['x-forwarded-proto'] ?? '').includes('https')) return true;
  if (String(req.headers['cf-visitor'] ?? '').includes('https')) return true;
  return kind === 'public' && hostName(req.headers.host).endsWith('.trycloudflare.com');
}

function loginPage(where, error = '', retryAfter = 0) {
  const err = error === 'locked'
    ? `尝试次数过多，请 ${retryAfter} 秒后重试 / Too many attempts, retry in ${retryAfter}s`
    : error ? '密码错误，请重试 / Wrong PIN, try again' : '';
  return `<!doctype html><html lang="zh"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>移动远控 · 访问验证</title><style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#f4f6f8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#1f2937}
.card{width:calc(100% - 40px);max-width:340px;background:#fff;border:1px solid #e5e7eb;border-radius:16px;padding:26px 22px;text-align:center;box-shadow:0 8px 30px rgba(0,0,0,.06)}
h1{font-size:18px;margin:0 0 6px}p{font-size:13px;color:#6b7280;margin:0 0 18px;line-height:1.6}
input{width:100%;padding:12px;font-size:20px;letter-spacing:6px;text-align:center;border:1px solid #d1d5db;border-radius:10px;outline:none;margin-bottom:12px}
input:focus{border-color:#4f6ef7;box-shadow:0 0 0 2px rgba(79,110,247,.18)}
button{width:100%;padding:12px;font-size:15px;color:#fff;background:#4f6ef7;border:0;border-radius:10px;cursor:pointer}
.err{color:#dc2626;font-size:12px;min-height:18px;margin-bottom:6px}
</style></head><body><form class="card" method="post" action="/mobile-remote/login">
<h1>移动远控</h1><p>${where}受访问密码保护 / ${where} is protected by an access PIN</p>
<div class="err">${err}</div>
<input name="pin" type="password" inputmode="text" autocomplete="current-password" maxlength="64" autofocus required>
<button type="submit">进入 DSH / Continue</button>
</form></body></html>`;
}

function createLimiter() {
  const fails = new Map();
  const locks = new Map();
  const WINDOW = 60_000;
  const MAX = 5;
  const LOCK = 60_000;
  let lastSweep = Date.now();
  function sweep(now) {
    if (now - lastSweep < WINDOW) return;
    lastSweep = now;
    for (const [k, v] of fails) if (now - v.at > WINDOW) fails.delete(k);
    for (const [k, until] of locks) if (until <= now) locks.delete(k);
  }
  return {
    status(ip) {
      const now = Date.now();
      sweep(now);
      const until = locks.get(ip) ?? 0;
      if (until > now) return { locked: true, retryAfter: Math.ceil((until - now) / 1000) };
      return { locked: false, retryAfter: 0 };
    },
    fail(ip) {
      const now = Date.now();
      const rec = fails.get(ip);
      if (!rec || now - rec.at > WINDOW) fails.set(ip, { at: now, count: 1 });
      else rec.count += 1;
      if ((fails.get(ip)?.count ?? 0) >= MAX) locks.set(ip, now + LOCK);
    },
    clear(ip) { fails.delete(ip); locks.delete(ip); },
  };
}

function readBody(req, limit = 16 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) { reject(new Error('too large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function rewriteHeaders(req, dshPort, { upgrade = false } = {}) {
  const headers = {};
  for (const [k, v] of Object.entries(req.headers)) {
    if (HOP_BY_HOP.has(k) && !upgrade) continue;
    if (upgrade && ['proxy-authenticate', 'proxy-authorization', 'te', 'trailer', 'transfer-encoding'].includes(k)) continue;
    if (v === undefined) continue;
    headers[k] = v;
  }
  const authority = `127.0.0.1:${dshPort}`;
  headers.host = authority;
  headers.origin = `http://${authority}`;
  headers.referer = `http://${authority}/`;
  delete headers['accept-encoding']; // 不压缩，才能往 HTML 注入补丁
  delete headers['sec-fetch-site'];
  delete headers['sec-fetch-mode'];
  headers['x-mobile-remote-proxy'] = '1'; // 标记经代理到达，Host 已被改写，不可视为真实 loopback
  if (upgrade) {
    headers.connection = 'Upgrade';
    headers.upgrade = req.headers.upgrade ?? 'websocket';
  }
  return headers;
}

function injectHtml(html) {
  if (html.includes('data-mobile-remote-shim=')) return html;
  const i = html.toLowerCase().indexOf('</head>');
  if (i >= 0) return html.slice(0, i) + INJECT + html.slice(i);
  return INJECT + html;
}

/**
 * @param {object} opts
 * @param {number} opts.port 代理监听端口
 * @param {number} opts.dshPort dsh web 端口
 * @param {object} opts.auth { sessionKey, getPin(kind), isProtected(kind), credentialKind(kind) }
 * @param {() => boolean} [opts.lanEnabled]
 * @param {() => string} [opts.lanOverride]
 * @param {() => string} [opts.launchToken]
 */
export async function createProxy({ port, host = '0.0.0.0', dshPort, auth, lanEnabled = () => true, lanOverride = () => '', publicHosts = () => [], lanRequireAuth = () => false, launchToken = () => '', log = console }) {
  const limiter = createLimiter();
  const server = createServer();

  function authorize(req, url, kind) {
    const pin = auth.getPin(kind);
    if (!auth.isProtected(kind) && !(kind === 'lan' && lanRequireAuth())) return { ok: true, pin };
    const cookies = parseCookies(req.headers.cookie);
    const expected = cookieValue(pin, auth.sessionKey);
    if (safeEqual(cookies[COOKIE], expected)) return { ok: true, pin };
    const token = url.searchParams.get('token');
    if (token && safeEqual(token, pin)) return { ok: true, pin, tokenInUrl: true };
    return { ok: false, pin, tokenProvided: Boolean(token) };
  }

  function setCookie(res, pin, kind, req) {
    const secure = isHttps(req, kind) ? '; Secure' : '';
    res.setHeader('set-cookie', `${COOKIE}=${cookieValue(pin, auth.sessionKey)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${COOKIE_AGE}${secure}`);
  }

  async function handle(req, res) {
    try {
      const url = new URL(req.url, `http://${req.headers.host ?? 'localhost'}`);
      const kind = classifyRequest(req, { lanOverride: lanOverride(), publicHosts: publicHosts() });
      if (kind === 'lan' && !lanEnabled()) {
        res.writeHead(403, { 'content-type': 'text/plain; charset=utf-8' });
        res.end('LAN access is disabled / 局域网访问已关闭');
        return;
      }
      const ip = clientIp(req);

      if (url.pathname === '/mobile-remote/login') {
        if (req.method !== 'POST') {
          res.writeHead(405, { 'content-type': 'text/plain' }); res.end('method not allowed'); return;
        }
        const lock = limiter.status(ip);
        if (lock.locked) {
          res.writeHead(429, { 'content-type': 'text/html; charset=utf-8' });
          res.end(loginPage(kind === 'public' ? '此公网地址 / This public address' : '此局域网地址 / This LAN address', 'locked', lock.retryAfter));
          return;
        }
        let body = '';
        try { body = await readBody(req); } catch { /* empty */ }
        const params = new URLSearchParams(body);
        const pin = auth.getPin(kind);
        if (safeEqual(params.get('pin'), pin)) {
          limiter.clear(ip);
          const next = params.get('next');
          let target = '/';
          if (next && next.startsWith('/')) {
            try {
              const u = new URL(next, `http://${req.headers.host ?? 'localhost'}`);
              if (u.origin === `http://${req.headers.host ?? 'localhost'}`) target = u.pathname + u.search;
            } catch { /* keep / */ }
          }
          setCookie(res, pin, kind, req);
          res.writeHead(302, { location: target });
          res.end();
        } else {
          limiter.fail(ip);
          const lock2 = limiter.status(ip);
          res.writeHead(lock2.locked ? 429 : 200, { 'content-type': 'text/html; charset=utf-8' });
          res.end(loginPage(kind === 'public' ? '此公网地址 / This public address' : '此局域网地址 / This LAN address', lock2.locked ? 'locked' : 'bad', lock2.retryAfter));
        }
        return;
      }

      const result = authorize(req, url, kind);
      if (!result.ok) {
        if (result.tokenProvided) {
          limiter.fail(ip);
          const lock = limiter.status(ip);
          if (lock.locked) {
            res.writeHead(429, { 'content-type': 'text/plain; charset=utf-8' });
            res.end(`Too many attempts / 尝试次数过多，请 ${lock.retryAfter}s 后重试`);
            return;
          }
        }
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
        res.end(loginPage(kind === 'public' ? '此公网地址 / This public address' : '此局域网地址 / This LAN address'));
        return;
      }
      let extraCookie = null;
      if (result.tokenInUrl) {
        extraCookie = `${COOKIE}=${cookieValue(result.pin, auth.sessionKey)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${COOKIE_AGE}${isHttps(req, kind) ? '; Secure' : ''}`;
        url.searchParams.delete('token');
      }

      // 首次进入 dsh web 时补一次浏览器会话 token（新版 dsh 要求 ?token= 换 cookie）。
      let upstreamPath = url.pathname + url.search;
      const hasDshCookie = /(?:^|;)\s*dsh[^=]*=/.test(String(req.headers.cookie ?? ''));
      if (!hasDshCookie && url.pathname === '/' && typeof launchToken === 'function') {
        const token = launchToken();
        if (token) {
          const u = new URL(upstreamPath, 'http://localhost');
          u.searchParams.set('token', token);
          upstreamPath = u.pathname + u.search;
        }
      }

      const headers = rewriteHeaders(req, dshPort);
      const upstream = httpRequest({ host: '127.0.0.1', port: dshPort, method: req.method, path: upstreamPath, headers });
      upstream.on('response', (up) => {
        const outHeaders = {};
        for (const [k, v] of Object.entries(up.headers)) {
          if (HOP_BY_HOP.has(k)) continue;
          if (k === 'location' && typeof v === 'string' && v.includes(`127.0.0.1:${dshPort}`)) {
            outHeaders[k] = v.replaceAll(`127.0.0.1:${dshPort}`, req.headers.host ?? 'localhost');
          } else outHeaders[k] = v;
        }
        if (extraCookie) {
          const existing = outHeaders['set-cookie'];
          outHeaders['set-cookie'] = existing
            ? (Array.isArray(existing) ? [...existing, extraCookie] : [existing, extraCookie])
            : extraCookie;
        }
        const isHtml = String(up.headers['content-type'] ?? '').includes('text/html');
        if (isHtml) {
          delete outHeaders['content-length'];
          delete outHeaders['content-encoding'];
          res.writeHead(up.statusCode ?? 200, outHeaders);
          const chunks = [];
          up.on('data', (c) => chunks.push(c));
          up.on('end', () => {
            res.end(injectHtml(Buffer.concat(chunks).toString('utf8')));
          });
        } else {
          res.writeHead(up.statusCode ?? 200, outHeaders);
          up.pipe(res);
        }
      });
      upstream.on('error', (err) => {
        if (!res.headersSent) res.writeHead(502, { 'content-type': 'text/plain; charset=utf-8' });
        res.end(`DSH upstream unavailable / 无法连接 DSH: ${err.message}`);
      });
      req.on('aborted', () => upstream.destroy());
      if (['POST', 'PUT', 'PATCH'].includes(req.method)) req.pipe(upstream);
      else upstream.end();
    } catch (err) {
      if (!res.headersSent) res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' });
      res.end(String(err?.message ?? err));
    }
  }

  server.on('request', handle);

  server.on('upgrade', (req, socket, head) => {
    try {
      const url = new URL(req.url, `http://${req.headers.host ?? 'localhost'}`);
      const kind = classifyRequest(req, { lanOverride: lanOverride(), publicHosts: publicHosts() });
      if (kind === 'lan' && !lanEnabled()) { socket.destroy(); return; }
      const ip = clientIp(req);
      const lock = limiter.status(ip);
      if (lock.locked) {
        socket.write('HTTP/1.1 429 Too Many Requests\r\nConnection: close\r\nContent-Length: 0\r\n\r\n');
        socket.destroy();
        return;
      }
      const result = authorize(req, url, kind);
      if (!result.ok) {
        if (result.tokenProvided) limiter.fail(ip);
        socket.write('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\nContent-Length: 0\r\n\r\n');
        socket.destroy();
        return;
      }
      url.searchParams.delete('token');
      const upstreamPath = url.pathname + url.search;
      const headers = rewriteHeaders(req, dshPort, { upgrade: true });
      const upstream = netConnect(dshPort, '127.0.0.1', () => {
        const lines = [`${req.method} ${upstreamPath} HTTP/1.1`];
        for (const [k, v] of Object.entries(headers)) {
          if (Array.isArray(v)) for (const item of v) lines.push(`${k}: ${item}`);
          else lines.push(`${k}: ${v}`);
        }
        upstream.write(lines.join('\r\n') + '\r\n\r\n');
        if (head && head.length) upstream.write(head);
        req.pipe(upstream);
        upstream.pipe(socket);
      });
      upstream.on('error', () => socket.destroy());
      socket.on('error', () => upstream.destroy());
    } catch {
      socket.destroy();
    }
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => { server.off('error', reject); resolve(); });
  });

  log.info?.('mobile-remote: proxy listening on %s:%d → 127.0.0.1:%d', host, server.address().port, dshPort);
  return {
    port: server.address().port,
    close: () => new Promise((resolve) => server.close(() => resolve())),
  };
}
