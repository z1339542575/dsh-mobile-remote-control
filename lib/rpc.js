// 移动远控 · Host ↔ Client RPC 通道（仅本机 loopback 可调）
import { createRequire } from 'node:module';
import { networkInterfaces, homedir } from 'node:os';
import { join } from 'node:path';
import { readdirSync } from 'node:fs';

const require = createRequire(import.meta.url);
// 本地目录安装是 symlink：import.meta.url 指向 workspace，那里没有依赖。
// DSH 进程不带 DSH_PROFILE_* 环境变量，所以直接扫描安装目录解析 qrcode。
const requireFrom = [require];
function profileDirs() {
  const base = process.env.DSH_HOME
    ? join(process.env.DSH_HOME, 'profiles')
    : join(homedir(), '.dsh', 'profiles');
  try {
    return readdirSync(base, { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .map((e) => join(base, e.name));
  } catch { return []; }
}
function loadQrcode() {
  for (const r of requireFrom) {
    try { return r('qrcode'); } catch { /* next */ }
  }
  for (const dir of profileDirs()) {
    try { return require(join(dir, 'node_modules', 'qrcode')); } catch { /* next */ }
  }
  return null;
}
const CHANNEL = '/mobile-remote';
const BODY_MAX = 1 * 1024 * 1024;
const LOOPBACK = new Set(['127.0.0.1', 'localhost', '::1']);

const qrCache = new Map();
async function qr(text) {
  if (!text) return null;
  if (qrCache.has(text)) return qrCache.get(text);
  const p = (async () => {
    try {
      const QRCode = loadQrcode();
      if (!QRCode) return null;
      return await QRCode.toDataURL(text, { errorCorrectionLevel: 'M', margin: 1, width: 220, type: 'image/png' });
    } catch { return null; }
  })();
  qrCache.set(text, p);
  if (qrCache.size > 8) qrCache.delete(qrCache.keys().next().value);
  return p;
}

function ok(value) { return { ok: true, value }; }
function fail(message) {
  return { ok: false, error: { code: 'bad-request', message: String(message), details: { issues: [{ message: String(message) }] } } };
}

function trustedLoopback(req) {
  const host = String(req.headers.host ?? '').split(':')[0];
  if (!LOOPBACK.has(host)) return false;
  if (req.headers['sec-fetch-site'] === 'cross-site') return false;
  const origin = req.headers.origin;
  if (!origin) return true;
  try { return new URL(origin).host === req.headers.host; } catch { return false; }
}

function selectLanIp(override = '') {
  if (override) return override;
  const candidates = [];
  const ifaces = networkInterfaces() ?? {};
  for (const [name, addrs] of Object.entries(ifaces)) {
    for (const a of addrs ?? []) {
      if (a.family !== 'IPv4' || a.internal) continue;
      if (!a.address || a.address.startsWith('127.') || a.address.startsWith('169.254.')) continue;
      let score = 0;
      if (/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a.address)) score += 100;
      if (/^(wlan|wi-?fi|ethernet|en\d|eth\d|以太网|无线|有线)/i.test(name)) score += 20;
      if (/(vpn|tailscale|zerotier|vmware|virtualbox|docker|wsl|teredo|hamachi)/i.test(name)) score -= 50;
      candidates.push({ ip: a.address, score, order: candidates.length });
    }
  }
  candidates.sort((a, b) => b.score - a.score || a.order - b.order);
  return candidates[0]?.ip ?? null;
}

function listLanIps() {
  const out = [];
  for (const addrs of Object.values(networkInterfaces() ?? {})) {
    for (const a of addrs ?? []) {
      if (a.family !== 'IPv4' || a.internal || !a.address) continue;
      if (a.address.startsWith('127.') || a.address.startsWith('169.254.')) continue;
      if (!out.includes(a.address)) out.push(a.address);
    }
  }
  return out;
}

function bridge(req, res, handler, log) {
  const abort = new AbortController();
  res.on('close', () => { if (!res.writableEnded) abort.abort(); });
  const declared = Number(req.headers['content-length'] ?? 0);
  if (declared > BODY_MAX) { res.writeHead(413); res.end(); req.destroy(); return; }
  const chunks = [];
  let size = 0;
  (async () => {
    for await (const chunk of req) {
      size += chunk.length;
      if (size > BODY_MAX) { res.writeHead(413); res.end(); req.destroy(); return; }
      chunks.push(chunk);
    }
    let body;
    try { body = chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}; }
    catch { body = {}; }
    const rpcId = typeof body.rpcId === 'string' ? body.rpcId : 'invalid-request';
    const method = typeof body.method === 'string' ? body.method : '';
    const endpoint = new URL(req.url, 'http://localhost').pathname.slice(CHANNEL.length + 1);
    let result;
    if (rpcId === 'invalid-request' || !method || method !== endpoint) {
      result = fail('invalid client-request message');
    } else {
      try { result = await handler(method, body.payload ?? {}, abort.signal, req); }
      catch (err) { log.error?.('mobile-remote: rpc %s failed: %s', method, err?.message ?? err); result = fail(err?.message ?? String(err)); }
    }
    const payload = JSON.stringify({ type: 'server-response', rpcId, result });
    res.writeHead(200, { 'content-type': 'application/json', 'content-length': Buffer.byteLength(payload) });
    res.end(payload);
  })().catch((err) => {
    if (!res.headersSent) { res.writeHead(500); res.end(String(err?.message ?? err)); }
  });
}

