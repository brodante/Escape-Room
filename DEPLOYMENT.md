# Hosting Escape Protocol — Brodante

Use a persistent Node.js host (for example a VPS, Render, Fly.io or Railway service supporting WebSocket upgrades) and persistent PostgreSQL. Static hosting alone cannot run rooms. Use one server process / one replica: active sessions are cached in process memory; Drizzle writes checkpoints to `escape_rooms` on actions and periodically during play. There is no distributed lock or pub/sub. Back up the database, plan retention and remove expired data during maintenance. No external deployment is performed by this project.

1. Install Node 22+, provision PostgreSQL, and set `DATABASE_URL` securely in the runtime and schema setup environment. Use your provider's TLS connection options. Do not expose database credentials in client environment variables. For local development copy `.env.example` to `.env` and edit it. Never publish `.env`.
2. Run `npm ci` and `npx drizzle-kit push` on a dedicated database (review proposed changes before applying to existing installations). Run `npm run build`. Keep the project, `.next`, `public` and runtime dependencies on the server. Do not export as static HTML.
3. Start with `node server.mjs` on the configured `PORT` (default 3000). Set PORT in the process environment, not the browser. The server listens on 0.0.0.0. Check `/api/health`. Use a process supervisor with automatic restarts. For local development use `node server.mjs --dev` or `npm run dev` for the HTTP version. Never run both on the same port.
4. Reverse proxy the entire origin, including `/api/game` POSTs, `/play` upgrades and Next resources. Preserve the public Host and Origin. The WebSocket handler checks the browser's origin host against `PUBLIC_HOST` (hostname plus optional port, no scheme) or the incoming Host. Configure one canonical public host. Do not wildcard allowed origins. Use HTTPS with WSS in production. Restrict direct access to the internal Node port, set rate limits and body size limits at the edge and allow long-lived connections. Example nginx location within a TLS virtual host:

```nginx
location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Host $http_host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_read_timeout 120s;
    client_max_body_size 16k;
}
```

5. Open the public URL, create a password-protected room and test from a second device. For a trusted local network use the server machine's LAN IP and allow the port through its firewall. Access the game using that IP before copying links. Plain HTTP outside localhost may restrict browser features. No public database port is needed.

The standard `npm start` and managed Next previews can use same-origin HTTP synchronization if the custom WebSocket route isn't hosted. Socket or HTTP clients exchange authoritative snapshots at approximately 8 Hz when latency permits. This is designed for small private groups, not a public high-volume game service. Use `ORIGIN=https://your-host SOCKET=1 node tests/rooms.mjs` for a socket smoke test. Check browser network tools for a 101 upgrade on `/play`. If HTTP works but upgrades fail, check the host, scheme and proxy headers.
