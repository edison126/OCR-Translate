import { getSettings, saveSettings } from "../shared/storage.js";
import { GEMINI_MODEL as DEFAULT_MODEL } from "../shared/constants.js";

const apiKeyInput = document.getElementById("api-key");
const toggleVisibilityBtn = document.getElementById("toggle-visibility");
const maskedDisplay = document.getElementById("masked-display");
const maskedValue = document.getElementById("masked-value");
const changeKeyBtn = document.getElementById("change-key-btn");
const modelInput = document.getElementById("model-input");
const saveBtn = document.getElementById("save-btn");
const testBtn = document.getElementById("test-btn");
const listModelsBtn = document.getElementById("list-models-btn");
const modelList = document.getElementById("model-list");
const statusMsg = document.getElementById("status-msg");
const testResult = document.getElementById("test-result");
const keyRow = document.querySelector(".key-row");

let currentSettings = { geminiApiKey: null, geminiModel: null };

function maskKey(key) {
  const tail = key.slice(-4);
  return `••••••••${tail}`;
}

function showMaskedState(key) {
  maskedValue.textContent = maskKey(key);
  maskedDisplay.hidden = false;
  keyRow.hidden = true;
}

function showEditableState() {
  maskedDisplay.hidden = true;
  keyRow.hidden = false;
  apiKeyInput.value = "";
  apiKeyInput.focus();
}

async function init() {
  currentSettings = await getSettings();
  modelInput.value = currentSettings.geminiModel || DEFAULT_MODEL;
  if (currentSettings.geminiApiKey) {
    showMaskedState(currentSettings.geminiApiKey);
  } else {
    showEditableState();
  }
}

function getEffectiveApiKey() {
  return keyRow.hidden ? currentSettings.geminiApiKey : apiKeyInput.value.trim();
}

function getEffectiveModel() {
  return modelInput.value.trim() || DEFAULT_MODEL;
}

toggleVisibilityBtn.addEventListener("click", () => {
  apiKeyInput.type = apiKeyInput.type === "password" ? "text" : "password";
});

changeKeyBtn.addEventListener("click", () => {
  showEditableState();
});

saveBtn.addEventListener("click", async () => {
  const model = getEffectiveModel();
  const keyEditable = !keyRow.hidden;

  if (keyEditable) {
    const value = apiKeyInput.value.trim();
    if (!value) {
      statusMsg.style.color = "#dc2626";
      statusMsg.textContent = "請輸入 API Key";
      return;
    }
    currentSettings = { geminiApiKey: value, geminiModel: model };
    showMaskedState(value);
  } else {
    currentSettings = { ...currentSettings, geminiModel: model };
  }

  await saveSettings(currentSettings);
  statusMsg.style.color = "#16a34a";
  statusMsg.textContent = "已儲存";
  setTimeout(() => (statusMsg.textContent = ""), 2000);
});

testBtn.addEventListener("click", async () => {
  const apiKey = getEffectiveApiKey();
  const model = getEffectiveModel();

  if (!apiKey) {
    testResult.className = "test-result fail";
    testResult.textContent = "請先輸入 API Key 再測試";
    return;
  }

  testBtn.disabled = true;
  testBtn.textContent = "測試中…";
  testResult.className = "test-result";
  testResult.textContent = "";

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: "Reply with just the single word: OK" }] }],
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      const message = data?.error?.message || `HTTP ${response.status}`;
      testResult.className = "test-result fail";
      testResult.textContent = `❌ ${model}：${message}`;
      return;
    }

    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    testResult.className = "test-result ok";
    testResult.textContent = `✅ ${model} 連線成功${text ? `（回應：${text}）` : ""}`;
  } catch (err) {
    testResult.className = "test-result fail";
    testResult.textContent = `❌ 網路錯誤：${err.message}`;
  } finally {
    testBtn.disabled = false;
    testBtn.textContent = "測試連線";
  }
});

listModelsBtn.addEventListener("click", async () => {
  const apiKey = getEffectiveApiKey();

  if (!apiKey) {
    testResult.className = "test-result fail";
    testResult.textContent = "請先輸入 API Key";
    return;
  }

  listModelsBtn.disabled = true;
  listModelsBtn.textContent = "查詢中…";
  testResult.className = "test-result";
  testResult.textContent = "";
  modelList.hidden = true;
  modelList.innerHTML = "";

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;
    const response = await fetch(url);
    const data = await response.json();

    if (!response.ok) {
      const message = data?.error?.message || `HTTP ${response.status}`;
      testResult.className = "test-result fail";
      testResult.textContent = `❌ 查詢失敗：${message}`;
      return;
    }

    const usableModels = (data.models || [])
      .filter((m) => m.supportedGenerationMethods?.includes("generateContent"))
      .map((m) => m.name.replace(/^models\//, ""));

    if (usableModels.length === 0) {
      testResult.className = "test-result fail";
      testResult.textContent = "這組 Key 沒有任何可用的 generateContent 模型";
      return;
    }

    for (const name of usableModels) {
      const li = document.createElement("li");
      li.textContent = name;
      li.addEventListener("click", () => {
        modelInput.value = name;
        modelList.hidden = true;
      });
      modelList.appendChild(li);
    }
    modelList.hidden = false;

    testResult.className = "test-result ok";
    testResult.textContent = `✅ 找到 ${usableModels.length} 個可用模型，點選下方清單套用`;
  } catch (err) {
    testResult.className = "test-result fail";
    testResult.textContent = `❌ 網路錯誤：${err.message}`;
  } finally {
    listModelsBtn.disabled = false;
    listModelsBtn.textContent = "列出可用模型";
  }
});

init();
