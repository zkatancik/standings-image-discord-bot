# Hockey Standings

Tools for posting standings from Google Sheets to Discord.

## Project Layout

- `apps-script/discordStandings.gs`: Google Apps Script button handler for the Sheet.
- `hockey-standings-service/`: Node/Express service that renders the standings image and posts to Discord.

## Secrets

Do not commit runtime secrets. The service reads secrets from `hockey-standings-service/.env`, which is ignored by git. The Apps Script reads `HOCKEY_STANDINGS_TOKEN` from Apps Script project properties.

See `hockey-standings-service/README.md` for local setup, Docker, Cloudflare Tunnel, and Apps Script deployment notes.
