# DSH Mobile Remote Control

[中文文档](README.zh.md)

Control the DeepSeek Harness (DSH) running on your computer from a phone. A native left-sidebar panel exposes LAN and public access, QR codes, access PINs, and safe controls in a compact dashboard.

![Mobile remote control panel](docs/screenshots/panel-light.png)

| Dark theme | Phone layout |
|---|---|
| ![Dark theme](docs/screenshots/panel-dark.png) | ![Phone layout](docs/screenshots/panel-phone.png) |

*Screenshots show the Chinese UI; the panel follows the DSH locale.*

## Features

- **LAN access** — A reverse proxy listens on `0.0.0.0` and rewrites `Host` / `Origin` / `Referer` to the loopback DSH web origin, then passes HTTP, WebSocket and SSE traffic through. A phone on the same Wi‑Fi sees the same DSH interface as the desktop, including sessions, approvals and questions.
- **Public access** — Four modes: a managed quick tunnel with `/ready` health probing and automatic rebuild, a **stable Cloudflare named tunnel** using your own domain and a tunnel token, a custom tunnel command (`$PORT` is available; the public URL is parsed from stdout), or a manually entered URL. Separate public and LAN PINs, a mandatory disclaimer, and optional restore on startup.
- **Custom access PINs** — Each scope gets an independent PIN. The default is a CSPRNG-generated 12-digit number; a custom PIN can be 8–64 letters, digits, `-` or `_`. Reveal, copy, rotate or restore the random PIN from the local DSH page.
- **Dashboard UI** — Four status tiles, sticky header, clickable tiles that jump to their section, collapsible connection settings, equal-height cards, state chips, and a refresh button with visible feedback. Light/dark themes follow DSH; the layout reflows cleanly at 390 px.
- **Security** — PIN files are stored with `0700` directory and `0600` file modes. Login cookies are derived from a process session key; failed logins and bad URL tokens are rate-limited; WebSocket upgrades obey the same lockout. Access tiers are derived from transport evidence rather than a client-supplied `Host` header. Remote callers can read status and stop public access, but cannot change PINs, tunnel commands, security switches or settings; status responses redact PINs for remote callers.
- **Reliability** — Proxy ports fall back when occupied; LAN IPs are scored across network interfaces; the tunnel binary is downloaded on first use with SHA-256 verification when the vendor checksum manifest is available; `/ready` health checks rebuild dead tunnels.

## Install

Clone the repository, then in DSH open **Plugins → Add plugin** and select the repository directory.

```bash
git clone https://github.com/z1339542575/dsh-mobile-remote-control.git
cd dsh-mobile-remote-control
```

The sidebar entry **Mobile remote control** appears after activation. The first quick-tunnel start downloads a tunnel binary (about 20 MB). If that download is blocked, choose **Custom command** or **Manual URL** instead.

> If you forked this repository, replace the repository URLs in `package.json` with your own before publishing.

## Quick start

1. Open **Mobile remote control** in the left sidebar.
2. **LAN** — Turn on **Enable LAN access**. The address, QR code and LAN PIN appear. Scanning the QR logs in automatically; opening a copied URL requires the PIN. Turning LAN off asks for confirmation because it also disconnects phones currently connected through it.
3. **Public** — Expand **Connection**, choose Quick, Named, Custom or Manual, tick the security disclaimer, then turn on **Enable public access**. Only the quick-tunnel QR logs in automatically; custom/manual QR codes and copied URLs require the public PIN. A phone can turn public access off but cannot start it or change the mode.
4. **Access PIN** — From the local DSH page, reveal, copy, rotate, set a custom PIN, or restore a random one. Changing a PIN invalidates the old login cookie immediately.

## Stable Cloudflare named tunnel

Quick tunnels are free but rate-limited and change their URL on every start. For a stable setup:

1. In Cloudflare Zero Trust, open **Networks → Tunnels**, create a tunnel and copy its token.
2. Add a **Public Hostname** for that tunnel, pointing its service to `HTTP://127.0.0.1:3086` (or the proxy port shown in the panel).
3. In this panel choose **Named**, paste the token and the public URL (for example `https://dsh.example.com`), then save.
4. Tick the disclaimer and enable public access. The URL stays fixed, `/ready` health checks apply, and quick-tunnel rate limits do not.

The token is stored with `0600` file permissions and is never returned by the status API or shown in the panel after saving.

## Interface notes

- The header stays visible while scrolling. Click the LAN, Public or Access PIN tile to jump to that card.
- **Connection** is collapsed by default; the current mode is shown in the summary line.
- On desktop the two access cards sit side by side with equal height; on narrow screens they stack and rows wrap.
- The refresh button spins, shows a short confirmation and updates a timestamp.

## How it works

- A Host plugin starts the proxy, tunnel controller and a loopback RPC channel.
- The Client module registers a `sidebar.panellist` entry and a matching `main` panel, using DSH locale and theme services. No Harness UI package is imported.
- Access tiers come from socket and tunnel evidence, with known public hosts and edge headers taking precedence over a forgeable `Host` value.
- The RPC channel is marked when traffic arrives through the proxy. Remote requests are limited to status reads and stopping public access, and status redacts PINs.
- State and PINs live in `$DSH_HOME/mobile-remote/`; the user's profile patch file is never rewritten by this plugin.

## Security notes

Public access effectively exposes code execution on the host with your permissions. Keep the URL and PIN private, disable public access when finished, and prefer a long custom PIN for long-lived tunnels. A remote PIN holder cannot read the LAN PIN, change PINs, change tunnel commands, or alter security switches.

- Cloudflare quick tunnels are rate-limited. If provisioning returns HTTP 429, wait a while and retry, or switch to Custom command / Manual URL.

## Plugin market

The package declares the metadata a DSH plugin index reads: `dsh.bundle`, `dsh.client`, keywords, `engines.dsh`, and compatibility notes. To make the repository discoverable:

1. Push the repository to GitHub and keep the `repository` / `homepage` URLs in `package.json` accurate.
2. Optionally publish to npm; GitHub installation works without a registry release.
3. Submit the repository URL to the DSH plugin index you use. Useful search terms are `dsh mobile`, `phone remote`, `LAN remote`, and `public tunnel`.

## Requirements

- DeepSeek Harness 0.2.1-rc.2 through 0.3.x (`>=0.2.1-rc.2 <0.4.0-0`; tested on 0.3.0-rc.1)
- Node.js 22 or newer
- `qrcode` (installed as a dependency)
- A tunnel binary for quick-tunnel mode

## Limitations

- Desktop "advanced" mode may lack the web layout and can render a blank phone page.
- End-to-end encrypted relay, per-device pairing and tiered permissions are not implemented.
- Tunnel command and manual URL fields are local-only; a phone panel shows them read-only.
- From a phone, PIN reveal/rotate/custom/reset and security switches are read-only; only stopping public access is allowed.

## Roadmap

- Optional encrypted relay transport
- Device pairing and revocation
- Read-only / approve / full access tiers
- Configurable trust policies and audit events

## License

MIT. See [LICENSE](LICENSE).
