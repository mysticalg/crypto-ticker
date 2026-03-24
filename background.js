/* background.js - service worker
   Handles fetching prices on a schedule and broadcasting updates.
*/
const DEFAULT_CONFIG = {
  enabled: true,
  coins: [
    "bitcoin","ethereum","tether","solana","ripple","usd-coin","binancecoin","cardano","dogecoin","tron",
    "polkadot","litecoin","matic-network","avalanche-2","chainlink"
  ],
  vsCurrency: "usd",
  showChange: true,
  showLogos: true,
  placement: "bottom", // "top" | "bottom" | "floating"
  bgColor: "#0f172a", // slate-900
  textColor: "#e2e8f0", // slate-200
  accentUp: "#16a34a",
  accentDown: "#dc2626",
  fontSize: 14, // px
  speed: 60, // pixels per second
  refreshMinutes: 1, // min 1 due to chrome.alarms restriction
  decimals: 2
};

let cache = {
  timestamp: 0,
  items: []
};

// Ensure we have config and alarm set
chrome.runtime.onInstalled.addListener(async () => {
  const { config } = await chrome.storage.sync.get("config");
  if (!config) {
    await chrome.storage.sync.set({ config: DEFAULT_CONFIG });
  }
  await setupAlarm();
  // initial fetch
  await fetchAndBroadcast();
});

chrome.runtime.onStartup.addListener(async () => {
  await setupAlarm();
  await fetchAndBroadcast();
});

async function setupAlarm() {
  const { config } = await chrome.storage.sync.get("config");
  const cfg = config || DEFAULT_CONFIG;
  try {
    await chrome.alarms.clear("crypto-fetch");
  } catch (e) {}
  if (!cfg.enabled) {
    return;
  }
  const period = Math.max(1, Number(cfg.refreshMinutes || 1));
  chrome.alarms.create("crypto-fetch", { periodInMinutes: period });
}

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === "crypto-fetch") {
    fetchAndBroadcast();
  }
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  (async () => {
    if (msg?.type === "getConfig") {
      const { config } = await chrome.storage.sync.get("config");
      sendResponse({ config: config || DEFAULT_CONFIG });
      return;
    }
    if (msg?.type === "updateConfig") {
      await chrome.storage.sync.set({ config: msg.config });
      await setupAlarm();
      await fetchAndBroadcast();
      sendResponse({ ok: true });
      return;
    }
    if (msg?.type === "getPrices") {
      const { config } = await chrome.storage.sync.get("config");
      const cfg = config || DEFAULT_CONFIG;
      sendResponse({ cache, enabled: cfg.enabled });
      return;
    }
    if (msg?.type === "toggleEnabled") {
      const { config } = await chrome.storage.sync.get("config");
      const cfg = { ...(config || DEFAULT_CONFIG), enabled: msg.enabled };
      await chrome.storage.sync.set({ config: cfg });
      await setupAlarm();
      await fetchAndBroadcast();
      sendResponse({ ok: true });
      return;
    }
  })();
  return true; // keep sendResponse alive for async
});

async function fetchAndBroadcast() {
  try {
    const { config } = await chrome.storage.sync.get("config");
    const cfg = config || DEFAULT_CONFIG;
    if (!cfg.enabled) {
      cache = { timestamp: Date.now(), items: [] };
      broadcast({ type: "prices", cache, enabled: false });
      return;
    }
    const ids = (cfg.coins || DEFAULT_CONFIG.coins).join(",");
    const vs = (cfg.vsCurrency || "usd").toLowerCase();
    if (!ids.trim()) return;

    // Use CoinGecko /coins/markets to get image and 24h change with one call.
    const url = new URL("https://api.coingecko.com/api/v3/coins/markets");
    url.searchParams.set("vs_currency", vs);
    url.searchParams.set("ids", ids);
    url.searchParams.set("order", "market_cap_desc");
    url.searchParams.set("per_page", "250");
    url.searchParams.set("page", "1");
    url.searchParams.set("sparkline", "false");
    url.searchParams.set("price_change_percentage", "24h");

    const res = await fetch(url.toString(), { cache: "no-store" });
    if (!res.ok) throw new Error("API error " + res.status);
    const data = await res.json();

    // Normalize
    const items = (data || []).map(x => ({
      id: x.id,
      symbol: (x.symbol || "").toUpperCase(),
      name: x.name,
      price: x.current_price,
      change24h: x.price_change_percentage_24h,
      image: x.image
    }));

    cache = { timestamp: Date.now(), items };
    await chrome.storage.local.set({ "cryptoTickerCache": cache });
    broadcast({ type: "prices", cache, enabled: true });
  } catch (err) {
    console.error("fetchAndBroadcast error:", err);
    // still notify clients with last cache
    broadcast({ type: "prices", cache, enabled: true, error: String(err) });
  }
}

function broadcast(message) {
  try {
    chrome.tabs.query({}, (tabs) => {
      for (const t of tabs) {
        // Best-effort; content script may not exist
        chrome.tabs.sendMessage(t.id, message, () => void chrome.runtime.lastError);
      }
    });
  } catch (e) {}
}
