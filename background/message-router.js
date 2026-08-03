import { captureAndCropRect } from "./capture.js";
import { recognizeAndTranslate } from "./gemini-client.js";
import { getSettings, findByWordCaseInsensitive, addWord } from "../shared/storage.js";
import { MESSAGE_TYPES, FAILURE_REASONS, GEMINI_MODEL } from "../shared/constants.js";

const CONTEXT_MENU_ID = "activate-ocr-mode";

const RESTRICTED_URL_PREFIXES = [
  "chrome://",
  "chrome-extension://",
  "edge://",
  "about:",
  "https://chrome.google.com/webstore",
  "https://chromewebstore.google.com",
];

function isRestrictedUrl(url) {
  return !url || RESTRICTED_URL_PREFIXES.some((prefix) => url.startsWith(prefix));
}

async function flashRestrictedBadge(tabId) {
  await chrome.action.setBadgeText({ text: "!", tabId });
  await chrome.action.setTitle({ title: "OCR 模式無法在此頁面使用", tabId });
  setTimeout(() => {
    chrome.action.setBadgeText({ text: "", tabId });
    chrome.action.setTitle({ title: "", tabId });
  }, 2000);
}

async function activateOcrModeForTab(tab) {
  if (!tab?.id || isRestrictedUrl(tab.url)) {
    if (tab?.id) await flashRestrictedBadge(tab.id);
    return;
  }

  try {
    await chrome.scripting.insertCSS({ target: { tabId: tab.id }, files: ["content/ocr-selector.css"] });
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["content/tooltip.js", "content/ocr-selector.js"],
    });
  } catch (err) {
    console.error("Failed to activate OCR mode:", err);
    await flashRestrictedBadge(tab.id);
  }
}

export function registerListeners() {
  chrome.runtime.onInstalled.addListener(() => {
    chrome.contextMenus.create({
      id: CONTEXT_MENU_ID,
      title: "OCR 選取翻譯",
      contexts: ["page", "selection", "image"],
    });
  });

  chrome.commands.onCommand.addListener((command, tab) => {
    if (command === "activate-ocr-mode") {
      activateOcrModeForTab(tab);
    }
  });

  chrome.contextMenus.onClicked.addListener((info, tab) => {
    if (info.menuItemId === CONTEXT_MENU_ID) {
      activateOcrModeForTab(tab);
    }
  });

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === MESSAGE_TYPES.OCR_CAPTURE_REQUEST) {
      handleCaptureRequest(message, sender).then(sendResponse);
      return true;
    }
    if (message.type === MESSAGE_TYPES.OPEN_OPTIONS) {
      chrome.runtime.openOptionsPage();
      return false;
    }
    return false;
  });
}

async function handleCaptureRequest(message, sender) {
  const tab = sender.tab;
  if (!tab?.windowId) {
    return { ok: false, reason: FAILURE_REASONS.NETWORK_ERROR };
  }

  const settings = await getSettings();
  if (!settings.geminiApiKey) {
    return { ok: false, reason: FAILURE_REASONS.API_KEY_MISSING };
  }

  let base64Png;
  try {
    base64Png = await captureAndCropRect(tab.windowId, message.rect, message.viewportWidth);
  } catch (err) {
    console.error("Screen capture failed:", err);
    return { ok: false, reason: FAILURE_REASONS.API_ERROR };
  }

  let recognized;
  try {
    recognized = await recognizeAndTranslate(base64Png, settings.geminiApiKey, settings.geminiModel || GEMINI_MODEL);
  } catch (err) {
    console.error("Gemini call failed:", err);
    return { ok: false, reason: FAILURE_REASONS.API_ERROR };
  }

  if (!recognized.word || !recognized.word.trim()) {
    return { ok: false, reason: FAILURE_REASONS.NO_WORD_FOUND };
  }

  const existing = await findByWordCaseInsensitive(recognized.word);
  if (existing) {
    return { ok: true, entry: existing, isNew: false };
  }

  const entry = await addWord(recognized);
  return { ok: true, entry, isNew: true };
}
