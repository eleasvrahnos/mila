"use strict";

const lessons = [
  {
    id: "neighborhood", title: "Around the neighborhood", description: "A neighborhood change and the people it affects.",
    vocab: [
      { id: "neighborhood", greek: "η γειτονιά", english: "neighborhood", example: "Η γειτονιά έχει ένα μικρό πάρκο. — The neighborhood has a small park." },
      { id: "residents", greek: "οι κάτοικοι", english: "residents", example: "Οι κάτοικοι συζητούν για το πάρκο. — The residents are discussing the park." },
      { id: "change", greek: "η αλλαγή", english: "change", example: "Η αλλαγή αρχίζει τον Μάιο. — The change begins in May." }
    ],
    grammar: { id: "present-continuous", title: "The present can describe an ongoing action", explanation: "Greek often uses the present tense both for habitual actions and for something happening now. Context tells you which meaning fits.", example: "Οι κάτοικοι συζητούν. — The residents are discussing / discuss.", question: "In this story, what does συζητούν describe?", options: ["The residents are discussing", "The residents discussed yesterday", "The residents will discuss next year"], correct: 0, answer: "The residents are discussing (or discuss); context helps distinguish the meaning." },
    reading: { title: "Ένα πάρκο για όλους", passage: "Στη γειτονιά της Μαρίας υπάρχει ένα μικρό πάρκο. Ο δήμος θέλει να κάνει μια αλλαγή: να βάλει περισσότερα δέντρα και παγκάκια. Οι κάτοικοι συζητούν την πρόταση. Η Μαρία πιστεύει ότι το πάρκο θα γίνει πιο όμορφο.", hint: "Look for who is proposing a change and what might be added.", translation: "There is a small park in Maria's neighborhood. The municipality wants to make a change: to add more trees and benches. The residents are discussing the proposal. Maria believes the park will become more beautiful.", question: "What does the municipality want to add?", options: ["Trees and benches", "Shops and a road", "A school and a library"], correct: 0, explanation: "The text says περισσότερα δέντρα και παγκάκια: more trees and benches." }
  },
  {
    id: "transport", title: "Getting around", description: "A bus route and a change to the daily commute.",
    vocab: [
      { id: "route", greek: "η διαδρομή", english: "route; journey", example: "Η διαδρομή είναι σύντομη. — The journey is short." },
      { id: "bus", greek: "το λεωφορείο", english: "bus", example: "Το λεωφορείο φεύγει στις οκτώ. — The bus leaves at eight." },
      { id: "station", greek: "η στάση", english: "stop (for a bus, etc.)", example: "Η στάση είναι κοντά στο σπίτι. — The stop is near the house." }
    ],
    grammar: { id: "future-tha", title: "Talking about the future with θα", explanation: "The particle θα comes before a verb to refer to the future. Verb forms can change depending on whether an action is viewed as ongoing or as a whole.", example: "Το λεωφορείο θα περνά κάθε πρωί. — The bus will pass every morning.", question: "What does θα περνά κάθε πρωί mean here?", options: ["It passed this morning", "It will pass every morning", "It is not passing"], correct: 1, answer: "It will pass every morning. Θα points to the future; κάθε πρωί indicates a repeated action." },
    reading: { title: "Μια νέα διαδρομή", passage: "Από τη Δευτέρα, ένα λεωφορείο θα περνά από τη γειτονιά του Νίκου. Η νέα διαδρομή συνδέει την πλατεία με το νοσοκομείο. Η στάση είναι κοντά στο σπίτι του. Ο Νίκος ελπίζει ότι τώρα θα πηγαίνει πιο εύκολα στη δουλειά.", hint: "The story is about a new route. Look for its endpoints and why Nikos likes it.", translation: "Starting Monday, a bus will pass through Nikos's neighborhood. The new route connects the square with the hospital. The stop is near his house. Nikos hopes he will now get to work more easily.", question: "What does the new route connect?", options: ["The square and the hospital", "The airport and the port", "The school and the beach"], correct: 0, explanation: "Η πλατεία is the square and το νοσοκομείο is the hospital." }
  },
  {
    id: "weather", title: "Weather and plans", description: "When a change in the weather changes the plan.",
    vocab: [
      { id: "weather-word", greek: "ο καιρός", english: "weather", example: "Ο καιρός είναι καλός σήμερα. — The weather is good today." },
      { id: "rain", greek: "η βροχή", english: "rain", example: "Η βροχή αρχίζει το απόγευμα. — The rain starts in the afternoon." },
      { id: "plan", greek: "το σχέδιο", english: "plan", example: "Έχουμε ένα διαφορετικό σχέδιο. — We have a different plan." }
    ],
    grammar: { id: "because", title: "Giving a reason with επειδή", explanation: "Επειδή means 'because' and introduces the reason something happens.", example: "Μένουμε μέσα επειδή βρέχει. — We're staying inside because it's raining.", question: "Which word introduces the reason in the example?", options: ["μέσα", "επειδή", "μένουμε"], correct: 1, answer: "Επειδή means 'because' and introduces the reason." },
    reading: { title: "Μια αλλαγή στα σχέδια", passage: "Η Άννα και ο αδελφός της θέλουν να πάνε μια βόλτα. Όμως ο καιρός αλλάζει και αρχίζει η βροχή. Αποφασίζουν να μείνουν στο σπίτι επειδή δεν έχουν ομπρέλες. Το νέο τους σχέδιο είναι να μαγειρέψουν μαζί.", hint: "Notice επειδή: the words after it explain why they stay home.", translation: "Anna and her brother want to go for a walk. But the weather changes and the rain begins. They decide to stay home because they don't have umbrellas. Their new plan is to cook together.", question: "Why do they decide to stay home?", options: ["They have to work", "They don't have umbrellas", "They are waiting for a bus"], correct: 1, explanation: "Δεν έχουν ομπρέλες means they don't have umbrellas." }
  },
  {
    id: "food", title: "At the market", description: "Shopping for local food and talking about choices.",
    vocab: [
      { id: "market", greek: "η αγορά", english: "market", example: "Η αγορά ανοίγει το πρωί. — The market opens in the morning." },
      { id: "price", greek: "η τιμή", english: "price", example: "Η τιμή είναι χαμηλή. — The price is low." },
      { id: "choose", greek: "διαλέγω", english: "I choose", example: "Διαλέγω φρέσκα φρούτα. — I choose fresh fruit." }
    ],
    grammar: { id: "thelo-na", title: "Wanting to do something: θέλω να", explanation: "Use θέλω να before another verb when you want to do something. The following verb changes to match the person and intended action.", example: "Θέλω να αγοράσω φρούτα. — I want to buy fruit.", question: "What does θέλω να αγοράσω mean?", options: ["I bought", "I want to buy", "I don't want"], correct: 1, answer: "Θέλω να αγοράσω means 'I want to buy'." },
    reading: { title: "Στη λαϊκή αγορά", passage: "Το Σάββατο η Ελένη πηγαίνει στη λαϊκή αγορά. Θέλει να αγοράσει λαχανικά για το μεσημεριανό φαγητό. Κοιτάζει την τιμή και διαλέγει ντομάτες και πιπεριές. Στο τέλος μιλά με έναν παραγωγό για τα φρούτα της εποχής.", hint: "Look for θέλει να and what she chooses for lunch.", translation: "On Saturday Eleni goes to the open-air market. She wants to buy vegetables for lunch. She looks at the price and chooses tomatoes and peppers. At the end she talks with a grower about seasonal fruit.", question: "What vegetables does Eleni choose?", options: ["Potatoes and onions", "Tomatoes and peppers", "Carrots and beans"], correct: 1, explanation: "Ντομάτες και πιπεριές means tomatoes and peppers." }
  }
];

