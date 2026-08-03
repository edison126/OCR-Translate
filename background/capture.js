function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export async function captureAndCropRect(windowId, rect, viewportWidth) {
  const dataUrl = await chrome.tabs.captureVisibleTab(windowId, { format: "png" });
  const response = await fetch(dataUrl);
  const blob = await response.blob();
  const imageBitmap = await createImageBitmap(blob);

  const scale = imageBitmap.width / viewportWidth;
  const sx = Math.max(0, rect.left * scale);
  const sy = Math.max(0, rect.top * scale);
  const sw = Math.min(imageBitmap.width - sx, rect.width * scale);
  const sh = Math.min(imageBitmap.height - sy, rect.height * scale);

  const canvas = new OffscreenCanvas(sw, sh);
  const ctx = canvas.getContext("2d");
  ctx.drawImage(imageBitmap, sx, sy, sw, sh, 0, 0, sw, sh);

  const croppedBlob = await canvas.convertToBlob({ type: "image/png" });
  const arrayBuffer = await croppedBlob.arrayBuffer();
  return arrayBufferToBase64(arrayBuffer);
}
