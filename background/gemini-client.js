const PROMPT_TEXT =
  "Identify the single English word shown in this cropped image (ignore surrounding noise or other partial text if any). " +
  "Return its Traditional Chinese (繁體中文) translation, its part of speech, one natural English example sentence using the word, " +
  "and that sentence's Traditional Chinese translation. If no legible English word is present, set word to an empty string.";

const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    word: { type: "STRING" },
    translation: { type: "STRING" },
    partOfSpeech: { type: "STRING" },
    example: { type: "STRING" },
    exampleTranslation: { type: "STRING" },
  },
  required: ["word", "translation", "partOfSpeech", "example", "exampleTranslation"],
};

export async function recognizeAndTranslate(base64Png, apiKey, model) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const body = {
    contents: [
      {
        parts: [
          { text: PROMPT_TEXT },
          { inline_data: { mime_type: "image/png", data: base64Png } },
        ],
      },
    ],
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: RESPONSE_SCHEMA,
    },
  };

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "");
    throw new Error(`Gemini API error ${response.status}: ${errorText}`);
  }

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error("Gemini API returned no content");
  }

  return JSON.parse(text);
}
