// 移动远控 · 公网出口
//
// 三种模式（整合插件市场主流方案）：
//   quick  — 自动 cloudflared Quick Tunnel，扫码即用，URL 每次启动变化
//   custom — 用户自带任意隧道命令（frp / ngrok / cpolar / ssh -R …），
//            命令从 stdout 打印公网 URL，插件负责解析与展示
//   manual — 用户已在外部开好隧道，直接填公网 URL
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:net';
import { createHash } from 'node:crypto';
import { mkdir, chmod, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const QUICK_URL = /https:\/\/(?!api\.)[a-z0-9-]+\.trycloudflare\.com/i;
const ANY_URL = /https?:\/\/[^\s"'<>]+/i;
const PROXY_ENV = ['HTTP_PROXY', 'HTTPS_PROXY', 'ALL_PROXY', 'http_proxy', 'https_proxy', 'all_proxy', 'NO_PROXY', 'no_proxy'];

function envForChild(extra = {}) {
  const env = { ...process.env, ...extra };
  for (const key of PROXY_ENV) delete env[key];
  return env;
}

export function pickFreePort(host = '127.0.0.1') {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once('error', reject);
    server.listen(0, host, () => {
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;
      server.close(() => port ? resolve(port) : reject(new Error('no free port')));
    });
  });
}

function binaryName() {
  const platform = process.platform;
  const arch = process.arch === 'arm64' ? 'arm64' : 'amd64';
  if (platform === 'darwin') return `cloudflared-darwin-${arch}`;
  if (platform === 'linux') return `cloudflared-linux-${arch}`;
  if (platform === 'win32') return `cloudflared-windows-${arch}.exe`;
  return null;
}

// macOS 发布资产是 tgz 压缩包；Linux 是裸二进制，Windows 是 exe。
function assetName() {
  const name = binaryName();
  if (!name) return null;
  return process.platform === 'darwin' ? `${name}.tgz` : name;
}

async function fetchWithRetry(url, options = {}, attempts = 3) {
  let last;
  for (let i = 0; i < attempts; i += 1) {
    try {
      return await fetch(url, {
        redirect: 'follow',
        signal: AbortSignal.timeout(30_000),
        ...options,
      });
    } catch (err) {
      last = err;
      if (i < attempts - 1) await new Promise((resolve) => setTimeout(resolve, 800 * (i + 1)));
    }
  }
  throw last;
}

async function whichCloudflared() {
  const result = spawnSync(process.platform === 'win32' ? 'cloudflared.exe' : 'cloudflared', ['--version'], {
    encoding: 'utf8', timeout: 5000, env: envForChild(),
  });
  return !result.error && result.status === 0;
}

