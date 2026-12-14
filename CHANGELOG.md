# Changelog

## 1.2.0 — 2026-12-14

- Compatible with DSH 0.3.0-rc.1: widened `engines.dsh` to `>=0.2.1-rc.2 <0.4.0-0`.
- Migrated token minting from removed `connection.authenticatedUrl` to the `webserver/entry-url` event.
- Declared the private RPC route `auth: 'anonymous'` and removed the removed `connection.requestRejection` call, per the DSH 0.2.2-rc.2 WebServer/Connection migration.
- Updated README compatibility notes.


## 1.1.0 — 2026-12-08

- Added a fourth public-access mode: **Cloudflare Named Tunnel** with a Tunnel Token and your own public hostname, for a fixed, stable URL without quick-tunnel rate limits.
- The token is stored with `0600` permissions, passed to cloudflared via `TUNNEL_TOKEN`, and never returned by the status API or shown in the panel.
- Added setup guidance in both READMEs.


## 1.0.3 — 2026-12-07

- Quick tunnels now fail fast with a clear message when Cloudflare returns HTTP 429, instead of showing “starting” until timeout.
- Tunnel child processes are killed on every startup failure, preventing leftover cloudflared processes.


## 1.0.2 — 2026-12-07

- Added timeout and retries to the tunnel-binary download.
- Added a GitHub API asset-download fallback when the direct release host is blocked or unreachable.


## 1.0.1 — 2026-12-07

- Fixed quick-tunnel startup on macOS: cloudflared release assets are `.tgz` archives and are now downloaded and extracted correctly.
- Fixed the cached binary path (the state directory was appended twice), so an existing binary is reused instead of re-downloaded.
- Fixed tunnel mode selection: the controller now reads `tunnelMode` from settings instead of a nonexistent `mode` key.

## 1.0.0 — 2026-12-03

- Initial public release.
- Native DSH sidebar panel with LAN and public access control.
- LAN reverse proxy with loopback header rewriting, HTTP/WebSocket/SSE passthrough.
- Public access through a managed quick tunnel, a custom tunnel command, or a manual URL.
- Separate LAN and public access PINs, custom PIN support, rate limiting and remote read-only management.
- Dashboard UI with status tiles, sticky header, section jump, collapsible connection settings, light/dark themes and a phone layout.
- English and Chinese documentation, MIT license.
