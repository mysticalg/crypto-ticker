/* content.js - injects a ticker overlay into pages via Shadow DOM */
(function() {
  let root, ui, track, cfg, isBuilt = false, dismissed = false;

  chrome.runtime.sendMessage({ type: "getConfig" }, ({ config }) => {
    cfg = config;
    if (cfg.enabled) build();
  });

  chrome.runtime.onMessage.addListener((msg) => {
    if (msg?.type !== "prices") return;
    if (typeof msg.enabled === "boolean") {
      cfg = { ...(cfg || {}), enabled: msg.enabled };
    }
    if (!cfg?.enabled) {
      destroy();
      return;
    }
    if (dismissed) return;
    if (!isBuilt) build();
    render(msg.cache?.items || []);
  });

  function build() {
    if (isBuilt || dismissed) return;
    if (document.getElementById("crypto-ticker-overlay-root")) return;

    root = document.createElement("div");
    root.id = "crypto-ticker-overlay-root";

    const where = cfg.placement || "bottom";
    const isFloating = where === "floating";

    root.style.all = "initial";
    root.style.position = "fixed";
    root.style.zIndex = "2147483647";

    if (isFloating) {
      root.style.left = "50%";
      root.style.bottom = "16px";
      root.style.width = "min(720px, calc(100vw - 24px))";
      root.style.transform = "translateX(-50%)";
    } else {
      root.style[where === "top" ? "top" : "bottom"] = "0";
      root.style.left = "0";
      root.style.width = "100%";
    }

    const shadow = root.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = `
      :host { all: initial; }
      * { box-sizing: border-box; font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, Apple Color Emoji, Segoe UI Emoji; }
      .bar {
        background: ${cfg.bgColor};
        color: ${cfg.textColor};
        border-top: 1px solid #00000022;
        border-bottom: 1px solid #00000022;
        ${isFloating ? "border: 1px solid #00000022; border-radius: 14px; box-shadow: 0 14px 34px #02061740;" : ""}
      }
      .wrap { display: flex; align-items: center; gap: 8px; padding: 6px 10px; overflow: hidden; white-space: nowrap; }
      .badge { font-weight: 600; opacity: .9; margin-right: 8px; }
      .track { display: inline-flex; gap: 18px; will-change: transform; }
      .item { display: inline-flex; align-items: center; gap: 8px; font-size: ${cfg.fontSize || 14}px; }
      .name { opacity: .85; font-weight: 600; }
      .price { font-variant-numeric: tabular-nums; }
      .chg { font-variant-numeric: tabular-nums; font-weight: 700; }
      .up { color: ${cfg.accentUp}; }
      .down { color: ${cfg.accentDown}; }
      .sep { opacity: .2; }
      .img { width: 16px; height: 16px; border-radius: 50%; }
      .controls { margin-left: auto; display: inline-flex; gap: 8px; align-items: center; }
      .btn { cursor: pointer; opacity: .75; transition: opacity .15s ease; }
      .btn:hover { opacity: 1; }
      @keyframes scrollLeft {
        from { transform: translateX(0); }
        to { transform: translateX(-50%); }
      }
    `;
    shadow.appendChild(style);

    ui = document.createElement("div");
    ui.className = "bar";
    ui.innerHTML = `
      <div class="wrap">
        <span class="badge">CRYPTO</span>
        <div class="viewport" style="overflow:hidden; flex:1;">
          <div class="track"></div>
        </div>
        <div class="controls">
          <span class="btn" id="ct-pause" title="Pause/Play">&#x23EF;</span>
          <span class="btn" id="ct-options" title="Settings">&#9881;</span>
          <span class="btn" id="ct-close" title="Hide">&times;</span>
        </div>
      </div>
    `;
    shadow.appendChild(ui);
    document.documentElement.appendChild(root);

    track = ui.querySelector(".track");
    isBuilt = true;

    ui.querySelector("#ct-options").addEventListener("click", () => {
      chrome.runtime.openOptionsPage();
    });
    ui.querySelector("#ct-close").addEventListener("click", () => {
      dismissed = true;
      destroy();
    });
    ui.querySelector("#ct-pause").addEventListener("click", toggleAnim);

    chrome.runtime.sendMessage({ type: "getPrices" }, (resp) => {
      if (resp?.enabled === false) {
        cfg = { ...(cfg || {}), enabled: false };
        destroy();
        return;
      }
      if (resp?.cache?.items?.length) render(resp.cache.items);
    });
  }

  function toggleAnim() {
    if (!track) return;
    const running = track.style.animationPlayState !== "paused";
    track.style.animationPlayState = running ? "paused" : "running";
  }

  function destroy() {
    if (root) root.remove();
    root = null;
    ui = null;
    track = null;
    isBuilt = false;
  }

  function render(items) {
    if (!track) return;
    if (!items || items.length === 0) {
      track.innerHTML = `<span style="opacity:.7">No data</span>`;
      return;
    }

    const showLogos = !!cfg.showLogos;
    const showChange = !!cfg.showChange;
    const vs = (cfg.vsCurrency || "usd").toUpperCase();
    const decimals = Math.min(8, Math.max(0, Number(cfg.decimals ?? 2)));

    const nfCurrency = new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: vs,
      maximumFractionDigits: decimals
    });

    const parts = [];
    for (const it of items) {
      const chg = Number(it.change24h ?? 0);
      const cls = chg >= 0 ? "up" : "down";
      const arrow = chg >= 0 ? "&#9650;" : "&#9660;";
      const price = nfCurrency.format(it.price);
      const changeText = showChange ? `<span class="chg ${cls}">${arrow} ${Math.abs(chg).toFixed(2)}%</span>` : "";
      const img = showLogos && it.image ? `<img class="img" src="${it.image}" alt="">` : "";
      parts.push(`<span class="item">${img}<span class="name">${it.symbol}</span><span class="price">${price}</span>${changeText}<span class="sep">&bull;</span></span>`);
    }

    const html = parts.join("");
    track.innerHTML = html + html;

    requestAnimationFrame(() => {
      const halfWidth = track.scrollWidth / 2;
      const pxPerSec = Math.max(20, Number(cfg.speed || 60));
      const duration = halfWidth / pxPerSec;
      track.style.animation = `scrollLeft ${duration.toFixed(2)}s linear infinite`;
      track.style.animationPlayState = "running";
    });
  }
})();
