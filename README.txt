Crypto Ticker Overlay — WebExtension (Chrome/Edge/Firefox)
=========================================================

What it does
------------
• Displays a slim, configurable ticker bar at the top or bottom of every webpage.
• Shows live crypto prices (and 24h change) for coins you choose.
• Uses the free CoinGecko API (no key required).
• Fully configurable via the extension's Options page:
    - Coins (via CoinGecko IDs)
    - Fiat currency (USD, EUR, GBP, etc.)
    - Update interval (min 1 minute)
    - Placement (top, bottom, floating)
    - Font size, scroll speed, colors
    - Show/hide logos and 24h change
    - Enable/disable switch

How to install (Chrome/Edge/Brave)
----------------------------------
1) Unzip this folder somewhere convenient.
2) Go to chrome://extensions (or edge://extensions).
3) Turn on "Developer mode".
4) Click "Load unpacked" and select the unzipped folder.
5) Open any website to see the ticker. Use the toolbar icon to toggle, or open Options to configure.

Firefox
-------
This is a standard MV3 WebExtension and works in Firefox Nightly/Developer Edition with MV3 enabled. To install temporarily:
1) Go to about:debugging#/runtime/this-firefox
2) Click "Load Temporary Add-on" and pick any file in the unzipped folder (e.g., manifest.json).

Notes
-----
• CoinGecko rate limits apply. The extension updates prices via the background service worker and pushes updates to all tabs.
• The minimum refresh is 1 minute because browser alarms don't allow smaller periods.
• Some pages (like chrome:// or the Web Store) do not allow content scripts — the ticker won’t appear there.
• If you want more exotic coins, ensure you use their correct CoinGecko IDs.

Buy me a coffee: https://buymeacoffee.com/dhooksterm

Donate with crypto — Solana (SOL): `G7UcLGoFL8fMuJk1D2eHBCtX8sLYedLZygg4kmK9Kwuw`
