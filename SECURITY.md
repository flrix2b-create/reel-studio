# Security

Reel Studio runs locally and needs no account, API key or network service on the free path. It does start local processes (explainroo, Chrome, ffmpeg) and can optionally call services you connect yourself.

## Reporting a vulnerability

Please do not open a public issue for security problems. Use GitHub's private vulnerability reporting on this repository (Security → Report a vulnerability) with:

- what the problem is and where (file and command),
- steps to reproduce,
- what an attacker could do,
- the version or commit you tested.

You can expect an initial response within a few days. This is a volunteer project, so please allow time for a fix before public disclosure.

## Scope notes

- `publish` and `share` forward to explainroo and can upload after an explicit confirmation. Never share tokens, cookies or `.env` files in issues, logs or screenshots.
- Scripts in a reel folder (`scenes.js`) are code that explainroo runs in a browser page while rendering. Only render reels whose source you trust.
- Do not use Reel Studio to scrape Instagram, bypass logins, or post content you do not have rights to.
