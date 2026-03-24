async function refresh() {
  const { config } = await chrome.storage.sync.get("config");
  const btn = document.getElementById("toggle");
  btn.textContent = config?.enabled ? "Disable" : "Enable";
}
document.getElementById("toggle").addEventListener("click", async () => {
  const { config } = await chrome.storage.sync.get("config");
  const enabled = !(config?.enabled);
  await chrome.runtime.sendMessage({ type: "toggleEnabled", enabled });
  await refresh();
});
document.getElementById("openOptions").addEventListener("click", () => chrome.runtime.openOptionsPage());
refresh();
