document.getElementById("open-wordlist").addEventListener("click", () => {
  chrome.tabs.create({ url: chrome.runtime.getURL("wordlist/wordlist.html") });
});

document.getElementById("open-settings").addEventListener("click", () => {
  chrome.runtime.openOptionsPage();
});
