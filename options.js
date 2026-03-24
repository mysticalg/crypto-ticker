const DEFAULT_CONFIG = {
  enabled: true,
  coins: [
    "bitcoin","ethereum","tether","solana","ripple","usd-coin","binancecoin","cardano","dogecoin","tron",
    "polkadot","litecoin","matic-network","avalanche-2","chainlink"
  ],
  vsCurrency: "usd",
  showChange: true,
  showLogos: true,
  placement: "bottom",
  bgColor: "#0f172a",
  textColor: "#e2e8f0",
  accentUp: "#16a34a",
  accentDown: "#dc2626",
  fontSize: 14,
  speed: 60,
  refreshMinutes: 1,
  decimals: 2
};

const elems = {};
function $(id){ return document.getElementById(id); }

document.addEventListener("DOMContentLoaded", async () => {
  ["enabled","coins","vsCurrency","showChange","showLogos","placement","bgColor","textColor","accentUp","accentDown","fontSize","speed","refreshMinutes","decimals"].forEach(id=>elems[id]=$(""+id));

  // Quick picks
  const popular = ["bitcoin","ethereum","tether","solana","ripple","usd-coin","binancecoin","cardano","dogecoin","tron","polkadot","litecoin","matic-network","avalanche-2","chainlink","toncoin","shiba-inu","uniswap","stellar"];
  const quick = document.getElementById("quick");
  popular.forEach(id => {
    const chip = document.createElement("label");
    chip.className = "quickchip";
    chip.innerHTML = `<input type="checkbox" data-id="${id}"/> ${id}`;
    quick.appendChild(chip);
  });
  quick.addEventListener("change", () => {
    const checked = [...quick.querySelectorAll("input:checked")].map(x=>x.dataset.id);
    const existing = elems.coins.value.split(",").map(s=>s.trim()).filter(Boolean);
    const merged = Array.from(new Set([...existing, ...checked]));
    elems.coins.value = merged.join(",");
  });

  // Load
  const { config } = await chrome.storage.sync.get("config");
  const cfg = config || DEFAULT_CONFIG;
  hydrate(cfg);

  // Save
  document.getElementById("form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const cfg2 = readConfig();
    await chrome.storage.sync.set({ config: cfg2 });
    chrome.runtime.sendMessage({ type: "updateConfig", config: cfg2 });
    alert("Saved!");
  });

  // Reset
  document.getElementById("reset").addEventListener("click", async () => {
    hydrate(DEFAULT_CONFIG);
    await chrome.storage.sync.set({ config: DEFAULT_CONFIG });
    chrome.runtime.sendMessage({ type: "updateConfig", config: DEFAULT_CONFIG });
    alert("Defaults restored.");
  });
});

function hydrate(cfg){
  elems.enabled.checked = !!cfg.enabled;
  elems.coins.value = (cfg.coins||[]).join(",");
  elems.vsCurrency.value = cfg.vsCurrency || "usd";
  elems.showChange.value = String(!!cfg.showChange);
  elems.showLogos.value = String(!!cfg.showLogos);
  elems.placement.value = cfg.placement || "bottom";
  elems.bgColor.value = cfg.bgColor || "#0f172a";
  elems.textColor.value = cfg.textColor || "#e2e8f0";
  elems.accentUp.value = cfg.accentUp || "#16a34a";
  elems.accentDown.value = cfg.accentDown || "#dc2626";
  elems.fontSize.value = Number(cfg.fontSize || 14);
  elems.speed.value = Number(cfg.speed || 60);
  elems.refreshMinutes.value = Number(cfg.refreshMinutes || 1);
  elems.decimals.value = Number(cfg.decimals || 2);
}

function readConfig(){
  const coins = elems.coins.value.split(",").map(s=>s.trim()).filter(Boolean);
  return {
    enabled: elems.enabled.checked,
    coins,
    vsCurrency: elems.vsCurrency.value,
    showChange: elems.showChange.value === "true",
    showLogos: elems.showLogos.value === "true",
    placement: elems.placement.value,
    bgColor: elems.bgColor.value,
    textColor: elems.textColor.value,
    accentUp: elems.accentUp.value,
    accentDown: elems.accentDown.value,
    fontSize: Number(elems.fontSize.value || 14),
    speed: Number(elems.speed.value || 60),
    refreshMinutes: Math.max(1, Number(elems.refreshMinutes.value || 1)),
    decimals: Math.min(8, Math.max(0, Number(elems.decimals.value || 2)))
  };
}
