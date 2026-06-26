# Hockey Standings Service

Self-hosted endpoint for the Google Sheets button. Apps Script sends sheet rows to this service, and this service renders the standings image locally with Playwright, then posts a Discord webhook message.

## What Runs Where

- Google Apps Script reads the sheet and calls `https://hockey.katancik.com/send`.
- This Docker service receives the rows, sorts them, renders `standings.png`, and calls Discord from your home server.
- Every successful run posts a fresh Discord message.
- Apps Script uses `DISCORD_DELIVERY.mode` to choose one destination: `standings-channel`, `mod-preview`, or `render-only`.
- Apps Script can set `DISCORD_DELIVERY.replaceLastMainMessage = true` to delete the previous service-posted main standings message before posting the fresh one.
- Apps Script can override the server's default image styling by sending `visualConfig`.

## Files

- `src/server.js`: HTTP API.
- `src/standings.js`: row normalization, sorting, and change hashing.
- `src/config.js`: app settings and default visual config.
- `src/renderHtml.js`: HTML/CSS for the standings image.
- `src/renderer.js`: Playwright screenshot renderer.
- `src/discord.js`: Discord webhook post/delete with retry handling.
- `data/state.json`: created at runtime; stores the Discord message ID and last payload hash.

## Local Setup

From this directory:

```sh
cp .env.example .env
openssl rand -hex 32
```

Put the generated token in `.env` as `STANDINGS_TOKEN`. Use the same token as `HOCKEY_STANDINGS_TOKEN` in Apps Script.

Set `DISCORD_WEBHOOK_URL` in `.env` to your Discord webhook URL.

To enable mod-channel previews, create a separate Discord webhook in `#mod-stuff` and set `MOD_DISCORD_WEBHOOK_URL` in `.env` to that webhook URL.

Build and run:

```sh
docker compose up -d --build
docker compose logs -f
```

Check the local health endpoint:

```sh
curl http://127.0.0.1:18080/healthz
```

Send a test payload:

```sh
TOKEN="the-token-from-your-env-file"

curl -X POST http://127.0.0.1:18080/send \
  -H "Content-Type: application/json" \
  -H "X-Standings-Token: $TOKEN" \
  -d '{
    "seasonName": "Spring 2026 Standings",
    "deliveryMode": "render-only",
    "rows": [
      ["Team A", 4, 0, 0, 0, 12, 20, 10, 10],
      ["Team B", 3, 1, 0, 0, 11, 18, 11, 7],
      ["Team C", 2, 1, 1, 0, 9, 15, 12, 3]
    ]
  }'
```

## Cloudflare Tunnel Setup

If you already have a remotely managed Cloudflare tunnel:

1. Open the Cloudflare dashboard.
2. Go to Zero Trust > Networks > Connectors > Cloudflare Tunnels.
3. Select your existing tunnel.
4. Add a public hostname.
5. Set the subdomain to `hockey`.
6. Set the domain to `katancik.com`.
7. Set service type to `HTTP`.
8. Set service URL based on where `cloudflared` runs:
   - `localhost:18080` if `cloudflared` runs directly on the host.
   - `host.docker.internal:18080` if `cloudflared` runs in Docker on Docker Desktop.
   - `hockey-standings:8080` if `cloudflared` and this service share the same Docker network.
9. Save the hostname.
10. Test `https://hockey.katancik.com/healthz`.

If you need a new tunnel, create it in the same Cloudflare Tunnels page, choose `cloudflared`, run the install command Cloudflare gives you on the server, then add the same public hostname above.

## Apps Script Setup

Use `../apps-script/discordStandings.gs` as the Apps Script code.

1. In Apps Script, add a script property named `HOCKEY_STANDINGS_TOKEN` with the same value as `STANDINGS_TOKEN` from `.env`.
2. Set `DISCORD_DELIVERY.mode`:
   - `standings-channel`: post to the main standings channel.
   - `mod-preview`: post only to the configured mod preview channel.
   - `render-only`: render the image and post nowhere.
3. Set `DISCORD_DELIVERY.replaceLastMainMessage = true` only when `mode` is `standings-channel` and you want to delete the previous service-posted main message before posting.
4. Adjust `VISUAL_CONFIG` near the top of `../apps-script/discordStandings.gs` to change colors, fonts, table labels, render size, or title text.
5. Assign your Sheets button to `sendStandingsImageToDiscord`.
6. Press the button from Sheets.

## Operations

View logs:

```sh
docker compose logs -f
```

Restart:

```sh
docker compose restart
```

Stop:

```sh
docker compose down
```

To make the next main-channel run post without deleting the previous service-posted message, set `DISCORD_DELIVERY.replaceLastMainMessage = false` in Apps Script.