const KEY = "mila-reading-v1";
const $ = (id) => document.getElementById(id);
let state = { cards: {}, days: {}, reader: { title: "", text: "" }, knownWords: {} };
let canSave = true;
let reviewId = null;
try {
  const raw = localStorage.getItem(KEY);
  if (raw) {
    const saved = JSON.parse(raw);
    if (!saved || typeof saved !== "object" || !saved.cards || !saved.days || !saved.reader) throw new Error("Invalid saved data");
    if (saved.knownWords === undefined) saved.knownWords = {};
    if (!saved.knownWords || typeof saved.knownWords !== "object" || Array.isArray(saved.knownWords)) throw new Error("Invalid known words");
    state = saved;
  }
} catch (error) {
  canSave = false;
  $("storage-warning").textContent = "Saved data couldn't be read or storage is unavailable. Practice is available, but changes won't be saved.";
  $("storage-warning").hidden = false;
}

function save() {
  if (!canSave) return false;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch (error) {
    canSave = false;
    $("storage-warning").hidden = false;
    return false;
  }
}

function localDay() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
const today = localDay();
const [year, month, day] = today.split("-").map(Number);
const dayNumber = Math.floor(Date.UTC(year, month - 1, day) / 86400000);
const lesson = lessons[((dayNumber % lessons.length) + lessons.length) % lessons.length];
if (!state.days[today]) state.days[today] = {};
const dayState = state.days[today];

