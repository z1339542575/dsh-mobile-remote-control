// 移动远控 Host half.
// 局域网代理随插件自动启动；公网隧道由左侧栏面板按需开启。
import { randomBytes } from 'node:crypto';
import { createProxy } from './lib/proxy.js';
import { createTunnelController } from './lib/tunnel.js';
import { installRpc, qr, selectLanIp, listLanIps } from './lib/rpc.js';
import { readSettings, writeSettings, getPin, rotatePin, setCustomPin, isCustomPin, resetAll, homeDir, hasSettings } from './lib/settings.js';

export const name = 'dsh-mobile-remote-control';
export const inject = ['webServer', 'connection'];

function normalizePublicUrl(raw) {
  let value = String(raw ?? '').trim();
  if (!value) return '';
  if (!/^https?:\/\//i.test(value)) value = `https://${value}`;
  let parsed;
  try { parsed = new URL(value); } catch { throw new Error('公网地址格式不正确 / invalid public URL'); }
  if (!/^https?:$/.test(parsed.protocol)) throw new Error('公网地址必须以 http:// 或 https:// 开头');
  return parsed.toString().replace(/\/$/, '');
}

export function apply(ctx, config = {}) {
  const log = ctx.logger?.(name) ?? console;
  const sessionKey = randomBytes(16).toString('hex');
  let disposed = false;
  let proxy = null;
  let tunnel = null;
  let disposeRpc = null;
  let settings = {};
  const pins = { lan: '', public: '' };

  const origin = ctx.webServer?.getOrigin?.();
  const originPort = origin ? Number(new URL(origin).port) : 0;
  let dshPort = config.dshPort ?? ctx.webServer?.port ?? (originPort || 3080);
  if (!dshPort || !Number.isFinite(dshPort)) dshPort = 3080;

  // DSH 0.2.2-rc.2+ 移除了 connection.authenticatedUrl；改为收集 webserver/entry-url。
  const launchToken = () => {
    try {
      const entries = [];
      ctx.emit?.('webserver/entry-url', `http://127.0.0.1:${dshPort}`, entries);
      for (const entry of entries) {
        const url = new URL(entry?.url ?? '');
        const token = url.searchParams.get('token');
        if (token) return token;
      }
    } catch { /* 没有 Token Provider 时退回仅用 PIN cookie */ }
    return '';
  };

  async function status() {
    const lanIp = selectLanIp(settings.lanIpOverride ?? '');
    const port = proxy?.port ?? settings.proxyPort ?? config.proxyPort ?? 3086;
    const lanUrl = lanIp ? `http://${lanIp}:${port}` : null;
    const lanOn = settings.lanEnabled !== false;
    const lanQr = await qr(lanOn && lanUrl ? `${lanUrl}/${settings.lanAuthEnabled !== false ? `?token=${pins.lan}` : ''}` : null);
    const t = tunnel?.status() ?? { phase: 'idle', detail: '', running: false, health: {}, url: null };
    const publicUrl = t.url ?? null;
    // 只有已知可信的 Cloudflare 快速隧道才把密码放进二维码；
    // 自定义/手动隧道的主机不受我们控制，扫码应手动输入密码。
    const trustedQrHost = /^https:\/\/[a-z0-9-]+\.trycloudflare\.com/i.test(publicUrl ?? '');
    const publicQr = await qr(publicUrl && trustedQrHost
      ? `${publicUrl}${publicUrl.includes('?') ? '&' : '?'}token=${pins.public}`
      : publicUrl);
    return {
      proxyRunning: proxy !== null,
      proxied: false,
      proxyPort: port,
      lanUrl,
      lanQr,
      lanCandidates: listLanIps(),
      lanIpOverride: settings.lanIpOverride ?? '',
      lanEnabled: settings.lanEnabled !== false,
      lanAuthEnabled: settings.lanAuthEnabled !== false,
      lanPin: pins.lan,
      lanPinCustom: await isCustomPin('lan'),
      tunnel: { ...t, url: publicUrl, qr: publicQr },
      tunnelEnabled: settings.tunnelEnabled === true || t.running === true,
      tunnelAuto: settings.tunnelAuto === true,
      tunnelOrigin: t.origin ?? null,
      mode: settings.tunnelMode ?? 'quick',
      customCommand: settings.customCommand ?? '',
      manualUrl: settings.manualUrl ?? '',
      cloudflareUrl: settings.cloudflareUrl ?? '',
      cloudflareTokenSet: Boolean(settings.cloudflareToken),
      publicPin: pins.public,
      publicPinCustom: await isCustomPin('public'),
      dshPort,
    };
  }

  const handlers = {
    statusEndpoint: 'status',
    status: async () => await status(),
    endpoints: {
      'lan.setEnabled': async (p) => {
        settings = await writeSettings({ lanEnabled: p?.on === true });
        return await status();
      },
      'lan.setAuth': async (p) => {
        settings = await writeSettings({ lanAuthEnabled: p?.on === true });
        return await status();
      },
      'lan.setOverride': async (p) => {
        const ip = String(p?.ip ?? '').trim();
        if (ip && !/^(\d{1,3}\.){3}\d{1,3}$/.test(ip)) throw new Error('invalid IP / IP 格式不正确');
        settings = await writeSettings({ lanIpOverride: ip });
        return await status();
      },
      'pin.refresh': async (p) => {
        const which = p?.which === 'public' ? 'public' : 'lan';
        pins[which] = await rotatePin(which);
        return await status();
      },
      'pin.setCustom': async (p) => {
        const which = p?.which === 'public' ? 'public' : 'lan';
        pins[which] = await setCustomPin(which, p?.value);
        return await status();
      },
      'tunnel.start': async (p) => {
        if (p?.disclaimer !== true) throw new Error('请先勾选安全声明 / accept the security disclaimer first');
        await tunnel.start();
        settings = await writeSettings({ tunnelEnabled: true, tunnelAuto: true });
        return await status();
      },
      'tunnel.stop': async () => {
        tunnel.stop();
        settings = await writeSettings({ tunnelEnabled: false, tunnelAuto: false });
        return await status();
      },
      'tunnel.setEnabled': async (p) => {
        const on = p?.on === true;
        if (on) {
          if (p?.disclaimer !== true) throw new Error('请先勾选安全声明 / accept the security disclaimer first');
          await tunnel.start();
          settings = await writeSettings({ tunnelEnabled: true, tunnelAuto: true });
        } else {
          tunnel.stop();
          settings = await writeSettings({ tunnelEnabled: false, tunnelAuto: false });
        }
        return await status();
      },
      'tunnel.setMode': async (p) => {
        const mode = ['quick', 'cloudflare', 'custom', 'manual'].includes(p?.mode) ? p.mode : 'quick';
        tunnel?.stop();
        settings = await writeSettings({ tunnelMode: mode, tunnelEnabled: false, tunnelAuto: false });
        return await status();
      },
      'tunnel.setCommand': async (p) => {
        settings = await writeSettings({ customCommand: String(p?.command ?? '') });
        return await status();
      },
      'tunnel.setManualUrl': async (p) => {
        const url = String(p?.url ?? '').trim();
        if (url && !/^https?:\/\//i.test(url)) throw new Error('URL 必须以 http:// 或 https:// 开头');
        settings = await writeSettings({ manualUrl: url });
        return await status();
      },
      'tunnel.setCloudflare': async (p) => {
        if (tunnel?.status?.().running) throw new Error('请先关闭公网再修改固定隧道 / stop public access before editing');
        const url = normalizePublicUrl(p?.url);
        if (!url) throw new Error('请填写固定公网地址 / public URL is required');
        const token = String(p?.token ?? '').trim();
        const patch = { cloudflareUrl: url };
        if (p?.clearToken === true) patch.cloudflareToken = '';
        if (token) {
          if (token.length < 20 || /\s/.test(token)) throw new Error('Cloudflare Tunnel Token 格式不正确');
          patch.cloudflareToken = token;
        }
        settings = await writeSettings(patch);
        return await status();
      },
      reset: async (p) => {
        if (p?.confirm !== true) throw new Error('reset requires confirmation / 需要确认');
        tunnel?.stop();
        Object.assign(pins, await resetAll());
        settings = await readSettings();
        return await status();
      },
    },
  };

  async function init() {
    settings = await readSettings();
    if (disposed) return;
    // patch 里声明的初始值只在首次运行（无 settings.json）时生效。
    if (!(await hasSettings())) {
      const seed = {};
      for (const key of ['lanEnabled', 'lanAuthEnabled', 'tunnelMode', 'proxyPort']) {
        if (config[key] !== undefined) seed[key] = config[key];
      }
      if (Object.keys(seed).length > 0) settings = await writeSettings(seed);
    }
    pins.lan = await getPin('lan');
    pins.public = await getPin('public');
    if (disposed) return;
    const basePort = Number(config.proxyPort) || settings.proxyPort || 3086;
    let lastError = null;
    for (let p = basePort; p < basePort + 8; p += 1) {
      try {
        proxy = await createProxy({
          port: p,
          dshPort,
          auth: {
            sessionKey,
            getPin: (kind) => pins[kind === 'public' ? 'public' : 'lan'],
            isProtected: (kind) => kind === 'public' || settings.lanAuthEnabled !== false,
          },
          lanEnabled: () => settings.lanEnabled !== false,
          lanOverride: () => settings.lanIpOverride ?? '',
          // 公网隧道运行时，LAN 一律要求密码：防止公网侧伪造 Host 降级成免密 LAN。
          lanRequireAuth: () => tunnel?.status().running === true,
          publicHosts: () => {
            const hosts = [];
            try {
              if (settings.manualUrl) hosts.push(new URL(settings.manualUrl).host);
              const u = tunnel?.url;
              if (u) hosts.push(new URL(u).host);
            } catch { /* ignore */ }
            return hosts;
          },
          launchToken,
          log,
        });
        break;
      } catch (err) {
        if (err?.code !== 'EADDRINUSE') throw err;
        lastError = err;
      }
    }
    if (!proxy) throw lastError ?? new Error('proxy start failed');
    if (disposed) { await proxy?.close(); return; }
    settings = await writeSettings({ proxyPort: proxy.port });
    if (disposed) { await proxy?.close(); return; }
    tunnel = createTunnelController({
      getConfig: () => settings,
      proxyPort: proxy.port,
      home: homeDir(),
      log,
    });
    disposeRpc = installRpc(ctx, handlers, log);
    if (disposed) {
      try { await disposeRpc?.(); } catch { /* ignore */ }
      await tunnel.dispose();
      await proxy.close();
      return;
    }
    if (settings.tunnelAuto) {
      void tunnel.start({ auto: true }).catch((err) => log.warn?.('mobile-remote: tunnel auto-restore failed: %s', err?.message ?? err));
    }
  }

  void init().catch((err) => {
    log.error?.('mobile-remote: startup failed | 启动失败: %s', err?.message ?? err);
  });

  ctx.effect(() => async () => {
    disposed = true;
    try { await disposeRpc?.(); } catch { /* ignore */ }
    await tunnel?.dispose();
    await proxy?.close();
  }, 'mobile-remote: stop proxy and tunnel');
}
