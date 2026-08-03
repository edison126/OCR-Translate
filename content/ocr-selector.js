(function () {
  if (window.__ocrSelectorActive) {
    window.__ocrSelectorTeardown?.();
  }
  window.__ocrSelectorActive = true;

  let overlay = null;
  let rectEl = null;
  let startX = 0;
  let startY = 0;
  let dragging = false;

  function removeListeners() {
    overlay?.removeEventListener("mousedown", onMouseDown);
    window.removeEventListener("mousemove", onMouseMove);
    window.removeEventListener("mouseup", onMouseUp);
    window.removeEventListener("keydown", onKeyDown, true);
  }

  function teardown() {
    removeListeners();
    overlay?.remove();
    rectEl?.remove();
    overlay = null;
    rectEl = null;
    window.__ocrSelectorActive = false;
    window.__ocrSelectorTeardown = null;
  }
  window.__ocrSelectorTeardown = teardown;

  function onKeyDown(e) {
    if (e.key === "Escape") {
      teardown();
    }
  }

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function onMouseDown(e) {
    dragging = true;
    startX = e.clientX;
    startY = e.clientY;
    rectEl = document.createElement("div");
    rectEl.className = "__ocr-rect";
    document.documentElement.appendChild(rectEl);
    updateRect(e.clientX, e.clientY);
  }

  function updateRect(curX, curY) {
    const left = Math.min(startX, curX);
    const top = Math.min(startY, curY);
    const width = Math.abs(curX - startX);
    const height = Math.abs(curY - startY);
    rectEl.style.left = `${left}px`;
    rectEl.style.top = `${top}px`;
    rectEl.style.width = `${width}px`;
    rectEl.style.height = `${height}px`;
  }

  function onMouseMove(e) {
    if (!dragging) return;
    updateRect(e.clientX, e.clientY);
  }

  function onMouseUp(e) {
    if (!dragging) return;
    dragging = false;

    const left = clamp(Math.min(startX, e.clientX), 0, window.innerWidth);
    const top = clamp(Math.min(startY, e.clientY), 0, window.innerHeight);
    const width = clamp(Math.abs(e.clientX - startX), 0, window.innerWidth - left);
    const height = clamp(Math.abs(e.clientY - startY), 0, window.innerHeight - top);

    if (width < 4 || height < 4) {
      rectEl?.remove();
      rectEl = null;
      return;
    }

    const rect = { left, top, width, height };
    rectEl?.remove();
    rectEl = null;

    removeListeners();
    overlay?.remove();
    overlay = null;
    window.__ocrSelectorActive = false;
    window.__ocrSelectorTeardown = null;

    requestCapture(rect);
  }

  function requestCapture(rect) {
    const card = window.__OcrTooltip.showLoading(rect);

    let settled = false;
    const timeoutId = setTimeout(() => {
      if (settled) return;
      settled = true;
      window.__OcrTooltip.showError(card, "TIMEOUT");
    }, 15000);

    chrome.runtime.sendMessage(
      {
        type: "OCR_CAPTURE_REQUEST",
        rect,
        devicePixelRatio: window.devicePixelRatio,
        viewportWidth: window.innerWidth,
      },
      (response) => {
        if (settled) return;
        settled = true;
        clearTimeout(timeoutId);

        if (chrome.runtime.lastError || !response) {
          window.__OcrTooltip.showError(card, "NETWORK_ERROR");
          return;
        }

        if (response.ok) {
          window.__OcrTooltip.showResult(card, response.entry);
        } else {
          window.__OcrTooltip.showError(card, response.reason, () => {
            chrome.runtime.sendMessage({ type: "OPEN_OPTIONS" });
            card.remove();
          });
        }
      }
    );
  }

  overlay = document.createElement("div");
  overlay.className = "__ocr-overlay";
  document.documentElement.appendChild(overlay);
  overlay.addEventListener("mousedown", onMouseDown);
  window.addEventListener("mousemove", onMouseMove);
  window.addEventListener("mouseup", onMouseUp);
  window.addEventListener("keydown", onKeyDown, true);
})();