export async function downloadCloudflared(home, log) {
  const name = binaryName();
  const asset = assetName();
  if (!name || !asset) throw new Error(`Unsupported platform for auto cloudflared: ${process.platform}/${process.arch}`);
  const dir = join(home, 'bin');
  const target = join(dir, name);
  const url = `https://github.com/cloudflare/cloudflared/releases/latest/download/${asset}`;
  const headers = { 'user-agent': 'dsh-mobile-remote-control' };
  log.info?.('mobile-remote: downloading cloudflared from %s', url);
  let res = null;
  let releaseVersion = null;
  try {
    res = await fetchWithRetry(url, { headers });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
  } catch (err) {
    // github.com 的下载域名可能被网络策略阻断；GitHub API 资产接口通常仍可用。
    log.warn?.('mobile-remote: direct download unavailable (%s), trying GitHub API', err?.message ?? err);
    res = null;
    const relRes = await fetchWithRetry('https://api.github.com/repos/cloudflare/cloudflared/releases/latest', {
      headers: { ...headers, accept: 'application/vnd.github+json' },
    });
    if (!relRes.ok) throw new Error(`cloudflared release lookup failed: HTTP ${relRes.status}`);
    const release = await relRes.json();
    const item = release?.assets?.find((a) => a?.name === asset);
    if (!item) throw new Error(`cloudflared asset ${asset} not found in ${release?.tag_name ?? 'latest release'}`);
    releaseVersion = release.tag_name;
    res = await fetchWithRetry(`https://api.github.com/repos/cloudflare/cloudflared/releases/assets/${item.id}`, {
      headers: { ...headers, accept: 'application/octet-stream' },
    });
    if (!res.ok) throw new Error(`cloudflared download failed: HTTP ${res.status} (${asset})`);
  }
  const bytes = Buffer.from(await res.arrayBuffer());
  // 同一 release 的校验和清单：可用时校验 SHA-256，不可用则警告但不阻断。
  try {
    const segs = new URL(res.url).pathname.split('/').filter(Boolean);
    const version = releaseVersion ?? segs[4] ?? segs.find((x) => /^\d{4}\.\d+\.\d+/.test(x));
    if (version) {
      const sumsUrl = `https://github.com/cloudflare/cloudflared/releases/download/${encodeURIComponent(version)}/cloudflared_${encodeURIComponent(version)}_checksums.txt`;
      const sumsRes = await fetchWithRetry(sumsUrl);
      if (sumsRes.ok) {
        const text = await sumsRes.text();
        const line = text.split(/\r?\n/).find((l) => l.trim().endsWith(` ${asset}`) || l.trim().endsWith(`  ${asset}`));
        const expected = line?.trim().split(/\s+/)[0]?.toLowerCase();
        if (/^[a-f0-9]{64}$/.test(expected ?? '')) {
          const actual = createHash('sha256').update(bytes).digest('hex');
          if (actual !== expected) throw new Error('cloudflared checksum mismatch | 校验和不匹配，已拒绝执行');
        }
      }
    }
  } catch (err) {
    if (/checksum mismatch/.test(String(err?.message ?? err))) throw err;
    log.warn?.('mobile-remote: checksum verification unavailable: %s', err?.message ?? err);
  }

  await mkdir(dir, { recursive: true });
  if (asset.endsWith('.tgz')) {
    const archive = join(dir, `${name}.tgz`);
    await writeFile(archive, bytes);
    try {
      const result = spawnSync('tar', ['-xzf', archive, '-C', dir], { encoding: 'utf8', timeout: 30_000 });
      if (result.error || result.status !== 0) throw new Error(result?.stderr?.trim() || result?.error?.message || 'tar extraction failed');
      await rename(join(dir, 'cloudflared'), target);
    } finally {
      await rm(archive, { force: true });
    }
  } else {
    const tmp = `${target}.download`;
    await writeFile(tmp, bytes, { mode: 0o755 });
    if (process.platform !== 'win32') await chmod(tmp, 0o755);
    await rename(tmp, target);
  }
  if (process.platform !== 'win32') await chmod(target, 0o755);
  return target;
}

async function resolveCloudflared(home, log) {
  const override = process.env.MOBILE_REMOTE_CLOUDFLARED;
  if (override) return override;
  if (await whichCloudflared()) return process.platform === 'win32' ? 'cloudflared.exe' : 'cloudflared';
  const name = binaryName();
  const local = join(home, 'bin', name ?? 'cloudflared');
  try {
    await chmod(local, 0o755);
    return local;
  } catch { /* download below */ }
  return downloadCloudflared(home, log);
}

function lastLine(text) {
  return String(text ?? '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean).slice(-1)[0] ?? '';
}

function collectUrl(regex) {
  let buf = '';
  let found = null;
  return {
    feed(chunk) {
      const text = String(chunk ?? '');
      buf = (buf + text).slice(-8192);
      const m = buf.match(regex);
      if (m && !found) found = m[0].replace(/[.,;)]+$/, '');
    },
    get url() { return found; },
    get log() { return buf.slice(-800); },
  };
}

function waitForUrl(collector, timeoutMs, onTick, signal, isExited) {
  return new Promise((resolve, reject) => {
    const started = Date.now();
    const timer = setInterval(() => {
      if (collector.url) { clearInterval(timer); resolve(collector.url); return; }
      if (signal?.aborted) { clearInterval(timer); reject(new Error('cancelled')); return; }
      // Cloudflare 快速隧道会直接把限流写到 stderr；早失败，不要一直显示“启动中”。
      const failed = collector.log.match(/provisioning failed with status (\d+)/i);
      if (failed) {
        clearInterval(timer);
        const status = failed[1];
        reject(new Error(status === '429'
          ? 'Cloudflare 快速隧道限流（429），请稍后重试或改用自定义/手动地址'
          : `快速隧道申请失败（HTTP ${status}）`));
        return;
      }
      if (isExited?.()) { clearInterval(timer); reject(new Error('tunnel process exited before URL')); return; }
      if (Date.now() - started > timeoutMs) {
        clearInterval(timer);
        reject(new Error(`tunnel URL timeout. Output: ${collector.log || '(empty)'}`));
      } else onTick?.(Date.now() - started);
    }, 300);
    timer.unref?.();
  });
}

/**
 * 启动公网隧道。返回 { url, kill, onExit, metricsPort }。
 * mode: quick | custom | manual（manual 在调用方直接处理，不走这里）
 */
