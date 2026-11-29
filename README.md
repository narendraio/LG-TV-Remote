# LG TV Remote (web)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
![Node.js >= 18](https://img.shields.io/badge/node-%3E%3D18-brightgreen)

Control an LG webOS TV from any browser on the same Wi‑Fi. A tiny Node.js server runs on your computer and talks to the TV over LG's local WebSocket API; your phone just opens a web page (installable as a PWA).

## Features

- D-pad, OK, Back, Home, Exit and number buttons
- Touchpad-style pointer and scrolling
- Volume, mute, channel up/down, media controls
- App launcher and input (HDMI) switcher
- Send text to the TV's on-screen keyboard
- Power off, screen off, and **Wake-on-LAN** power on
- Automatic TV discovery (SSDP + network scan)
- Keyboard shortcuts on desktop
- **Live view of the TV screen** on your phone (~1 fps, no audio) with playing/paused status
- **YouTube search**: find a song on your phone, tap it to play on the TV, Next / Previous
- No cloud, no account — everything stays on your local network

## Requirements

- Node.js 18 or newer
- An LG TV running webOS, on the same network as the computer running the server

## Run with Docker

Good for an always-on box like a Raspberry Pi or home server (Linux):

```bash
docker compose up -d
```

The container uses **host networking** so TV discovery (SSDP) and Wake-on-LAN broadcasts reach your LAN. Pairing data is kept in a `tv-remote-data` volume. Docker Desktop on macOS/Windows does not support host networking the same way, so there just use `npm start`.

## Run

```bash
git clone https://github.com/narendraio/LG-TV-Remote.git
cd LG-TV-Remote
npm install
npm start
```

Then open:

- On the computer: http://localhost:8080
- On your phone: the `http://<computer-ip>:8080` URL printed in the terminal (also shown under **Setup** in the app)

Use a different port with `PORT=9000 npm start`.

### Optional PIN

Anyone on your Wi‑Fi can open the remote by default. To require a PIN:

```bash
REMOTE_PIN=4821 npm start
```

The browser asks for the PIN once and remembers it. After 5 wrong attempts a device is locked out for a minute.

On macOS you can also double-click `start.command`.

## First-time pairing

1. Turn the TV on.
2. Open the page → **Setup** → **Find TVs** → tap your TV (or type its IP).
3. The TV shows "Allow this device?" — choose **Yes** with the TV remote.

The pairing key is saved to `config.json` (git-ignored), so it reconnects automatically afterwards. See `config.example.json` for the format.

## Wake from off

The **Wake** button sends a Wake-on-LAN packet. On the TV enable
*Settings → General → Devices → TV On With Mobile → Turn on via Wi‑Fi* (menu names vary by model). The MAC address is learned automatically the first time you connect.

## Command line

Control the TV from a terminal, scripts, cron jobs or Siri/Android shortcuts while the server is running:

```bash
npm run tv -- volume up
npm run tv -- volume 20
npm run tv -- launch netflix
npm run tv -- input hdmi2
npm run tv -- off
npm run tv -- yt arijit singh            # play the top YouTube result
npm run tv -- help        # all commands
```

Run `npm link` once to get a global `tv` command (`tv mute`, `tv home`, …).
To control a server on another machine, set `TV_REMOTE_URL=http://192.168.1.10:8080`.

Every action is also a plain HTTP call, e.g. `curl -X POST http://localhost:8080/api/button/HOME`.

## YouTube

The **YouTube** tab lets you change what's playing from another room: search for a song or video, tap a result and it plays on the TV. **⏮ / ⏭** play the previous / next result from that search; ▶ and ❚❚ play and pause. The card at the top shows the song you started from this app and whether the TV is playing or paused.

It works without any setup by reading YouTube's search page. That can break if YouTube changes their site, so for a reliable setup add a free YouTube Data API key ([create one](https://console.cloud.google.com/apis/library/youtube.googleapis.com), about 100 searches a day free):

```bash
YOUTUBE_API_KEY=your-key npm start
```

or put `"youtubeApiKey": "your-key"` in `config.json`.

If someone changes the video with the TV's own remote, the card still shows the last song picked here: the TV doesn't report the title of what YouTube is playing.

From a terminal: `tv yt kishore kumar songs` (plays the top result), `tv yt next`, `tv yt now`.

## Keyboard shortcuts (desktop)

Arrows = navigate · Enter = OK · Backspace = Back · Esc = Exit · `h` = Home · `m` = Mute · `+`/`-` = volume · Space = pause · digits = numbers

## Security

By default the server has no authentication and listens on all network interfaces, so anyone on your network can control the TV. Set `REMOTE_PIN` (see above) to require a PIN. Only run it on a trusted network and never expose it to the internet. See [SECURITY.md](SECURITY.md).

## Contributing

Issues and pull requests are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)

## Disclaimer

This is an independent project and is not affiliated with, endorsed by, or sponsored by LG Electronics. "LG" and "webOS" are trademarks of their respective owners.
