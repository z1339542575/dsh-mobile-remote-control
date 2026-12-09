# Plugin Market Submission Materials

This file contains everything needed to submit **DSH Mobile Remote Control** to the configured DSH plugin indexes.

## Canonical metadata

| Field | Value |
|---|---|
| npm name | `dsh-mobile-remote-control` |
| Display name (EN) | DSH Mobile Remote Control |
| Display name (ZH) | 移动远控 |
| Version | `1.1.0` |
| Author | `z1339542575` |
| Repository | `https://github.com/z1339542575/dsh-mobile-remote-control` |
| Homepage | `https://github.com/z1339542575/dsh-mobile-remote-control#readme` |
| License | MIT |
| Category (best fit) | `remote` / `integration` / `tools` |
| Install source | npm: `dsh-mobile-remote-control`; Git: repository URL above |
| DSH compatibility | `>=0.2.1-rc.2 <0.3.0-0` |

### Keywords / GitHub topics

```
dsh dsh-plugin deepseek-harness mobile remote remote-control lan tunnel cloudflared cloudflare-tunnel phone qrcode pin sidebar
```

### Short descriptions

**EN:** Control DeepSeek Harness from your phone over LAN or a stable Cloudflare tunnel, with a sidebar dashboard, QR login and custom access PINs.

**ZH:** 用手机通过局域网或稳定的 Cloudflare 隧道控制电脑上的 DSH，提供侧栏面板、二维码登录与自定义访问密码。

---

## Index-specific notes

### 1. Open Plugin Market — `polang233/dsh-plugin-index`

Index: `https://cdn.jsdelivr.net/gh/polang233/dsh-plugin-index@main/public/index.json`

Its entries are generated from **npm registry metadata** and versions use `source.type: "npm"`. To appear here, publish the package to npm first, then open an issue/PR in that repository requesting inclusion with the repository URL.

Suggested entry (adjust `publishTimestamp` after publishing):

```json
{
  "name": "dsh-mobile-remote-control",
  "title": { "en": "DSH Mobile Remote Control", "zh": "移动远控" },
  "description": {
    "en": "Control DSH from your phone over LAN or a stable Cloudflare tunnel, with QR login and custom access PINs.",
    "zh": "用手机通过局域网或稳定的 Cloudflare 隧道控制 DSH，支持二维码登录与自定义访问密码。"
  },
  "author": "z1339542575",
  "repository": { "url": "https://github.com/z1339542575/dsh-mobile-remote-control" },
  "homepage": "https://github.com/z1339542575/dsh-mobile-remote-control#readme",
  "metadata": {
    "category": "integrations",
    "keywords": ["dsh", "dsh-plugin", "deepseek-harness", "mobile", "remote", "lan", "tunnel", "cloudflared"]
  },
  "versions": [
    { "version": "1.1.0", "publishTimestamp": 0, "source": { "type": "npm", "registry": "https://registry.npmjs.org/" }, "engines": { "dsh": ">=0.2.1-rc.2 <0.3.0-0" } }
  ]
}
```

### 2. DSH Plugin Index — `REALOIYO/dsh-plugin-market`

Index: `https://cdn.jsdelivr.net/gh/REALOIYO/dsh-plugin-market@main/index.json`

Description says it is **rebuilt daily from every installable DSH bundle on npm**. Publishing to npm is the practical way in. The package name, description, keywords, repository and `engines.dsh` in `package.json` are already suitable.

### 3. DSH.SO top-rank — `cdn.dsh.so/market/top-rank.json`

Index: `https://cdn.dsh.so/market/top-rank.json`

This is a curated leaderboard built from stars, npm downloads and commit activity. It is not a manual submission list; publish to npm/GitHub, add the topics above, and accumulate activity. A new project will not appear immediately.

### 4. DSH Plugin Market — `realguan/dsh-plugin-market`

Index: `https://cdn.jsdelivr.net/gh/realguan/dsh-plugin-market@dist/dsh-index.json`

This index supports `source.type: "git"` and has a dedicated `remote` category, making it the best first manual submission target. Suggested entry:

```json
{
  "name": "dsh-mobile-remote-control",
  "title": "移动远控",
  "description": {
    "en": "Control DSH from your phone over LAN or a stable Cloudflare named tunnel, with QR login, custom PINs and a sidebar dashboard.",
    "zh": "用手机通过局域网或稳定的 Cloudflare 固定隧道控制 DSH，支持二维码登录、自定义密码与侧栏仪表盘。"
  },
  "author": "z1339542575",
  "homepage": "https://github.com/z1339542575/dsh-mobile-remote-control",
  "repository": { "url": "https://github.com/z1339542575/dsh-mobile-remote-control" },
  "metadata": {
    "category": "remote",
    "keywords": ["dsh", "dsh-plugin", "deepseek-harness", "mobile", "remote-control", "lan", "tunnel", "cloudflare", "qrcode", "pin"],
    "labels": ["network", "host-runtime"],
    "sortKeys": { "stars": 0, "added": 0 },
    "engines": { "dsh": ">=0.2.1-rc.2 <0.3.0-0" }
  },
  "versions": [
    {
      "version": "1.1.0",
      "publishTimestamp": 1796832000,
      "source": {
        "type": "git",
        "url": "https://github.com/z1339542575/dsh-mobile-remote-control",
        "commit": "544688917c7a473824b16d79f8054f9df797d277"
      }
    }
  ]
}
```

---

## PR / Issue template

**Title:** `Add plugin: dsh-mobile-remote-control (DSH Mobile Remote Control / 移动远控)`

**Body:**

```markdown
## Plugin

- Name: `dsh-mobile-remote-control`
- Display: DSH Mobile Remote Control / 移动远控
- Repository: https://github.com/z1339542575/dsh-mobile-remote-control
- Homepage: https://github.com/z1339542575/dsh-mobile-remote-control#readme
- Version: 1.1.0
- License: MIT
- DSH: >=0.2.1-rc.2 <0.3.0-0

## What it does

Control the DeepSeek Harness running on a computer from a phone. Supports LAN access,
a free Cloudflare quick tunnel, a stable Cloudflare named tunnel, custom tunnel
commands and manual URLs. Includes QR login, separate LAN/public access PINs,
custom PINs, rate limiting and a read-only remote management surface.

## Why it fits

Category: Remote & Mobile / Integrations.
Keywords: dsh, dsh-plugin, deepseek-harness, mobile, remote, lan, tunnel, cloudflare, qrcode, pin.

## Checklist

- [ ] Package manifest has dsh.bundle and dsh.client
- [ ] README.md is English, README.zh.md is Chinese
- [ ] LICENSE is MIT
- [ ] Screenshots are included under docs/screenshots/
- [ ] No secrets or personal data in the repository
```

---

## Post-push checklist

1. Push the repository to GitHub.
2. Add the GitHub topics listed above.
3. Publish to npm with `npm publish` (needed for indexes 1 and 2).
4. GitHub release/tag `v1.1.0` is live: https://github.com/z1339542575/dsh-mobile-remote-control/releases/tag/v1.1.0
5. Open PRs/issues in indexes 1 and 4 using the template.
6. Wait for indexes 2 and 3 to rebuild; they are automatic and may take days.
