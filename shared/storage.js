import { STORAGE_KEYS } from "./constants.js";

export async function getAllWords() {
  const result = await chrome.storage.local.get(STORAGE_KEYS.WORDS);
  return result[STORAGE_KEYS.WORDS] ?? [];
}

async function setAllWords(words) {
  await chrome.storage.local.set({ [STORAGE_KEYS.WORDS]: words });
}

export async function findByWordCaseInsensitive(word) {
  const wordLower = word.trim().toLowerCase();
  const words = await getAllWords();
  return words.find((entry) => entry.wordLower === wordLower);
}

export async function addWord(fields) {
  const words = await getAllWords();
  const entry = {
    id: crypto.randomUUID(),
    word: fields.word,
    wordLower: fields.word.trim().toLowerCase(),
    translation: fields.translation,
    partOfSpeech: fields.partOfSpeech,
    example: fields.example,
    exampleTranslation: fields.exampleTranslation,
    pinned: false,
    createdAt: Date.now(),
  };
  words.push(entry);
  await setAllWords(words);
  return entry;
}

export async function deleteWord(id) {
  const words = await getAllWords();
  await setAllWords(words.filter((entry) => entry.id !== id));
}

export async function togglePin(id) {
  const words = await getAllWords();
  const entry = words.find((item) => item.id === id);
  if (entry) {
    entry.pinned = !entry.pinned;
    await setAllWords(words);
  }
  return entry;
}

export async function getSettings() {
  const result = await chrome.storage.local.get(STORAGE_KEYS.SETTINGS);
  return result[STORAGE_KEYS.SETTINGS] ?? { geminiApiKey: null, geminiModel: null };
}

export async function saveSettings(settings) {
  await chrome.storage.local.set({ [STORAGE_KEYS.SETTINGS]: settings });
}
