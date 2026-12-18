# HW3 • Bedtime reminder for Pi

Use Node.js 22.19+ or 24 and npm in the repository root.

```sh
npm ci
npm test
npm run demo
npx pi -e ./bedtime.js
```

The demo loads the extension with Pi's SDK and invokes the registered
command with a console notification adapter. No model or API key is needed.
In interactive Pi, type `/bedtime-test` to replay the full example.
To step through your own simulated times in one session, try

```text
/bedtime-test 2026-12-18 21:59
/bedtime-test 2026-12-18 22:00
/bedtime-test 2026-12-18 22:30
/bedtime-test 2026-12-19 22:00
```

Expect no early alert, one bedtime reminder, a duplicate skipped and a
new reminder the next day. A bare command starts a fresh simulation.
Simulations use a temporary history removed on session shutdown. They
never adjust the system clock or claim a real reminder.

## Live behavior

The default bedtime is 22:00 local time. Edit the bedtime constant in
bedtime.js to change it (24-hour HH:mm). An interactive session checks at
startup and every 30 seconds until shutdown. Starting late still triggers
a reminder before midnight. Pi must be running. Headless sessions skip it.

The extension creates one empty directory per date under
`~/.pi/agent/bedtime-history/`. Atomic creation prevents duplicate alerts
across sessions and restarts. A thrown notification error releases the
claim and pauses live checks until restart. A crash between claiming and
displaying the alert can suppress that day's reminder.
