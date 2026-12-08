// 移动远控 Client half: left-sidebar entry + full remote-control panel.
window.__ModuleLoader__.load({
  id: 'dsh-mobile-remote-control',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const NS = 'mobile-remote';
    const PANEL_ID = 'mobile-remote';
    const CHANNEL = '/mobile-remote';
    const PIN_RE = /^[A-Za-z0-9_-]{8,64}$/;

    const EN = {
      nav: 'Mobile remote control',
      back: 'Back to conversation',
      refresh: 'Refresh',
      copied: 'Copied',
      error: 'Request failed',
      settingsSaved: 'Saved',
      pinRotated: 'PIN rotated',
      pinCustomApplied: 'Custom PIN saved',
      startOk: 'Public access started',
      stopOk: 'Public access stopped',
      retry: 'Retry',
      loadFailed: 'Could not load status',
      qrHintToken: 'Scanning logs in automatically; a copied URL needs the PIN.',
      qrHintPin: 'Scanning opens the login page; enter the PIN to continue.',
      qrHintNoAuth: 'Scanning opens the panel directly; no PIN is set.',
      autoRestored: 'This public tunnel was automatically restored from the previous session.',
      needConfig: 'Save the tunnel token and public URL first',
      localOnly: 'Tunnel settings can only be changed from the DSH page on this computer.',
      tagline: 'Control this computer’s DSH from your phone',
      placeholderCommand: 'cloudflared tunnel --url http://127.0.0.1:$PORT',
      placeholderUrl: 'https://example.com',
      lanTitle: 'LAN access',
      lanOn: 'Available on this Wi-Fi',
      lanOff: 'Disabled',
      lanOffHint: 'LAN access is off. Phones on the same Wi-Fi cannot open this DSH.',
      lanUrl: 'Open on your phone',
      lanPin: 'LAN PIN',
      lanEnable: 'Enable LAN access',
      lanEnableDesc: 'Same Wi-Fi only, no internet exposure',
      lanAuth: 'Require PIN on LAN',
      lanNoAuthWarn: 'Anyone on this Wi-Fi can open this DSH without a password.',
      lanNoAuthConfirm: 'Turn off the LAN PIN?',
      lanNoAuthConfirmBody: 'Anyone on this Wi-Fi will be able to control this computer without a password. This is not recommended.',
      lanNoAuthKeep: 'Keep PIN',
      lanNoAuthDisable: 'Turn off anyway',
      lanAuthOffDone: 'LAN PIN turned off',
      lanAuthOnDone: 'LAN PIN turned on',
      lanDisableConfirm: 'Turn off LAN access?',
      lanDisableConfirmBody: 'Phones on this Wi-Fi — including the one you are using now — will no longer be able to reach this DSH. You can turn it back on from the DSH page on this computer.',
      lanDisableKeep: 'Keep on',
      lanDisableOff: 'Turn off',
      lanDisabledDone: 'LAN access turned off',
      lanEnabledDone: 'LAN access turned on',
      pinHostOnly: 'The access PIN can only be changed from the DSH page on this computer.',
      hostOnly: 'These settings can only be changed from the DSH page on this computer.',
      cancelStart: 'Cancel starting',
      lanIp: 'LAN address',
      auto: 'Auto',
      publicTitle: 'Public access',
      publicHint: 'Reach this DSH from anywhere. Public exposure can run code on this computer — keep the link private.',
      publicEnable: 'Enable public access',
      publicEnableDesc: 'Creates an outbound tunnel; no router changes',
      publicOffHint: 'Public access is off. Nothing is exposed to the internet.',
      modeQuick: 'Quick',
      modeCloudflare: 'Named',
      modeCustom: 'Custom',
      modeManual: 'Manual',
      quickHint: 'Free Cloudflare quick tunnel. The URL changes each start and may be rate-limited (HTTP 429).',
      cloudflareHint: 'Stable Cloudflare named tunnel with your own domain. No quick-tunnel rate limit and a fixed URL.',
      cloudflareSetup: 'Cloudflare Zero Trust → Networks → Tunnels → create a tunnel → copy the token. Add a public hostname pointing to http://127.0.0.1:3086, then paste the token and that public URL here.',
      cloudflareToken: 'Tunnel token',
      cloudflarePublicUrl: 'Public URL',
      cloudflareTokenPlaceholder: 'Paste the Cloudflare Tunnel token',
      cloudflareTokenSaved: 'Token saved; leave blank to keep it',
      cloudflareUrlPlaceholder: 'https://dsh.example.com',
      cloudflareSaved: 'Named tunnel settings saved',
      customHint: 'Use your own frp / ngrok / cpolar / SSH tunnel command. Print the public URL to stdout; $PORT is available.',
      manualHint: 'Paste a public URL you already opened with your own tunnel.',
      customCommand: 'Tunnel command',
      manualUrl: 'Public URL',
      save: 'Save',
      publicPin: 'Public PIN',
      disclaimer: 'I understand that public access lets the visitor run code on this computer with my permissions.',
      starting: 'Starting…',
      running: 'Running',
      failed: 'Failed',
      stopped: 'Off',
      publicUrl: 'Public address',
      health: 'Tunnel health',
      securityTitle: 'Security note',
      securityBody: 'Anyone with the URL and PIN can control this DSH. Rotate the PIN after sharing, and turn public access off when you are done.',
      copy: 'Copy',
      rotate: 'New PIN',
      loading: 'Loading status…',
      noLanIp: 'No LAN address detected',
      pinTitle: 'Access PIN',
      pinCustom: 'Custom',
      pinEdit: 'Set custom',
      pinClear: 'Reset to random',
      pinSave: 'Save PIN',
      pinCancel: 'Cancel',
      pinPlaceholder: '8–64 letters, digits, - or _',
      pinInvalid: 'PIN must be 8–64 letters, digits, - or _.',
      stateOn: 'On',
      stateOff: 'Off',
      proxyPort: 'Proxy port',
      pinSubTitle: 'Customizable',
      remoteReadOnly: 'Remote · read-only',
      localAdmin: 'Local admin',
      connectionMode: 'Connection',
      needAck: 'Tick the disclaimer below before enabling public access.',
      qrAlt: 'QR code to open DSH on this phone',
      refreshed: 'Status refreshed',
      pinEmpty: 'Enter a PIN, or reset to a random one.',
      showPin: 'Show PIN',
      hidePin: 'Hide PIN',
      masked: '••••••••••••',
      currentPrefix: 'Current: ',
    };
    const ZH = {
      nav: '移动远控',
      back: '返回会话',
      refresh: '刷新',
      copied: '已复制',
      error: '请求失败',
      settingsSaved: '已保存',
      pinRotated: '密码已更换',
      pinCustomApplied: '自定义密码已保存',
      startOk: '公网访问已开启',
      stopOk: '公网访问已停止',
      retry: '重试',
      loadFailed: '状态读取失败',
      qrHintToken: '扫码会自动登录；复制地址后需输入密码。',
      qrHintPin: '扫码打开登录页，输入密码后进入。',
      qrHintNoAuth: '扫码直接打开；当前未设置密码。',
      autoRestored: '该公网隧道是从上一次会话自动恢复的。',
      needConfig: '请先保存 Tunnel Token 和公网地址',
      localOnly: '隧道设置只能在电脑本机的 DSH 页面修改。',
      tagline: '手机控制电脑上的 DSH',
      placeholderCommand: 'cloudflared tunnel --url http://127.0.0.1:$PORT',
      placeholderUrl: 'https://example.com',
      lanTitle: '局域网访问',
      lanOn: '同一 Wi-Fi 下可用',
      lanOff: '已关闭',
      lanOffHint: '局域网访问已关闭，同一 Wi-Fi 下的手机无法打开这个 DSH。',
      lanUrl: '手机打开此地址',
      lanPin: '局域网密码',
      lanEnable: '开启局域网访问',
      lanEnableDesc: '仅同一 Wi-Fi，不暴露到互联网',
      lanAuth: '局域网需要密码',
      lanNoAuthWarn: '同一 Wi-Fi 下的任何人都能免密打开这个 DSH。',
      lanNoAuthConfirm: '关闭局域网密码？',
      lanNoAuthConfirmBody: '关闭后，同一 Wi-Fi 下的任何人都无需密码即可控制这台电脑。不推荐这样做。',
      lanNoAuthKeep: '保留密码',
      lanNoAuthDisable: '仍然关闭',
      lanAuthOffDone: '局域网密码已关闭',
      lanAuthOnDone: '局域网密码已开启',
      lanDisableConfirm: '关闭局域网访问？',
      lanDisableConfirmBody: '同一 Wi-Fi 下的手机（包括你当前使用的这台）将无法再访问这个 DSH。你可以在电脑本机的 DSH 页面重新开启。',
      lanDisableKeep: '保持开启',
      lanDisableOff: '仍然关闭',
      lanDisabledDone: '局域网访问已关闭',
      lanEnabledDone: '局域网访问已开启',
      pinHostOnly: '访问密码只能在电脑本机的 DSH 页面修改。',
      hostOnly: '这些设置只能在电脑本机的 DSH 页面修改。',
      cancelStart: '取消启动',
      lanIp: '局域网地址',
      auto: '自动',
      publicTitle: '公网访问',
      publicHint: '在任何网络访问这台电脑的 DSH。公网访问等同于把代码执行能力暴露出去，请勿公开链接。',
      publicEnable: '开启公网访问',
      publicEnableDesc: '建立出站隧道，无需改路由器',
      publicOffHint: '公网访问已关闭，互联网上没有任何入口。',
      modeQuick: '快速',
      modeCloudflare: '固定',
      modeCustom: '自定义',
      modeManual: '手动',
      quickHint: '免费 Cloudflare 快速隧道，每次启动地址会变化，可能被限流（HTTP 429）。',
      cloudflareHint: '使用你自己的域名建立稳定的 Cloudflare 固定隧道，不限流，地址固定。',
      cloudflareSetup: '在 Cloudflare Zero Trust → Networks → Tunnels 创建隧道并复制 Token；添加 Public Hostname 指向 http://127.0.0.1:3086，然后把 Token 和该公网地址填到这里。',
      cloudflareToken: 'Tunnel Token',
      cloudflarePublicUrl: '公网地址',
      cloudflareTokenPlaceholder: '粘贴 Cloudflare Tunnel Token',
      cloudflareTokenSaved: 'Token 已保存，留空表示保持不变',
      cloudflareUrlPlaceholder: 'https://dsh.example.com',
      cloudflareSaved: '固定隧道设置已保存',
      customHint: '使用你自己的 frp / ngrok / cpolar / SSH 隧道命令，把公网 URL 打印到标准输出即可，命令中可用 $PORT。',
      manualHint: '填入你已用其它隧道工具开好的公网地址。',
      customCommand: '隧道命令',
      manualUrl: '公网地址',
      save: '保存',
      publicPin: '公网密码',
      disclaimer: '我明白公网访问会让访问者以我的权限在这台电脑上运行代码。',
      starting: '启动中…',
      running: '运行中',
      failed: '失败',
      stopped: '未开启',
      publicUrl: '公网地址',
      health: '隧道状态',
      securityTitle: '安全提示',
      securityBody: '拿到地址和密码的人即可控制这台 DSH。分享后请及时更换密码，用完请关闭公网访问。',
      copy: '复制',
      rotate: '换一个',
      loading: '正在读取状态…',
      noLanIp: '未检测到局域网地址',
      pinTitle: '访问密码',
      pinCustom: '自定义',
      pinEdit: '自定义密码',
      pinClear: '恢复随机密码',
      pinSave: '保存密码',
      pinCancel: '取消',
      pinPlaceholder: '8–64 位字母、数字、- 或 _',
      pinInvalid: '密码必须为 8–64 位字母、数字、- 或 _。',
      stateOn: '已开启',
      stateOff: '已关闭',
      proxyPort: '代理端口',
      pinSubTitle: '可自定义',
      remoteReadOnly: '远端 · 只读',
      localAdmin: '本机管理',
      connectionMode: '连接方式',
      needAck: '请先勾选下方安全声明，再开启公网访问。',
      qrAlt: '手机打开 DSH 的二维码',
      refreshed: '状态已刷新',
      pinEmpty: '请输入密码，或恢复随机密码。',
      showPin: '显示密码',
      hidePin: '隐藏密码',
      masked: '••••••••••••',
      currentPrefix: '当前：',
    };

    function Svg({ paths, size = 16 }) {
      return h('svg', { viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' },
        paths.map((d, i) => h('path', { key: i, d })));
    }
    function PanelIcon() {
      return h(Svg, { size: 18, paths: ['M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z', 'M10 18h4'] });
    }
    const ICONS = {
      back: ['M15 18l-6-6 6-6'],
      refresh: ['M20 11a8 8 0 1 0-2.3 5.7', 'M20 4v7h-7'],
      copy: ['M9 9h10v10H9z', 'M5 15V5h10'],
      rotate: ['M14 7a8 8 0 1 0 2.3 5.7', 'M16 4v6h-6'],
      eye: ['M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z', 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'],
      eyeOff: ['M3 3l18 18', 'M10.6 6.2A9.7 9.7 0 0 1 12 6c6.5 0 10 6 10 6a17 17 0 0 1-3.3 3.9', 'M6.6 6.6A17 17 0 0 0 2 12s3.5 6 10 6a9.6 9.6 0 0 0 4.2-.9'],
      lock: ['M6 10V8a6 6 0 0 1 12 0v2', 'M5 10h14v10H5z'],
      chevron: ['M6 9l6 6 6-6'],
    };

    const STYLE = `
.mr-root{--mr-gap:12px;--mr-lan:var(--dsw-alias-state-success-primary);--mr-pub:var(--dsw-alias-state-warn-primary);--mr-pin:var(--dsw-alias-brand-primary);--mr-port:var(--dsw-alias-label-secondary);min-width:0;width:100%;--mr-line:1px solid var(--dsw-alias-border-l1);--mr-line-strong:1px solid var(--dsw-alias-border-l2);--mr-hover:color-mix(in srgb, var(--dsw-alias-label-primary) 7%, transparent);font-size:13px;line-height:1.5;color:var(--dsw-alias-label-primary);padding:22px 18px 48px;box-sizing:border-box;max-width:840px;margin:0 auto;height:100%;overflow-y:auto}
.mr-lan-card{background:linear-gradient(180deg,color-mix(in srgb,var(--mr-lan) 6%,var(--dsw-alias-bg-layer-1)),var(--dsw-alias-bg-layer-1))}
.mr-pub-card{background:linear-gradient(180deg,color-mix(in srgb,var(--mr-pub) 6%,var(--dsw-alias-bg-layer-1)),var(--dsw-alias-bg-layer-1))}
.mr-pin-card{background:linear-gradient(180deg,color-mix(in srgb,var(--mr-pin) 5%,var(--dsw-alias-bg-layer-1)),var(--dsw-alias-bg-layer-1))}
.mr-top{display:flex;align-items:center;gap:10px;margin-bottom:18px;padding:2px 2px 0}
.mr-title{font-size:18px;font-weight:650;margin:0;letter-spacing:.01em}
.mr-sub{font-size:12px;color:var(--dsw-alias-label-secondary);margin:2px 0 0}
.mr-iconbtn{display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;flex:none;border:var(--mr-line-strong);border-radius:9px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);cursor:pointer}
.mr-iconbtn:hover{background:var(--dsw-alias-bg-layer-2)}
.mr-iconbtn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
.mr-iconbtn.spin svg{animation:mr-spin .8s linear infinite}
@keyframes mr-spin{to{transform:rotate(360deg)}}
.mr-notice{font-size:12px;line-height:1.5;margin:0 0 var(--mr-gap);padding:7px 10px;border-radius:8px;background:var(--dsw-alias-bg-layer-2);border:var(--mr-line)}
.mr-notice.ok{color:var(--dsw-alias-state-success-primary)}
.mr-notice.err{color:var(--dsw-alias-state-error-primary)}
.mr-sticky{position:sticky;top:0;z-index:6;background:var(--dsw-alias-bg-layer-1);padding:6px 0 8px;margin:-6px 0 8px;border-bottom:var(--mr-line)}
button.mr-stat{font:inherit;text-align:left;color:inherit;width:100%;cursor:pointer;font-family:inherit}
button.mr-stat:hover{filter:brightness(1.04)}
.mr-disclosure{display:flex;width:100%;align-items:center;justify-content:space-between;gap:10px;padding:8px 0;border:0;border-top:var(--mr-line);background:transparent;color:inherit;font:inherit;cursor:pointer;text-align:left}
.mr-disclosure:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
.mr-disclosure-tail{display:inline-flex;align-items:center;gap:6px;color:var(--dsw-alias-label-secondary);font-size:12px;white-space:nowrap}
.mr-chevron{transition:transform .15s}
.mr-chevron.open{transform:rotate(180deg)}
.mr-stat-row{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:var(--mr-gap);margin-bottom:var(--mr-gap)}
.mr-stat{background:var(--dsw-alias-bg-layer-2);border:var(--mr-line-strong);border-radius:9px;padding:9px 11px 9px 14px;display:flex;flex-direction:column;gap:1px;min-width:0;position:relative;overflow:hidden}
.mr-stat::before{content:'';position:absolute;left:0;top:0;bottom:0;width:3px;background:var(--dsw-alias-border-l2)}
.mr-stat-lan::before{background:var(--mr-lan)}
.mr-stat-pub::before{background:var(--mr-pub)}
.mr-stat-pin::before{background:var(--mr-pin)}
.mr-stat-port::before{background:var(--mr-port)}
.mr-stat-lan.on .mr-stat-value{color:var(--mr-lan)}
.mr-stat-pub.on .mr-stat-value{color:var(--mr-pub)}
body:not([data-ds-dark-theme]) .mr-stat{background:var(--dsw-alias-bg-layer-1);box-shadow:0 1px 1px color-mix(in srgb,#000 5%,transparent)}
.mr-stat-label{font-size:11px;font-weight:600;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mr-stat-value{font-size:14px;font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mr-stat-sub{font-size:11px;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mr-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:var(--mr-gap);align-items:stretch;margin-bottom:var(--mr-gap)}
.mr-card{display:flex;flex-direction:column;background:var(--dsw-alias-bg-layer-1);border:var(--mr-line-strong);border-radius:11px;padding:10px 12px;box-sizing:border-box;min-width:0}
body:not([data-ds-dark-theme]) .mr-card{box-shadow:0 1px 2px color-mix(in srgb,#000 6%,transparent);border-radius:12px}
.mr-card-title{display:flex;align-items:center;gap:8px;min-height:30px;margin-bottom:2px;flex-wrap:nowrap}
body:not([data-ds-dark-theme]) .mr-card-title{border-bottom:var(--mr-line-strong);padding-bottom:6px;margin-bottom:6px}
.mr-card-title h2{font-size:14.5px;font-weight:600;margin:0;white-space:nowrap;letter-spacing:.01em}
.mr-title-sub{font-size:11.5px;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.mr-title-tail{margin-left:auto;display:flex;align-items:center;gap:8px;flex:none}
.mr-chip{display:inline-flex;align-items:center;gap:5px;height:20px;padding:0 8px;border-radius:10px;background:var(--dsw-alias-bg-layer-2);font-size:11px;color:var(--dsw-alias-label-secondary);white-space:nowrap}
.mr-chip i{width:6px;height:6px;border-radius:50%;background:currentColor;flex:none}
.mr-chip.on{background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 15%,var(--dsw-alias-bg-layer-2));color:var(--dsw-alias-state-success-primary)}
.mr-chip.warn{background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 18%,var(--dsw-alias-bg-layer-2));color:var(--dsw-alias-state-warn-primary)}
.mr-chip.err{background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 16%,var(--dsw-alias-bg-layer-2));color:var(--dsw-alias-state-error-primary)}
.mr-row{display:flex;align-items:center;gap:10px;padding:6px 0;min-height:34px;box-sizing:border-box}
.mr-row + .mr-row{border-top:1px solid color-mix(in srgb,var(--dsw-alias-border-l1) 55%,transparent)}
.mr-row-label{flex:1;min-width:0;font-size:13px;color:var(--dsw-alias-label-primary)}
.mr-row-value{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;color:var(--dsw-alias-label-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:56%;text-align:right}
.mr-row-tail{display:flex;align-items:center;gap:6px;flex:none}
.mr-btn{height:26px;padding:0 9px;border:var(--mr-line-strong);border-radius:13px;background:transparent;color:var(--dsw-alias-label-primary);font-size:12px;display:inline-flex;align-items:center;justify-content:center;gap:4px;cursor:pointer;white-space:nowrap;font-family:inherit}
.mr-btn:hover{background:var(--mr-hover)}
.mr-btn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
.mr-btn:disabled{opacity:.45;cursor:default}
.mr-btn.primary{background:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-label-primary-foreground,#fff)}
.mr-btn.danger{color:var(--dsw-alias-state-error-primary)}
.mr-btn.icon{width:26px;padding:0}
.mr-switch{display:inline-flex;align-items:center;cursor:pointer;flex:none}
.mr-switch input{position:absolute;opacity:0;pointer-events:none}
.mr-track{width:34px;height:20px;border-radius:999px;background:var(--dsw-alias-bg-layer-2);border:var(--mr-line-strong);position:relative;transition:background .15s,border-color .15s;flex:none;box-sizing:border-box}
.mr-track::after{content:'';position:absolute;top:2px;left:2px;width:14px;height:14px;border-radius:50%;background:var(--dsw-alias-bg-layer-1);box-shadow:0 1px 2px color-mix(in srgb,#000 25%,transparent);transition:transform .15s}
.mr-switch input:checked + .mr-track{background:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary)}
.mr-switch input:checked + .mr-track::after{transform:translateX(14px)}
.mr-switch input:focus-visible + .mr-track{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
.mr-switch input:disabled + .mr-track{opacity:.45;cursor:default}
.mr-seg{display:inline-flex;padding:2px;gap:2px;border-radius:8px;background:var(--dsw-alias-bg-layer-2);border:var(--mr-line);max-width:100%;flex-wrap:wrap}
.mr-seg button{height:25px;padding:0 10px;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-secondary);font-size:12px;cursor:pointer;white-space:nowrap;font-family:inherit}
.mr-seg button:hover:not(:disabled){color:var(--dsw-alias-label-primary)}
.mr-seg button.on{background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font-weight:600;box-shadow:0 1px 1px color-mix(in srgb,#000 8%,transparent)}
.mr-seg button:disabled{opacity:.5;cursor:default}
.mr-seg button:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px}
.mr-select:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
.mr-select{height:28px;border:var(--mr-line-strong);border-radius:14px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font-size:12px;padding:0 10px;cursor:pointer;font-family:inherit;max-width:190px}
.mr-input{box-sizing:border-box;width:100%;padding:7px 10px;border:var(--mr-line-strong);border-radius:8px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font-size:12.5px;font-family:inherit;outline:none}
.mr-input:focus{border-color:var(--dsw-alias-brand-primary);box-shadow:0 0 0 2px color-mix(in srgb,var(--dsw-alias-brand-primary) 18%,transparent)}
.mr-checkbox{display:inline-flex;align-items:center;cursor:pointer;flex:none}
.mr-checkbox input{position:absolute;opacity:0;pointer-events:none;appearance:none}
body[data-ds-dark-theme] .mr-box{background:transparent;border-color:var(--dsw-alias-border-l2)}
.mr-box{width:16px;height:16px;border-radius:4px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);position:relative;flex:none;box-sizing:border-box;transition:background .15s,border-color .15s}
.mr-checkbox input:checked + .mr-box{background:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary)}
.mr-checkbox input:checked + .mr-box::after{content:'';position:absolute;left:4.5px;top:1.5px;width:4px;height:8px;border:solid var(--dsw-alias-label-primary-foreground,#fff);border-width:0 2px 2px 0;transform:rotate(45deg)}
.mr-checkbox input:focus-visible + .mr-box{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
.mr-checkbox input:disabled + .mr-box{opacity:.45;cursor:default}
.mr-hint{font-size:11.5px;line-height:1.55;color:var(--dsw-alias-label-secondary);margin:4px 0 2px}
.mr-warn{font-size:11.5px;line-height:1.55;color:var(--dsw-alias-state-warn-primary);background:var(--dsw-alias-bg-layer-2);border-radius:8px;padding:7px 9px;margin:6px 0}
.mr-qr-wrap{display:flex;gap:14px;align-items:center;padding:10px 0 4px}
.mr-qr{display:block;width:118px;height:118px;border-radius:9px;border:var(--mr-line);background:#fff;flex:none}
.mr-qr-side{min-width:0;display:flex;flex-direction:column;gap:4px}
.mr-divider{height:1px;background:var(--mr-line);margin:6px 0}
.mr-pinform{margin:4px 0 8px;padding:8px;border:var(--mr-line-strong);border-radius:9px;background:var(--dsw-alias-bg-layer-2)}
.mr-pinerr{font-size:11.5px;color:var(--dsw-alias-state-error-primary);margin:4px 0 0}
.mr-note{font-size:11.5px;line-height:1.65;color:var(--dsw-alias-label-secondary);margin:var(--mr-gap) 0 0;padding:2px 2px 0}
@media (max-width:560px){
.mr-root{--mr-gap:9px;padding:14px 10px 36px}
.mr-stat-row{grid-template-columns:repeat(2,minmax(0,1fr))}
.mr-cols{grid-template-columns:minmax(0,1fr)}
.mr-qr{width:104px;height:104px}
.mr-row{flex-wrap:wrap;row-gap:6px}
.mr-row-label{flex:1 1 100%}
.mr-row-value{max-width:100%;text-align:left;flex:1 1 auto;order:2}
.mr-row-tail{order:3;margin-left:auto;flex-wrap:wrap;justify-content:flex-end}
.mr-card-title{flex-wrap:wrap}
.mr-title-tail{margin-left:auto}
}
`;

    function Toggle({ checked, onChange, label, disabled, title }) {
      return h('label', { className: 'mr-switch', title: title ?? label },
        h('input', {
          type: 'checkbox', role: 'switch', 'aria-checked': checked ? 'true' : 'false',
          'aria-label': label, checked: !!checked, disabled: !!disabled,
          onChange: (e) => onChange(e.target.checked),
        }),
        h('span', { className: 'mr-track' }));
    }

    function Chip({ state = '', children }) {
      return h('span', { className: `mr-chip ${state}`.trim() }, h('i'), children);
    }

    function Stat({ label, value, sub, tone = '', on = false, onClick }) {
      const tag = onClick ? 'button' : 'div';
      return h(tag, {
        className: `mr-stat ${tone ? `mr-stat-${tone} ${on ? 'on' : ''}` : ''}`.trim(),
        type: onClick ? 'button' : undefined, onClick,
        'aria-label': onClick ? `${label} · ${value}` : undefined,
      },
        h('span', { className: 'mr-stat-label' }, label),
        h('span', { className: 'mr-stat-value' }, value),
        sub ? h('span', { className: 'mr-stat-sub' }, sub) : null);
    }

    function Row({ label, value, children }) {
      return h('div', { className: 'mr-row' },
        h('span', { className: 'mr-row-label' }, label),
        value != null ? h('span', { className: 'mr-row-value' }, value) : null,
        children ? h('span', { className: 'mr-row-tail' }, children) : null);
    }

    function SwitchRow({ checked, onChange, label, disabled }) {
      return h('div', { className: 'mr-row' },
        h('span', { className: 'mr-row-label' }, label),
        h('span', { className: 'mr-row-tail' },
          h(Toggle, { checked, onChange, label, disabled })));
    }

    function Panel({ rpcCall, t, layout }) {
      const [status, setStatus] = React.useState(null);
      const [loaded, setLoaded] = React.useState(false);
      const [busy, setBusy] = React.useState(false);
      const [tunnelBusy, setTunnelBusy] = React.useState(false);
      const [notice, setNotice] = React.useState(null); // { kind: 'ok' | 'error', text }
      const [refreshing, setRefreshing] = React.useState(false);
      const [lastUpdated, setLastUpdated] = React.useState(null);
      const [modeOpen, setModeOpen] = React.useState(false);
      const [disclaimer, setDisclaimer] = React.useState(false);
      const [command, setCommand] = React.useState('');
      const [manualUrl, setManualUrl] = React.useState('');
      const [cloudflareToken, setCloudflareToken] = React.useState('');
      const [cloudflareUrl, setCloudflareUrl] = React.useState('');
      const [pinEditing, setPinEditing] = React.useState(null); // 'lan' | 'public' | null
      const [pinDraft, setPinDraft] = React.useState('');
      const [pinError, setPinError] = React.useState('');
      const [revealed, setRevealed] = React.useState({ lan: false, public: false });
      const [confirmNoAuth, setConfirmNoAuth] = React.useState(false);
      const [confirmLanOff, setConfirmLanOff] = React.useState(false);
      const hydrated = React.useRef(false);

      const ok = (text) => setNotice({ kind: 'ok', text });
      const bad = (text) => setNotice({ kind: 'error', text });

      const call = async (endpoint, payload = {}) => {
        const res = await rpcCall(endpoint, payload);
        if (!res?.ok) throw new Error(res?.error?.message ?? t('error'));
        return res.value;
      };
      const load = React.useCallback(async (initial = false, manual = false) => {
        let success = false;
        try {
          const next = await call('status');
          setStatus(next);
          setLastUpdated(new Date());
          success = true;
          if (initial && !hydrated.current) {
            setCommand(next.customCommand ?? '');
            setManualUrl(next.manualUrl ?? '');
            setCloudflareUrl(next.cloudflareUrl ?? '');
            hydrated.current = true;
          }
        } catch (err) {
          // 后台轮询失败（例如关闭局域网后当前手机被断开）不反复弹错，保留上一次状态。
          if (initial || manual) bad(err.message);
        }
        finally { setLoaded(true); }
        return success;
      }, [rpcCall]);

      const refresh = async () => {
        setRefreshing(true);
        const success = await load(false, true);
        setRefreshing(false);
        if (success) ok(t('refreshed'));
      };

      const goTo = (id) => {
        const root = document.querySelector('.mr-root');
        const target = root?.querySelector(`#${id}`);
        if (!root || !target) return;
        // 吸顶标题栏会盖住目标卡片，滚动时预留它的高度。
        const sticky = root.querySelector('.mr-sticky');
        const stickyBottom = sticky
          ? sticky.getBoundingClientRect().bottom - root.getBoundingClientRect().top
          : 0;
        const offset = stickyBottom + 12;
        const top = target.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop - offset;
        root.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      };

      React.useEffect(() => {
        let active = true;
        void load(true);
        const timer = setInterval(() => { if (active) void load(false); }, 5000);
        return () => { active = false; clearInterval(timer); };
      }, [load]);

      // 成功提示 4 秒后自动消失；错误保留到下一次操作。
      React.useEffect(() => {
        if (notice?.kind !== 'ok') return;
        const timer = setTimeout(() => setNotice(null), 4000);
        return () => clearTimeout(timer);
      }, [notice]);

      const run = async (endpoint, payload, okKey = 'settingsSaved') => {
        setBusy(true);
        try { setStatus(await call(endpoint, payload)); ok(t(okKey)); }
        catch (err) { bad(err.message); }
        finally { setBusy(false); }
      };

      const copy = async (text) => {
        if (!text) return;
        try { await navigator.clipboard.writeText(text); ok(t('copied')); }
        catch { bad(t('error')); }
      };

      const startPinEdit = (kind) => { setPinEditing(kind); setPinDraft(''); setPinError(''); };
      const cancelPinEdit = () => { setPinEditing(null); setPinDraft(''); setPinError(''); };
      const savePin = async (kind) => {
        const value = pinDraft.trim();
        if (!PIN_RE.test(value)) { setPinError(t('pinInvalid')); return; }
        setBusy(true); setPinError('');
        try {
          setStatus(await call('pin.setCustom', { which: kind, value }));
          ok(t('pinCustomApplied'));
          cancelPinEdit();
        } catch (err) { setPinError(err.message); }
        finally { setBusy(false); }
      };
      const resetPin = async (kind) => {
        setBusy(true); setPinError('');
        try {
          setStatus(await call('pin.setCustom', { which: kind, value: '' }));
          ok(t('pinRotated'));
          cancelPinEdit();
        } catch (err) { setPinError(err.message); }
        finally { setBusy(false); }
      };

      const setLanAuth = (on) => {
        if (!on) { setConfirmNoAuth(true); return; }
        void run('lan.setAuth', { on: true }, 'lanAuthOnDone');
      };
      const setLanEnabled = (on) => {
        if (!on) { setConfirmLanOff(true); return; }
        void run('lan.setEnabled', { on: true }, 'lanEnabledDone');
      };
      const disableLan = async () => {
        setConfirmLanOff(false);
        await run('lan.setEnabled', { on: false }, 'lanDisabledDone');
      };
      const disableLanAuth = async () => {
        setConfirmNoAuth(false);
        await run('lan.setAuth', { on: false }, 'lanAuthOffDone');
      };

      const setPublic = async (on) => {
        setTunnelBusy(true);
        try {
          setStatus(await call('tunnel.setEnabled', on ? { on: true, disclaimer: true } : { on: false }));
          ok(t(on ? 'startOk' : 'stopOk'));
        } catch (err) {
          // 启动被主动取消时不算失败。
          if (/cancel/i.test(err.message)) ok(t('stopOk'));
          else bad(err.message);
          void load();
        } finally { setTunnelBusy(false); }
      };

      const tunnel = status?.tunnel ?? {};
      const mode = status?.mode ?? 'quick';
      const publicRunning = tunnel.running === true;
      const phase = tunnel.phase ?? 'idle';
      const publicFailed = phase === 'error';
      const publicStarting = !publicRunning && ['downloading', 'starting', 'registering'].includes(phase);
      const configured = mode === 'quick'
        || (mode === 'cloudflare' && status?.cloudflareTokenSet === true && !!status?.cloudflareUrl)
        || (mode === 'custom' && !!status?.customCommand)
        || (mode === 'manual' && !!status?.manualUrl);
      const lanOn = status?.lanEnabled !== false;
      const lanAuth = status?.lanAuthEnabled !== false;
      const localOnly = status?.proxied === true;

      const lanChip = lanOn ? 'on' : '';
      const pubChip = publicRunning ? 'on' : publicFailed ? 'err' : publicStarting ? 'warn' : '';
      const pinMode = (status?.lanPinCustom || status?.publicPinCustom) ? t('pinCustom') : t('auto');

      const pinRow = (kind) => {
        if (!status) return null;
        const isLan = kind === 'lan';
        const value = isLan ? status.lanPin : status.publicPin;
        const custom = isLan ? status.lanPinCustom : status.publicPinCustom;
        if (!value) return null;
        return h('div', null,
          h('div', { className: 'mr-row' },
            h('span', { className: 'mr-row-label' }, isLan ? t('lanPin') : t('publicPin')),
            h('span', { className: 'mr-row-value' }, revealed[kind] ? value : t('masked')),
            h('span', { className: 'mr-row-tail' },
              h('span', { className: `mr-chip ${custom ? 'on' : ''}`.trim() }, custom ? t('pinCustom') : t('auto')),
              h('button', {
                className: 'mr-btn icon', type: 'button',
                title: revealed[kind] ? t('hidePin') : t('showPin'),
                'aria-label': revealed[kind] ? t('hidePin') : t('showPin'),
                onClick: () => setRevealed((r) => ({ ...r, [kind]: !r[kind] })),
              }, h(Svg, { paths: revealed[kind] ? ICONS.eyeOff : ICONS.eye, size: 14 })),
              h('button', { className: 'mr-btn', type: 'button', onClick: () => copy(value) }, t('copy')),
              localOnly ? null : h('button', { className: 'mr-btn icon', type: 'button', title: t('rotate'), 'aria-label': t('rotate'), disabled: busy, onClick: () => run('pin.refresh', { which: kind }, 'pinRotated') }, h(Svg, { paths: ICONS.rotate, size: 14 })),
              localOnly ? null : h('button', { className: 'mr-btn', type: 'button', disabled: busy, onClick: () => startPinEdit(kind) }, h(Svg, { paths: ICONS.lock, size: 13 }), t('pinEdit')))),
          pinEditing === kind ? h('div', { className: 'mr-pinform' },
            h('input', {
              className: 'mr-input', type: 'text', value: pinDraft, placeholder: t('pinPlaceholder'),
              autoComplete: 'new-password', spellCheck: false, maxLength: 64,
              'aria-label': isLan ? t('lanPin') : t('publicPin'), 'aria-invalid': pinError ? 'true' : 'false',
              onChange: (e) => { setPinDraft(e.target.value); setPinError(''); },
              onKeyDown: (e) => { if (e.key === 'Enter') void savePin(kind); if (e.key === 'Escape') cancelPinEdit(); },
            }),
            pinError ? h('div', { className: 'mr-pinerr', role: 'alert' }, pinError) : null,
            h('div', { className: 'mr-row', style: { borderTop: 0, minHeight: 0, paddingTop: 8 } },
              h('span', { className: 'mr-row-label' }, null),
              h('span', { className: 'mr-row-tail' },
                h('button', { className: 'mr-btn primary', type: 'button', disabled: busy || !pinDraft.trim(), onClick: () => savePin(kind) }, t('pinSave')),
                h('button', { className: 'mr-btn', type: 'button', onClick: cancelPinEdit }, t('pinCancel')),
                h('button', { className: 'mr-btn danger', type: 'button', disabled: busy, onClick: () => resetPin(kind) }, t('pinClear'))))) : null);
      };

      const saveCloudflare = async () => {
        setBusy(true);
        try {
          setStatus(await call('tunnel.setCloudflare', { token: cloudflareToken, url: cloudflareUrl }));
          setCloudflareToken('');
          ok(t('cloudflareSaved'));
        } catch (err) {
          bad(err.message);
        } finally { setBusy(false); }
      };

      const modeButtons = h('div', { className: 'mr-seg' },
        ['quick', 'cloudflare', 'custom', 'manual'].map((m) => h('button', {
          key: m, type: 'button', className: mode === m ? 'on' : '',
          disabled: busy || localOnly || publicRunning || publicStarting || mode === m,
          onClick: () => run('tunnel.setMode', { mode: m }),
        }, t(`mode${m[0].toUpperCase()}${m.slice(1)}`))));

      return h('div', { className: 'mr-root' },
        h('style', null, STYLE),
        h('div', { className: 'mr-sticky' },
          h('div', { className: 'mr-top' },
          h('button', { className: 'mr-iconbtn', type: 'button', title: t('back'), 'aria-label': t('back'), onClick: () => layout?.selectPanel?.(null) }, h(Svg, { paths: ICONS.back })),
          h('div', { style: { flex: 1, minWidth: 0 } },
            h('h1', { className: 'mr-title' }, t('nav')),
            h('p', { className: 'mr-sub' }, `${t('tagline')}${lastUpdated ? ` · ${lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}` : ''}`)),
          h('button', {
            className: `mr-iconbtn ${refreshing ? 'spin' : ''}`.trim(), type: 'button',
            title: t('refresh'), 'aria-label': t('refresh'), disabled: refreshing,
            onClick: () => void refresh(),
          }, h(Svg, { paths: ICONS.refresh }))),

        notice ? h('div', {
          className: notice.kind === 'ok' ? 'mr-notice ok' : 'mr-notice err',
          role: notice.kind === 'ok' ? 'status' : 'alert', 'aria-live': 'polite',
        }, notice.text) : null),
        !loaded ? h('div', { className: 'mr-hint' }, t('loading'))
          : (!status ? h('div', { className: 'mr-row' },
            h('span', { className: 'mr-row-label' }, t('loadFailed')),
            h('span', { className: 'mr-row-tail' }, h('button', { className: 'mr-btn', type: 'button', onClick: () => void load(true) }, t('retry')))) : null),

        status ? h('div', { className: 'mr-stat-row' },
          h(Stat, { label: t('lanTitle'), value: lanOn ? t('stateOn') : t('stateOff'), sub: status.lanUrl ? status.lanUrl.replace(/^https?:\/\//, '') : t('noLanIp'), tone: 'lan', on: lanOn, onClick: () => goTo('mr-lan') }),
          h(Stat, { label: t('publicTitle'), value: publicRunning ? t('running') : publicStarting ? t('starting') : publicFailed ? t('failed') : t('stateOff'), sub: tunnel.url ? tunnel.url.replace(/^https?:\/\//, '') : t(`mode${mode[0].toUpperCase()}${mode.slice(1)}`), tone: 'pub', on: publicRunning, onClick: () => goTo('mr-public') }),
          h(Stat, { label: t('pinTitle'), value: pinMode, sub: localOnly ? t('remoteReadOnly') : t('localAdmin'), tone: 'pin', onClick: () => goTo('mr-pin') }),
          h(Stat, { label: t('proxyPort'), value: String(status.proxyPort), sub: `DSH :${status.dshPort}`, tone: 'port' })) : null,

        status ? h('div', { className: 'mr-cols' },
          h('section', { id: 'mr-lan', className: 'mr-card mr-lan-card' },
            h('div', { className: 'mr-card-title' },
              h('h2', null, t('lanTitle')),
              h(Chip, { state: lanChip }, lanOn ? t('lanOn') : t('lanOff')),
              h('span', { className: 'mr-title-tail' },
                h(Toggle, { checked: lanOn, onChange: setLanEnabled, label: t('lanEnable'), disabled: busy || tunnelBusy || localOnly }))),
            lanOn ? h('div', null,
              h(Row, { label: t('lanUrl'), value: status.lanUrl ?? t('noLanIp') },
                status.lanUrl ? h('button', { className: 'mr-btn', type: 'button', onClick: () => copy(status.lanUrl) }, t('copy')) : null),
              status.lanQr ? h('div', { className: 'mr-qr-wrap' },
                h('img', { className: 'mr-qr', src: status.lanQr, alt: `${t('qrAlt')} ${status.lanUrl ?? ''}` }),
                h('div', { className: 'mr-qr-side' }, h('p', { className: 'mr-hint' }, lanAuth ? t('qrHintToken') : t('qrHintNoAuth')))) : null,
              h(SwitchRow, { checked: lanAuth, label: t('lanAuth'), disabled: busy || localOnly, onChange: setLanAuth }),
              confirmLanOff ? h('div', { className: 'mr-warn' },
                h('strong', null, t('lanDisableConfirm')), ' ',
                h('span', null, t('lanDisableConfirmBody')),
                h('div', { className: 'mr-row', style: { borderTop: 0, minHeight: 0, paddingTop: 8 } },
                  h('span', { className: 'mr-row-label' }, null),
                  h('span', { className: 'mr-row-tail' },
                    h('button', { className: 'mr-btn', type: 'button', onClick: () => setConfirmLanOff(false) }, t('lanDisableKeep')),
                    h('button', { className: 'mr-btn danger', type: 'button', onClick: () => void disableLan() }, t('lanDisableOff'))))) : null,
              confirmNoAuth ? h('div', { className: 'mr-warn' },
                h('strong', null, t('lanNoAuthConfirm')), ' ',
                h('span', null, t('lanNoAuthConfirmBody')),
                h('div', { className: 'mr-row', style: { borderTop: 0, minHeight: 0, paddingTop: 8 } },
                  h('span', { className: 'mr-row-label' }, null),
                  h('span', { className: 'mr-row-tail' },
                    h('button', { className: 'mr-btn', type: 'button', onClick: () => setConfirmNoAuth(false) }, t('lanNoAuthKeep')),
                    h('button', { className: 'mr-btn danger', type: 'button', onClick: () => void disableLanAuth() }, t('lanNoAuthDisable'))))) : null,
              !lanAuth && !confirmNoAuth ? h('div', { className: 'mr-warn' }, t('lanNoAuthWarn')) : null,
              h('div', { className: 'mr-row' },
                h('span', { className: 'mr-row-label', id: 'mr-lanip-label' }, t('lanIp')),
                h('span', { className: 'mr-row-tail' },
                  h('select', {
                    className: 'mr-select', value: status.lanIpOverride ?? '', 'aria-labelledby': 'mr-lanip-label',
                    disabled: localOnly, onChange: (e) => run('lan.setOverride', { ip: e.target.value }),
                  },
                    h('option', { value: '' }, t('auto')),
                    (status.lanCandidates ?? []).map((ip) => h('option', { key: ip, value: ip }, ip))))))
            : h('p', { className: 'mr-hint' }, t('lanOffHint'))),

          h('section', { id: 'mr-public', className: 'mr-card mr-pub-card' },
            h('div', { className: 'mr-card-title' },
              h('h2', null, t('publicTitle')),
              h(Chip, { state: pubChip }, publicRunning ? t('running') : publicStarting ? t('starting') : publicFailed ? t('failed') : t('stateOff')),
              h('span', { className: 'mr-title-tail' },
                h(Toggle, {
                  checked: publicRunning || publicStarting, label: t('publicEnable'),
                  title: (!publicRunning && !publicStarting && !disclaimer) ? t('needAck') : t('publicEnable'),
                  disabled: (!publicRunning && !publicStarting) ? (localOnly || !configured || !disclaimer) : false,
                  onChange: (on) => void setPublic(on),
                }))),
            h('p', { className: 'mr-hint' }, t('publicHint')),
            !publicRunning && !publicStarting ? h('p', { className: 'mr-hint' }, t('publicOffHint')) : null,
            !publicRunning && !publicStarting && !disclaimer && !localOnly ? h('p', { className: 'mr-hint' }, t('needAck')) : null,
            h('button', {
              className: 'mr-disclosure', type: 'button',
              'aria-expanded': modeOpen,
              onClick: () => setModeOpen((v) => !v),
            },
              h('span', { className: 'mr-row-label' }, t('connectionMode')),
              h('span', { className: 'mr-disclosure-tail' },
                t(`mode${mode[0].toUpperCase()}${mode.slice(1)}`),
                h('span', { className: `mr-chevron ${modeOpen ? 'open' : ''}`.trim() }, h(Svg, { paths: ICONS.chevron, size: 14 })))),
            modeOpen ? h('div', null,
              h('div', { style: { display: 'flex', padding: '6px 0' } }, modeButtons),
              h('p', { className: 'mr-hint' }, t(`${mode}Hint`)),
              mode === 'custom' && !localOnly ? h('div', null,
                h('input', { className: 'mr-input', value: command, placeholder: t('placeholderCommand'), 'aria-label': t('customCommand'), onChange: (e) => setCommand(e.target.value) }),
                h('div', { className: 'mr-row', style: { borderTop: 0, minHeight: 0, paddingTop: 4 } },
                  h('span', { className: 'mr-row-label' }, null),
                  h('span', { className: 'mr-row-tail' }, h('button', { className: 'mr-btn', type: 'button', disabled: busy, onClick: () => run('tunnel.setCommand', { command }) }, t('save'))))) : null,
              mode === 'manual' && !localOnly ? h('div', null,
                h('input', { className: 'mr-input', value: manualUrl, placeholder: t('placeholderUrl'), 'aria-label': t('manualUrl'), onChange: (e) => setManualUrl(e.target.value) }),
                h('div', { className: 'mr-row', style: { borderTop: 0, minHeight: 0, paddingTop: 4 } },
                  h('span', { className: 'mr-row-label' }, null),
                  h('span', { className: 'mr-row-tail' }, h('button', { className: 'mr-btn', type: 'button', disabled: busy, onClick: () => run('tunnel.setManualUrl', { url: manualUrl }) }, t('save'))))) : null,
              mode === 'cloudflare' && !localOnly ? h('div', { style: { display: 'flex', flexDirection: 'column', gap: 6, paddingTop: 4 } },
                h('p', { className: 'mr-hint' }, t('cloudflareSetup')),
                h('input', {
                  className: 'mr-input', type: 'password', value: cloudflareToken,
                  placeholder: status?.cloudflareTokenSet ? t('cloudflareTokenSaved') : t('cloudflareTokenPlaceholder'),
                  autoComplete: 'new-password', spellCheck: false,
                  'aria-label': t('cloudflareToken'), onChange: (e) => setCloudflareToken(e.target.value),
                }),
                h('input', {
                  className: 'mr-input', value: cloudflareUrl, placeholder: t('cloudflareUrlPlaceholder'),
                  'aria-label': t('cloudflarePublicUrl'), onChange: (e) => setCloudflareUrl(e.target.value),
                }),
                h('div', { className: 'mr-row', style: { borderTop: 0, minHeight: 0, paddingTop: 2 } },
                  h('span', { className: 'mr-row-label' }, null),
                  h('span', { className: 'mr-row-tail' }, h('button', { className: 'mr-btn', type: 'button', disabled: busy || !cloudflareUrl.trim(), onClick: () => void saveCloudflare() }, t('save'))))) : null,
              localOnly && (mode === 'custom' || mode === 'manual' || mode === 'cloudflare') ? h('p', { className: 'mr-hint' }, t('localOnly')) : null,
            ) : null,
            !configured ? h('p', { className: 'mr-hint' }, t('needConfig')) : null,
            publicRunning || publicStarting ? null : h('label', { className: 'mr-row', style: { cursor: 'pointer' } },
              h('span', { className: 'mr-row-label' }, t('disclaimer')),
              h('span', { className: 'mr-row-tail' },
                h('span', { className: 'mr-checkbox' },
                  h('input', { type: 'checkbox', checked: disclaimer, 'aria-label': t('disclaimer'), onChange: (e) => setDisclaimer(e.target.checked) }),
                  h('span', { className: 'mr-box' })))),
            publicStarting ? h('div', { className: 'mr-row' },
              h('span', { className: 'mr-row-label' }, tunnel.detail ?? t('starting')),
              h('span', { className: 'mr-row-tail' }, h('button', { className: 'mr-btn', type: 'button', disabled: tunnelBusy, onClick: () => void setPublic(false) }, t('cancelStart')))) : null,
            publicFailed && tunnel.detail ? h('div', { className: 'mr-warn' }, tunnel.detail) : null,
            publicRunning && tunnel.origin === 'auto' ? h('p', { className: 'mr-hint' }, t('autoRestored')) : null,
            publicRunning && tunnel.url ? h('div', null,
              h('div', { className: 'mr-divider' }),
              h(Row, { label: t('publicUrl'), value: tunnel.url },
                h('button', { className: 'mr-btn', type: 'button', onClick: () => copy(tunnel.url) }, t('copy'))),
              tunnel.qr ? h('div', { className: 'mr-qr-wrap' },
                h('img', { className: 'mr-qr', src: tunnel.qr, alt: `${t('qrAlt')} ${tunnel.url ?? ''}` }),
                h('div', { className: 'mr-qr-side' },
                  h('p', { className: 'mr-hint' }, /^https:\/\/[a-z0-9-]+\.trycloudflare\.com/i.test(tunnel.url ?? '') ? t('qrHintToken') : t('qrHintPin')),
                  tunnel.health?.readyConnections != null ? h('p', { className: 'mr-hint' }, `${t('health')}: ${tunnel.health.readyConnections}`) : null)) : null) : null)) : null,

        status ? h('section', { id: 'mr-pin', className: 'mr-card mr-pin-card', style: { marginBottom: 'var(--mr-gap)' } },
          h('div', { className: 'mr-card-title' },
            h('h2', null, h(Svg, { paths: ICONS.lock, size: 15 }), t('pinTitle')),
            h('span', { className: 'mr-title-sub' }, localOnly ? t('pinHostOnly') : t('pinSubTitle'))),
          localOnly ? null : h('div', null,
            pinRow('lan'),
            h('div', { className: 'mr-divider' }),
            pinRow('public'))) : null,

        h('p', { className: 'mr-note' }, t('securityBody')));
    }

    return {
      name: 'dsh-mobile-remote-control',
      inject: ['slots', 'connection', 'locale', 'layout'],
      apply(ctx) {
        const t = ctx.locale.bind(NS);
        const rpcCall = (endpoint, payload, signal) => ctx.connection.rpc.call(CHANNEL, endpoint, payload, signal);
        ctx.effect(() => ctx.locale.register(NS, { zh: ZH, en: EN }), 'mobile-remote: locale dictionaries');
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist', id: PANEL_ID, order: 5, label: () => t('nav'), locale: NS,
        }, PanelIcon));
        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main', key: PANEL_ID, locale: NS,
          inject: () => ({ rpcCall, t, layout: ctx.layout }),
        }, Panel));
      },
    };
  },
});