export async function startTunnel({ mode, command = '', publicUrl = '', token = '', port, home, log, onPhase, signal }) {
  if (mode === 'manual') {
    if (!/^https?:\/\//i.test(publicUrl)) throw new Error('请填写完整的公网 URL（http/https）');
    return { url: publicUrl, kill: () => {}, onExit: () => {}, metricsPort: null, lastError: () => '' };
  }
  if (mode === 'cloudflare') {
    const tunnelToken = String(token ?? '').trim();
    if (!tunnelToken) throw new Error('请先填写 Cloudflare Tunnel Token');
    if (!/^https?:\/\//i.test(publicUrl)) throw new Error('请填写固定公网地址（http/https）');
    const binary = await resolveCloudflared(home, log);
    const metricsPort = await pickFreePort();
    onPhase?.('starting');
    const child = spawn(binary, ['tunnel', '--no-autoupdate', '--metrics', `127.0.0.1:${metricsPort}`, 'run'], {
      env: envForChild({ TUNNEL_TOKEN: tunnelToken }),
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    });
    const collector = collectUrl(ANY_URL);
    child.stdout.on('data', (c) => collector.feed(c));
    child.stderr.on('data', (c) => collector.feed(c));
    let exited = false;
    let exitCode = null;
    child.once('exit', (code) => { exited = true; exitCode = code; });
    // 给 cloudflared 一个短暂的失败窗口；成功连接后不阻塞启动。
    const deadline = Date.now() + 2500;
    while (Date.now() < deadline) {
      if (signal?.aborted) { child.kill(); throw new Error('cancelled'); }
      if (exited) throw new Error(`固定隧道启动失败：${lastLine(collector.log) || `exit ${exitCode}`}`);
      if (/Registered tunnel connection/i.test(collector.log)) break;
      await new Promise((resolve) => setTimeout(resolve, 150));
    }
    if (signal?.aborted) { child.kill(); throw new Error('cancelled'); }
    onPhase?.('ready');
    return {
      url: publicUrl,
      kill: () => child.kill(),
      onExit: (fn) => child.once('exit', fn),
      metricsPort,
      lastError: () => lastLine(collector.log),
    };
  }

  if (mode === 'custom') {
    if (!command.trim()) throw new Error('请先填写隧道启动命令');
    const collector = collectUrl(ANY_URL);
    onPhase?.('starting');
    const child = spawn(command, {
      shell: true,
      env: envForChild({ PORT: String(port), MOBILE_REMOTE_PORT: String(port) }),
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    });
    child.stdout.on('data', (c) => collector.feed(c));
    child.stderr.on('data', (c) => collector.feed(c));
    let exited = false;
    child.once('exit', () => { exited = true; });
    let url;
    try {
      url = await waitForUrl(collector, 60_000, (elapsed) => {
        if (elapsed > 0 && elapsed % 5000 < 300) onPhase?.('registering');
      }, signal, () => exited);
    } catch (err) {
      child.kill();
      throw err;
    }
    if (signal?.aborted || exited) { child.kill(); throw new Error('cancelled'); }
    onPhase?.('ready');
    return { url, kill: () => child.kill(), onExit: (fn) => child.once('exit', fn), metricsPort: null, lastError: () => lastLine(collector.log) };
  }

  // quick
  onPhase?.('downloading');
  const binary = await resolveCloudflared(home, log);
  const metricsPort = await pickFreePort();
  const args = ['tunnel', '--no-autoupdate', '--metrics', `127.0.0.1:${metricsPort}`, '--url', `http://127.0.0.1:${port}`];
  onPhase?.('starting');
  const child = spawn(binary, args, { env: envForChild(), stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
  const collector = collectUrl(QUICK_URL);
  child.stdout.on('data', (c) => collector.feed(c));
  child.stderr.on('data', (c) => collector.feed(c));
  let exited = false;
  child.once('exit', () => { exited = true; });
  let url;
  try {
    url = await waitForUrl(collector, 90_000, () => onPhase?.('registering'), signal, () => exited);
  } catch (err) {
    child.kill();
    throw err;
  }
  if (signal?.aborted || exited) { child.kill(); throw new Error('cancelled'); }
  onPhase?.('ready');
  return { url, kill: () => child.kill(), onExit: (fn) => child.once('exit', fn), metricsPort, lastError: () => lastLine(collector.log) };
}

export async function probeReady({ port, timeoutMs = 2000 } = {}) {
  if (!port) return { ok: true, readyConnections: null, unsupported: true };
  try {
    const res = await fetch(`http://127.0.0.1:${port}/ready`, { signal: AbortSignal.timeout(timeoutMs) });
    if (res.status === 404) return { ok: true, readyConnections: null, unsupported: true };
    const body = await res.json().catch(() => null);
    const n = Number(body?.readyConnections ?? 0);
    return { ok: res.ok && n > 0, readyConnections: Number.isFinite(n) ? n : 0, unsupported: false };
  } catch (err) {
    return { ok: false, readyConnections: 0, unsupported: false, error: String(err?.message ?? err) };
  }
}

/** 创建带状态与自动重建的隧道控制器。 */
export function createTunnelController({ getConfig, proxyPort, home, log = console, onState }) {
  let tunnel = null;
  let wanted = false;
  let phase = 'idle';
  let detail = '';
  let startedAt = null;
  let health = { readyConnections: null, lastCheckAt: null, restarts: 0, error: '' };
  let timer = null;
  let controller = null;
  let attempts = 0;
  let origin = null; // 'user' | 'auto' | null：本次运行是谁发起的

  const emit = () => onState?.({ phase, detail, startedAt, running: tunnel !== null, health });
  const setPhase = (p, d = '') => { phase = p; detail = d || detail; emit(); };

  function clearTimer() { if (timer) { clearTimeout(timer); timer = null; } }

  async function checkHealth() {
    if (!wanted || !tunnel) return;
    const current = tunnel;
    const result = await probeReady({ port: current.metricsPort });
    if (tunnel !== current) return;
    health.lastCheckAt = Date.now();
    health.readyConnections = result.readyConnections;
    health.error = result.error ?? '';
    if (result.unsupported || result.ok) { attempts = 0; emit(); return; }
    attempts += 1;
    if (attempts >= 3) {
      log.warn?.('mobile-remote: tunnel unhealthy, rebuilding | 隧道失联，正在重建');
      health.restarts += 1;
      attempts = 0;
      kill();
      await launch();
    } else emit();
  }

  function schedule() {
    clearTimer();
    if (!wanted || !tunnel?.metricsPort) return;
    timer = setTimeout(() => {
      timer = null;
      void checkHealth().catch(() => {}).finally(schedule);
    }, 20_000);
    timer.unref?.();
  }

  function kill() {
    clearTimer();
    controller?.abort();
    controller = null;
    tunnel?.kill?.();
    tunnel = null;
  }

  async function launch() {
    const cfg = getConfig();
    const myController = new AbortController();
    controller = myController;
    const launched = await startTunnel({
      mode: cfg.tunnelMode ?? 'quick',
      command: cfg.customCommand,
      publicUrl: cfg.tunnelMode === 'cloudflare' ? cfg.cloudflareUrl : cfg.manualUrl,
      token: cfg.cloudflareToken,
      port: proxyPort,
      home,
      log,
      signal: myController.signal,
      onPhase: (p) => setPhase(p, {
        downloading: '首次下载 cloudflared… / downloading cloudflared…',
        starting: '正在启动隧道进程… / starting tunnel…',
        registering: '正在连接公网边缘… / connecting to edge…',
        ready: '隧道已就绪 / tunnel ready',
      }[p] ?? ''),
    });
    // 启动期间可能被 stop()/另一次 start() 取消：绝不让旧实例复活覆盖新状态。
    if (myController.signal.aborted || controller !== myController) {
      launched.kill?.();
      throw new Error('cancelled');
    }
    const myTunnel = launched;
    tunnel = myTunnel;
    myTunnel.onExit?.((code) => {
      if (myController.signal.aborted || controller !== myController || tunnel !== myTunnel) return;
      log.warn?.('mobile-remote: tunnel exited (%s)', code);
      tunnel = null;
      setPhase('error', myTunnel.lastError?.() || `tunnel exited: ${code}`);
    });
    schedule();
    emit();
    return myTunnel.url;
  }

  return {
    async start({ auto = false } = {}) {
      wanted = true;
      attempts = 0;
      origin = auto ? 'auto' : 'user';
      kill();
      try { return await launch(); }
      catch (err) {
        // 主动取消不算错误，避免 stop() 之后又被改回 error 状态。
        if (!/cancel/i.test(String(err?.message ?? err))) setPhase('error', String(err?.message ?? err));
        throw err;
      }
    },
    stop() {
      wanted = false;
      origin = null;
      kill();
      setPhase('idle', '');
    },
    status: () => ({ phase, detail, startedAt, running: tunnel !== null, health: { ...health }, url: tunnel?.url ?? null, origin }),
    get url() { return tunnel?.url ?? null; },
    async dispose() { wanted = false; kill(); },
  };
}