function setText(id, value) { $(id).textContent = value; }
function wordKey(word) {
  return `word:${word.trim().toLocaleLowerCase("el-GR").normalize("NFC")}`;
}
function isKnown(word) {
  return Object.hasOwn(state.knownWords, wordKey(word));
}
function addCard(id, type, question, answer, hint) {
  if (state.cards[id]) return false;
  state.cards[id] = { type, question, answer, hint, due: Date.now(), interval: 0, successes: 0 };
  return true;
}
function updateProgress() {
  ["vocab", "grammar", "reading"].forEach((part) => {
    const label = { vocab: "Vocabulary", grammar: "Grammar", reading: "Reading" }[part];
    setText(`${part}-progress`, `${dayState[part] ? "✓" : "○"} ${label}`);
    $(`${part}-progress`).classList.toggle("complete", Boolean(dayState[part]));
  });
}
function dueCards() {
  return Object.entries(state.cards).filter(([, card]) => !(card.type === "vocab" && isKnown(card.question)) && Number.isFinite(card.due) && card.due <= Date.now()).sort((a, b) => a[1].due - b[1].due);
}
function rateCard(card, rating) {
  if (rating === "again") {
    card.successes = 0;
    card.interval = 0;
    card.due = Date.now() + 10 * 60 * 1000;
  } else if (rating === "hard") {
    card.interval = 1;
    card.successes = 0;
    card.due = Date.now() + 86400000;
  } else {
    card.successes += 1;
    card.interval = card.successes === 1 ? 1 : card.successes === 2 ? 3 : Math.max(4, Math.round(card.interval * 2));
    card.due = Date.now() + card.interval * 86400000;
  }
}
function renderReview() {
  const due = dueCards();
  setText("due-count", due.length);
  setText("learned-count", Object.keys(state.cards).length);
  setText("review-count", `${due.length} DUE`);
  $("review-empty").hidden = due.length > 0;
  $("review-card").hidden = due.length === 0;
  reviewId = due.length ? due[0][0] : null;
  if (!reviewId) return;
  const card = state.cards[reviewId];
  setText("review-type", card.type === "grammar" ? "GRAMMAR PATTERN" : card.type === "sentence" ? "LISTENING SENTENCE" : "VOCABULARY");
  $("mark-review-known").hidden = card.type !== "vocab";
  setText("review-question", card.question);
  setText("review-hint", card.hint);
  setText("review-answer", card.answer);
  $("reveal-review").hidden = false;
  $("review-answer-area").hidden = true;
}
function renderKnownWords() {
  const words = Object.values(state.knownWords).sort((a, b) => a.localeCompare(b, "el"));
  setText("known-count", words.length);
  const list = $("known-list");
  list.replaceChildren();
  words.forEach((word) => {
    const row = document.createElement("div");
    row.className = "known-list-item";
    const label = document.createElement("span");
    label.lang = "el";
    label.textContent = word;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "secondary-button";
    button.textContent = "Restore";
    button.setAttribute("aria-label", `Unmark ${word} as known`);
    button.addEventListener("click", () => setKnown(word, false));
    row.append(label, button);
    list.append(row);
  });
  document.querySelectorAll(".known-toggle").forEach((button) => {
    const known = isKnown(button.dataset.word);
    button.textContent = known ? "Known ✓" : "Mark known";
    button.setAttribute("aria-pressed", String(known));
    button.setAttribute("aria-label", `Mark ${button.dataset.word} as known`);
  });
}
function setKnown(word, known) {
  if (known) state.knownWords[wordKey(word)] = word;
  else delete state.knownWords[wordKey(word)];
  save();
  setText("vocab-message", "");
  renderKnownWords();
  renderReview();
  document.dispatchEvent(new CustomEvent("known-words-changed"));
}
function makeQuiz(containerId, quiz, part) {
  const container = $(containerId);
  container.className = "quiz";
  const question = document.createElement("p");
  question.className = "quiz-question";
  question.textContent = quiz.question;
  const options = document.createElement("div");
  options.className = "quiz-options";
  const feedback = document.createElement("p");
  feedback.className = "feedback";
  feedback.setAttribute("role", "status");
  quiz.options.forEach((text, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = text;
    button.addEventListener("click", () => {
      if (index !== quiz.correct) {
        feedback.textContent = part === "reading" ? "Not quite. Look at the passage and try again." : "Not quite. Look at the example and try again.";
        feedback.className = "feedback error";
        return;
      }
      feedback.textContent = `That's right. ${quiz.explanation || quiz.answer}`;
      feedback.className = "feedback";
      dayState[part] = true;
      save();
      updateProgress();
    });
    options.append(button);
  });
  container.append(question, options, feedback);
}

