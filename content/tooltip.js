(function () {
  function clampToViewport(left, top, width) {
    const margin = 8;
    const maxLeft = window.innerWidth - width - margin;
    const maxTop = window.innerHeight - 160 - margin;
    return {
      left: Math.min(Math.max(margin, left), Math.max(margin, maxLeft)),
      top: Math.min(Math.max(margin, top), Math.max(margin, maxTop)),
    };
  }

  function createCardElement(anchorRect) {
    const card = document.createElement("div");
    card.className = "__ocr-card";
    const { left, top } = clampToViewport(anchorRect.left, anchorRect.top + anchorRect.height + 8, 280);
    card.style.left = `${left}px`;
    card.style.top = `${top}px`;

    const closeBtn = document.createElement("button");
    closeBtn.className = "__ocr-close";
    closeBtn.textContent = "✕";
    closeBtn.addEventListener("click", () => card.remove());
    card.appendChild(closeBtn);

    document.documentElement.appendChild(card);
    return card;
  }

  function showLoading(anchorRect) {
    const card = createCardElement(anchorRect);
    card.classList.add("__ocr-loading");
    const spinner = document.createElement("div");
    spinner.className = "__ocr-spinner";
    const label = document.createElement("span");
    label.textContent = "辨識中…";
    card.appendChild(spinner);
    card.appendChild(label);
    return card;
  }

  function renderBody(card, bodyEl) {
    card.classList.remove("__ocr-loading");
    while (card.children.length > 1) {
      card.removeChild(card.lastChild);
    }
    card.appendChild(bodyEl);
  }

  function showResult(card, entry) {
    const body = document.createElement("div");

    const word = document.createElement("p");
    word.className = "__ocr-word";
    word.textContent = entry.word;
    body.appendChild(word);

    if (entry.partOfSpeech) {
      const pos = document.createElement("span");
      pos.className = "__ocr-pos";
      pos.textContent = entry.partOfSpeech;
      body.appendChild(pos);
    }

    const translation = document.createElement("p");
    translation.className = "__ocr-translation";
    translation.textContent = entry.translation;
    body.appendChild(translation);

    if (entry.example) {
      const example = document.createElement("p");
      example.className = "__ocr-example";
      example.textContent = entry.example;
      body.appendChild(example);
    }

    if (entry.exampleTranslation) {
      const exampleTr = document.createElement("p");
      exampleTr.className = "__ocr-example-tr";
      exampleTr.textContent = entry.exampleTranslation;
      body.appendChild(exampleTr);
    }

    renderBody(card, body);
  }

  const ERROR_MESSAGES = {
    NO_WORD_FOUND: "找不到文字，請重新框選",
    API_KEY_MISSING: "尚未設定 API Key",
    API_ERROR: "翻譯失敗，請稍後再試",
    NETWORK_ERROR: "網路錯誤，請稍後再試",
    RESTRICTED_PAGE: "此頁面無法使用 OCR 模式",
    TIMEOUT: "請求逾時，請再試一次",
  };

  function showError(card, reason, onOpenSettings) {
    const body = document.createElement("div");
    const msg = document.createElement("p");
    msg.className = "__ocr-error";
    msg.textContent = ERROR_MESSAGES[reason] || "發生未知錯誤";
    body.appendChild(msg);

    if (reason === "API_KEY_MISSING" && typeof onOpenSettings === "function") {
      const link = document.createElement("span");
      link.className = "__ocr-settings-link";
      link.textContent = "前往設定";
      link.addEventListener("click", onOpenSettings);
      body.appendChild(link);
    }

    renderBody(card, body);

    if (reason === "NO_WORD_FOUND") {
      setTimeout(() => card.remove(), 3000);
    }
  }

  window.__OcrTooltip = { showLoading, showResult, showError };
})();
