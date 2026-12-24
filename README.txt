UnoApp b1v32
Upload contents to existing repository root, preserving sounds/.
Sound matching is case-insensitive by losing player. Public GitHub contents API refreshes inventory on launch and focus; bundled sounds/index.json is the fallback if offline or rate limited. Update that JSON list for offline fallback when adding sounds. Existing database and settings retained. Export a backup before updating.

Matches/List: completed match winner appears beside the yellow time cell. Matches/Count: daily wins for Don and Paula, excluding incomplete matches from win totals.
Matches/Count: totals first, with blue for Don when his completed match wins exceed Paula’s, pink for Paula when her wins exceed Don’s, no highlight when tied, for totals and each date.

Cache isolation: only this build's own cache is read or written. Only older UnoApp build caches are removed. No database or settings storage is removed. The app shell is fetched fresh and validated as UnoApp before being cached; the service worker never serves a cached page from another app.
Recovery: close old UnoApp/incorrect Usage tabs, deploy the ZIP at the existing UnoApp repository root, and open https://rendeb-dsb.github.io/UnoApp/?repair=132 in normal Chrome. Wait for "Cache repair ready", then tap "Open normal UnoApp". Do not clear site data.
