# Changelog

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
