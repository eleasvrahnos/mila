"use strict";

(() => {
  const courses = window.GREEK_COURSES;
  const showError = (message) => {
    $("game-error").textContent = message;
    $("game-error").hidden = false;
    $("game-start-button").disabled = true;
  };
  if (!Array.isArray(courses) || !courses.length || courses.some((course) =>
    !course.id || !course.title || !course.author || !Array.isArray(course.entries) ||
    course.entries.some((entry) => !Array.isArray(entry) || entry.length !== 2 || !entry.every((value) => typeof value === "string" && value.trim()))
  )) {
    showError("Course data could not be loaded. Make sure course-data.js is next to index.html.");
    return;
  }
  if (state.gameStats === undefined) state.gameStats = { xp: 0, answered: 0, correct: 0 };
  if (!state.gameStats || ["xp", "answered", "correct"].some((key) =>
    !Number.isSafeInteger(state.gameStats[key]) || state.gameStats[key] < 0
  )) {
    showError("Saved practice statistics could not be read. Your existing progress has not been changed.");
    return;
  }

  const sentences = [
    { id: "park", greek: "Στη γειτονιά της Μαρίας υπάρχει ένα μικρό πάρκο.", english: "There is a small park in Maria's neighborhood." },
    { id: "bus-stop", greek: "Η στάση είναι κοντά στο σπίτι του.", english: "The stop is near his house." },
    { id: "walk", greek: "Η Άννα και ο αδελφός της θέλουν να πάνε μια βόλτα.", english: "Anna and her brother want to go for a walk." },
    { id: "cook", greek: "Το νέο τους σχέδιο είναι να μαγειρέψουν μαζί.", english: "Their new plan is to cook together." },
    { id: "market", greek: "Η Ελένη πηγαίνει στη λαϊκή αγορά.", english: "Eleni goes to the open-air market." },
    { id: "residents", greek: "Οι κάτοικοι συζητούν την πρόταση.", english: "The residents are discussing the proposal." }
  ];
  const courseSelect = $("game-course");
  const modeSelect = $("game-mode");
  let groups = [];
  let current = null;
  let recent = [];
  let roundNumber = 0;
  let combo = 0;
  let active = false;

  courses.forEach((course) => {
    const option = document.createElement("option");
    option.value = course.id;
    option.textContent = `${course.title} · ${course.author}`;
    courseSelect.append(option);
  });

  function makeGroups() {
    const byWord = new Map();
    courses.filter((course) => courseSelect.value === "all" || course.id === courseSelect.value).forEach((course) => {
      course.entries.forEach(([greek, english]) => {
        const key = wordKey(greek);
        if (!byWord.has(key)) byWord.set(key, { key, greek, definitions: [], sources: [] });
        const group = byWord.get(key);
        if (!group.definitions.includes(english)) group.definitions.push(english);
        const source = `${course.title} (${course.author})`;
        if (!group.sources.includes(source)) group.sources.push(source);
      });
    });
    groups = [...byWord.values()];
  }

  function todayCount() {
    const day = state.days[localDay()];
    return day && Number.isSafeInteger(day.gameAnswers) && day.gameAnswers >= 0 ? day.gameAnswers : 0;
  }

  function renderStats() {
    const count = todayCount();
    $("game-daily-count").textContent = `${count} / 10`;
    $("game-progress").value = Math.min(count, 10);
    $("game-goal-message").textContent = count >= 10
      ? "Goal complete! Keep playing or take a break."
      : "10 answers is a great start. Keep going if you'd like.";
    $("game-xp").textContent = state.gameStats.xp;
    $("game-level").textContent = `LEVEL ${Math.floor(state.gameStats.xp / 100) + 1}`;
    $("game-combo").textContent = combo;
  }

  function pick(items) {
    return items[Math.floor(Math.random() * items.length)];
  }

  function chooseItem(items) {
    const available = items.filter((item) => !recent.includes(item.key));
    const candidates = available.length ? available : items;
    const selected = pick(candidates);
    recent.push(selected.key);
    if (recent.length > 8) recent.shift();
    return selected;
  }

  function savedWords() {
    const byWord = new Map();
    Object.entries(state.cards).forEach(([id, card]) => {
      if (card.type !== "vocab") return;
      const key = wordKey(card.question);
      const old = byWord.get(key);
      if (!old || card.due < old.card.due) byWord.set(key, { id, card });
    });
    return byWord;
  }

  function chooseWord() {
    const byWord = savedWords();
    const candidates = groups.filter((group) => !isKnown(group.greek)).map((group) => {
      const saved = byWord.get(group.key);
      return { ...group, cardId: saved && saved.id, card: saved && saved.card };
    });
    if (!candidates.length) return null;
    const due = candidates.filter((item) => item.card && item.card.due <= Date.now());
    const unseen = candidates.filter((item) => !item.card);
    const freshDue = due.filter((item) => !recent.includes(item.key));
    const freshNew = unseen.filter((item) => !recent.includes(item.key));
    if (freshDue.length) return { ...chooseItem(freshDue), ahead: false };
    if (freshNew.length) return { ...chooseItem(freshNew), ahead: false };
    if (due.length) return { ...chooseItem(due), ahead: false };
    if (unseen.length) return { ...chooseItem(unseen), ahead: false };
    return { ...chooseItem(candidates), ahead: true };
  }

  function chooseSentence() {
    const candidates = sentences.map((item) => ({
      ...item, key: `sentence:${item.id}`, cardId: `sentence:${item.id}`, card: state.cards[`sentence:${item.id}`]
    }));
    const due = candidates.filter((item) => item.card && item.card.due <= Date.now());
    const unseen = candidates.filter((item) => !item.card);
    const freshDue = due.filter((item) => !recent.includes(item.key));
    const freshNew = unseen.filter((item) => !recent.includes(item.key));
    if (freshDue.length) return { ...chooseItem(freshDue), ahead: false };
    if (freshNew.length) return { ...chooseItem(freshNew), ahead: false };
    if (due.length) return { ...chooseItem(due), ahead: false };
    if (unseen.length) return { ...chooseItem(unseen), ahead: false };
    return { ...chooseItem(candidates), ahead: true };
  }

  function optionsFor(item) {
    const correct = item.definitions[0];
    const excluded = new Set(item.definitions.map((definition) => definition.toLocaleLowerCase("en")));
    const options = [correct];
    const candidates = [...groups];
    while (candidates.length && options.length < 4) {
      const index = Math.floor(Math.random() * candidates.length);
      const [candidate] = candidates.splice(index, 1);
      if (candidate.key === item.key) continue;
      const definition = candidate.definitions[0];
      const key = definition.toLocaleLowerCase("en");
      if (!excluded.has(key)) {
        excluded.add(key);
        options.push(definition);
      }
    }
    for (let i = options.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [options[i], options[j]] = [options[j], options[i]];
    }
    return options;
  }

  function showStart(message) {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    active = false;
    current = null;
    $("game-card").hidden = true;
    $("game-start").hidden = false;
    $("game-start").querySelector("h3").textContent = message || "Ready when you are";
  }

  function nextQuestion() {
    if (!active) return;
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    const selectedMode = modeSelect.value;
    const mode = selectedMode === "mixed" ? ["choice", "typing", "listening"][roundNumber % 3] : selectedMode;
    roundNumber++;
    const item = mode === "listening" ? chooseSentence() : chooseWord();
    if (!item) {
      showStart("No new or due words in this course");
      $("game-start").querySelector("p").textContent = "Restore a known word or choose a different course.";
      return;
    }
    current = { item, mode, answered: false };
    $("game-start").hidden = true;
    $("game-card").hidden = false;
    $("game-options").replaceChildren();
    $("game-answer-form").hidden = mode === "choice";
    $("game-answer-input").value = "";
    $("game-answer-error").textContent = "";
    $("game-feedback").hidden = true;
    $("game-feedback").textContent = "";
    $("game-assess").hidden = true;
    $("game-next").hidden = true;
    $("game-skip").hidden = false;
    $("game-known").hidden = mode === "listening";
    $("game-audio").hidden = mode !== "listening";
    $("game-audio-status").textContent = "";
    $("game-card-status").textContent = item.ahead ? "PRACTICE AHEAD" : item.card ? "DUE REVIEW" : "NEW";
    $("game-kind").textContent = mode === "choice" ? "QUICK CHOICE" : mode === "typing" ? "TYPE THE MEANING" : "LISTEN & TRANSLATE";
    $("game-instruction").textContent = mode === "choice"
      ? "Which meaning is listed in this course?"
      : mode === "typing" ? "Translate this word or phrase into English." : "Listen to the sentence and translate it into English.";
    $("game-prompt").textContent = mode === "listening" ? "What did you hear?" : item.greek;
    $("game-prompt").lang = mode === "listening" ? "en" : "el";
    $("game-source").textContent = mode === "listening" ? "Original practice sentence" : item.sources.join(" · ");

    if (mode === "choice") {
      const options = optionsFor(item);
      if (options.length < 2) {
        showStart("Not enough choices in this course");
        $("game-start").querySelector("p").textContent = "Choose another course or use a different practice mode.";
        return;
      }
      options.forEach((option) => {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = option;
        button.addEventListener("click", () => {
          if (!current || current.answered) return;
          $("game-options").querySelectorAll("button").forEach((choice) => { choice.disabled = true; });
          button.classList.add("selected");
          showAnswer(option === item.definitions[0]);
        });
        $("game-options").append(button);
      });
    }
  }

  function showAnswer(matched) {
    if (!current || current.answered) return;
    const { item, mode } = current;
    const definitions = mode === "listening" ? [item.english] : item.definitions;
    const prefix = mode === "listening" ? `You heard: ${item.greek}\n\n` : "";
    $("game-feedback").textContent = `${prefix}Listed ${definitions.length === 1 ? "meaning" : "meanings"}: ${definitions.join(" · ")}${mode === "choice" && !matched ? "\nOther translations may also be valid. Rate your answer below." : ""}`;
    $("game-feedback").hidden = false;
    $("game-answer-form").hidden = true;
    $("game-skip").hidden = true;
    $("game-known").hidden = true;
    if (mode === "choice" && matched) finishAnswer(true);
    else $("game-assess").hidden = false;
  }

  function finishAnswer(correct) {
    if (!current || current.answered) return;
    current.answered = true;
    const { item, mode } = current;
    const existing = mode === "listening"
      ? state.cards[item.cardId] && { id: item.cardId, card: state.cards[item.cardId] }
      : savedWords().get(item.key);
    const ahead = item.ahead || Boolean(existing && existing.card.due > Date.now());
    if (!ahead) {
      const id = existing ? existing.id : item.cardId || `course:${item.key}`;
      if (!state.cards[id]) {
        addCard(id, mode === "listening" ? "sentence" : "vocab", item.greek,
          mode === "listening" ? item.english : item.definitions.join(" · "),
          mode === "listening" ? "Translate this sentence." : item.sources.join(" · "));
      }
      rateCard(state.cards[id], correct ? "good" : "again");
    }
    const points = correct ? 10 : 2;
    const day = localDay();
    if (!state.days[day]) state.days[day] = {};
    state.days[day].gameAnswers = todayCount() + 1;
    state.gameStats.xp += points;
    state.gameStats.answered++;
    if (correct) state.gameStats.correct++;
    combo = correct ? combo + 1 : 0;
    save();
    renderStats();
    renderReview();
    $("game-assess").hidden = true;
    $("game-next").hidden = false;
    $("game-feedback").textContent += `\n\n${correct ? "Nice work!" : "Keep practicing."} +${points} XP${ahead ? " · Existing review schedule unchanged." : ""}`;
  }

  function playSentence() {
    if (!current || current.mode !== "listening") return;
    if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
      $("game-audio-status").textContent = "Speech playback isn't available in this browser. Try another mode.";
      return;
    }
    const voice = window.speechSynthesis.getVoices().find((item) => /^el([-_]|$)/i.test(item.lang));
    if (!voice) {
      $("game-audio-status").textContent = "No Greek voice was found. Enable a Greek voice on your device, then try again.";
      return;
    }
    $("game-audio-status").textContent = "";
    window.speechSynthesis.cancel();
    const key = current.item.key;
    const utterance = new SpeechSynthesisUtterance(current.item.greek);
    utterance.lang = "el-GR";
    utterance.voice = voice;
    utterance.rate = 0.9;
    utterance.onerror = (event) => {
      if (event.error !== "canceled" && event.error !== "interrupted" && current && current.item.key === key) {
        $("game-audio-status").textContent = "Audio couldn't be played. Check your device's speech and sound settings.";
      }
    };
    window.speechSynthesis.speak(utterance);
  }

  $("game-start-button").addEventListener("click", () => {
    makeGroups();
    recent = [];
    active = true;
    nextQuestion();
  });
  [courseSelect, modeSelect].forEach((select) => select.addEventListener("change", () => {
    recent = [];
    roundNumber = 0;
    $("game-start").querySelector("p").textContent = "Earn XP as you go. No timer, no lost streaks.";
    showStart();
  }));
  $("game-answer-form").addEventListener("submit", (event) => {
    event.preventDefault();
    if (!$("game-answer-input").value.trim()) {
      $("game-answer-error").textContent = "Type your translation first, or skip this challenge.";
      return;
    }
    showAnswer(false);
  });
  $("game-good").addEventListener("click", () => finishAnswer(true));
  $("game-again").addEventListener("click", () => finishAnswer(false));
  $("game-audio").addEventListener("click", playSentence);
  $("game-next").addEventListener("click", nextQuestion);
  $("game-skip").addEventListener("click", nextQuestion);
  $("game-known").addEventListener("click", () => {
    if (current && current.mode !== "listening") setKnown(current.item.greek, true);
  });
  document.addEventListener("known-words-changed", () => {
    if (active && current && !current.answered && current.mode !== "listening" && isKnown(current.item.greek)) nextQuestion();
  });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) renderStats(); });

  renderStats();
})();
