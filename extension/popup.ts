document.getElementById("show")?.addEventListener("click", () => {
  chrome.storage.local.get("gbcUi").then((bag) => {
    const ui = { ...(bag.gbcUi ?? {}), hidden: false };
    chrome.storage.local.set({ gbcUi: ui }).then(() => window.close());
  });
});