export function installRpc(ctx, handlers, log = console) {
  const handler = async (endpoint, payload, signal, req) => {
    if (signal?.aborted) return fail('cancelled');
    const proxied = req?.headers?.['x-mobile-remote-proxy'] === '1';
    // 经反向代理到达的请求 Host 已被改写为 loopback，不能当作本机管理请求。
    // 远端只允许读取状态和「关闭公网」；其余会改变安全等级或主机配置的操作仅限本机。
    if (proxied) {
      if (endpoint === handlers.statusEndpoint) {
        const value = await handlers.status();
        if (value && typeof value === 'object') {
          value.proxied = true;
          // 远端不返回明文 PIN，避免公网 PIN 持有者读到局域网 PIN。
          value.lanPin = null;
          value.publicPin = null;
        }
        return ok(value);
      }
      if (endpoint === 'tunnel.setEnabled' && payload?.on === false) {
        const value = await handlers.endpoints[endpoint](payload, signal);
        if (value && typeof value === 'object') {
          value.proxied = true;
          value.lanPin = null;
          value.publicPin = null;
        }
        return ok(value);
      }
      return fail('This setting can only be changed from the local DSH page / 此设置只能在电脑本机页面修改');
    }
    if (endpoint === handlers.statusEndpoint) return ok(await handlers.status());
    const fn = Object.prototype.hasOwnProperty.call(handlers.endpoints, endpoint)
      ? handlers.endpoints[endpoint] : null;
    if (!fn) return fail(`Unknown endpoint: ${endpoint}`);
    const value = await fn(payload, signal);
    return ok(value === undefined ? null : value);
  };

  const webServer = ctx.webServer;
  if (webServer && typeof webServer.register === 'function') {
    const registered = webServer.register({
      kind: 'prefix',
      path: CHANNEL,
      handler: (req, res) => {
        let rejection;
        if (typeof ctx.connection?.requestRejection === 'function') {
          try { rejection = ctx.connection.requestRejection(req); } catch { rejection = 403; }
        } else if (!trustedLoopback(req)) rejection = 403;
        if (rejection !== undefined) {
          res.writeHead(rejection, { 'content-type': 'text/plain; charset=utf-8' });
          res.end(rejection === 401 ? 'unauthorized' : 'forbidden');
          return;
        }
        if (new URL(req.url, 'http://localhost').pathname === CHANNEL) {
          res.writeHead(404); res.end('not found'); return;
        }
        bridge(req, res, handler, log);
      },
    });
    if (typeof registered === 'function') return registered;
    if (registered && typeof registered.then === 'function') {
      let done = false;
      return async () => {
        if (done) return;
        done = true;
        try { const d = await registered; if (typeof d === 'function') d(); } catch { /* ignore */ }
      };
    }
  }

  // 旧版/无 webServer 回退：ctx.connection.rpc.handle
  if (typeof ctx.connection?.rpc?.handle !== 'function') return () => {};
  return ctx.connection.rpc.handle(CHANNEL, handler);
}

export { CHANNEL, qr, fail, ok, selectLanIp, listLanIps };
