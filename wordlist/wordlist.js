import { getAllWords, deleteWord, togglePin } from "../shared/storage.js";

const grid = document.getElementById("grid");
const emptyState = document.getElementById("empty-state");

function sortWords(words) {
  return [...words].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.createdAt - a.createdAt;
  });
}

function createCard(entry) {
  const card = document.createElement("article");
  card.className = "card" + (entry.pinned ? " pinned" : "");

  if (entry.pinned) {
    const badge = document.createElement("span");
    badge.className = "pin-badge";
    badge.textContent = "📌";
    card.appendChild(badge);
  }

  const word = document.createElement("h2");
  word.className = "word";
  word.textContent = entry.word;
  card.appendChild(word);

  if (entry.partOfSpeech) {
    const pos = document.createElement("span");
    pos.className = "pos";
    pos.textContent = entry.partOfSpeech;
    card.appendChild(pos);
  }

  const translation = document.createElement("p");
  translation.className = "translation";
  translation.textContent = entry.translation;
  card.appendChild(translation);

  if (entry.example) {
    const example = document.createElement("p");
    example.className = "example";
    example.textContent = entry.example;
    card.appendChild(example);
  }

  if (entry.exampleTranslation) {
    const exampleTr = document.createElement("p");
    exampleTr.className = "example-tr";
    exampleTr.textContent = entry.exampleTranslation;
    card.appendChild(exampleTr);
  }

  const actions = document.createElement("div");
  actions.className = "actions";

  const pinBtn = document.createElement("button");
  pinBtn.className = "pin-btn" + (entry.pinned ? " active" : "");
  pinBtn.textContent = entry.pinned ? "取消置頂" : "置頂";
  pinBtn.addEventListener("click", async () => {
    await togglePin(entry.id);
    render();
  });
  actions.appendChild(pinBtn);

  const deleteBtn = document.createElement("button");
  deleteBtn.className = "delete-btn";
  deleteBtn.textContent = "刪除";
  deleteBtn.addEventListener("click", async () => {
    if (confirm(`確定要刪除「${entry.word}」嗎？`)) {
      await deleteWord(entry.id);
      render();
    }
  });
  actions.appendChild(deleteBtn);

  card.appendChild(actions);
  return card;
}

async function render() {
  const words = sortWords(await getAllWords());
  grid.innerHTML = "";

  if (words.length === 0) {
    emptyState.hidden = false;
    return;
  }
  emptyState.hidden = true;

  for (const entry of words) {
    grid.appendChild(createCard(entry));
  }
}

render();