setText("today-label", new Date().toLocaleDateString(undefined, { month: "short", day: "numeric" }).toUpperCase());
setText("lesson-title", lesson.title);
setText("lesson-description", lesson.description);
lesson.vocab.forEach((word) => {
  const row = document.createElement("div");
  row.className = "vocab-row";
  const details = document.createElement("details");
  const summary = document.createElement("summary");
  summary.lang = "el";
  summary.append(document.createTextNode(word.greek));
  const cue = document.createElement("span");
  cue.lang = "en";
  cue.textContent = "REVEAL MEANING +";
  summary.append(cue);
  const explanation = document.createElement("p");
  explanation.textContent = `${word.english} · ${word.example}`;
  const search = document.createElement("a");
  search.className = "news-search";
  search.href = `https://www.ertnews.gr/?s=${encodeURIComponent(word.greek.replace(/^(η|ο|το|οι|τα)\s+/i, ""))}`;
  search.target = "_blank";
  search.rel = "noopener noreferrer";
  search.textContent = "Search this word on ERT News ↗";
  details.append(summary, explanation, search);
  const knownButton = document.createElement("button");
  knownButton.type = "button";
  knownButton.className = "secondary-button known-toggle";
  knownButton.dataset.word = word.greek;
  knownButton.addEventListener("click", () => setKnown(word.greek, !isKnown(word.greek)));
  row.append(details, knownButton);
  $("vocab-list").append(row);
});
setText("grammar-title", lesson.grammar.title);
setText("grammar-explanation", lesson.grammar.explanation);
setText("grammar-example", lesson.grammar.example);
setText("reading-title", lesson.reading.title);
setText("passage", lesson.reading.passage);
setText("reading-hint", lesson.reading.hint);
setText("reading-translation", lesson.reading.translation);
makeQuiz("grammar-quiz", lesson.grammar, "grammar");
makeQuiz("reading-quiz", lesson.reading, "reading");
updateProgress();
renderKnownWords();
renderReview();

$("save-vocab").addEventListener("click", () => {
  let added = 0;
  lesson.vocab.forEach((word) => { if (!isKnown(word.greek) && addCard(`vocab:${word.id}`, "vocab", word.greek, word.english, word.example.split(" — ")[0])) added++; });
  dayState.vocab = true;
  const saved = save();
  setText("vocab-message", saved ? `${added} new ${added === 1 ? "word" : "words"} added. Known words are skipped; saved words keep their review schedule.` : "Words are available for this session, but could not be saved.");
  updateProgress();
  renderReview();
});
$("save-grammar").addEventListener("click", () => {
  const grammar = lesson.grammar;
  const added = addCard(`grammar:${grammar.id}`, "grammar", grammar.question, grammar.answer, "Recall the pattern you learned.");
  const saved = save();
  setText("grammar-save-message", saved ? (added ? "Pattern added to review." : "Already saved; its review schedule is unchanged.") : "Pattern is available for this session, but could not be saved.");
  renderReview();
});
$("reveal-review").addEventListener("click", () => { $("reveal-review").hidden = true; $("review-answer-area").hidden = false; });
$("mark-review-known").addEventListener("click", () => {
  if (reviewId && state.cards[reviewId] && state.cards[reviewId].type === "vocab") setKnown(state.cards[reviewId].question, true);
});
document.querySelectorAll("[data-rating]").forEach((button) => {
  button.addEventListener("click", () => {
    if (!reviewId || !state.cards[reviewId]) return;
    rateCard(state.cards[reviewId], button.dataset.rating);
    save();
    renderReview();
  });
});
$("article-title").value = state.reader.title || "";
$("article-text").value = state.reader.text || "";
$("reader-form").addEventListener("submit", (event) => {
  event.preventDefault();
  state.reader = { title: $("article-title").value.trim(), text: $("article-text").value };
  setText("reader-message", save() ? "Saved on this device." : "Couldn't save to this device.");
});
$("custom-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const greek = $("custom-greek").value.trim();
  const english = $("custom-english").value.trim();
  if (!greek || !english) { setText("custom-message", "Enter both a Greek phrase and its meaning."); return; }
  if (isKnown(greek)) {
    setText("custom-message", "This word is marked known. Restore it under Spaced review before adding it.");
    return;
  }
  const id = `custom:${greek.toLocaleLowerCase("el-GR").normalize("NFC")}`;
  if (!addCard(id, "vocab", greek, english, "Your saved word")) {
    setText("custom-message", "This word is already in your custom review deck.");
    return;
  }
  const saved = save();
  setText("custom-message", saved ? "Added to review." : "Added for this session, but couldn't be saved.");
  $("custom-form").reset();
  renderReview();
});

document.addEventListener("visibilitychange", () => { if (!document.hidden) renderReview(); });
