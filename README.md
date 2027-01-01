# Greek Trainer

Open `index.html` in a browser. This local-first prototype needs no account, server, API key, or paid service. It is designed for someone who can read the Greek alphabet but wants to understand more of what they read.

## Practice rounds

Choose a course or all four: **Top 5000 Words in Greek**, **Colloquial Modern Greek**, and **Advanced Modern Greek** by SilentShuffle, and **Klik sta Ellenika B2** by greekaz. The app uses the 8,097 entries in the cleaned local CSVs, grouping identical Greek terms for practice and showing their listed meanings. Course translations have not been independently verified and may be ambiguous or incorrect.

Quick choice asks for a listed meaning; if another choice could also be right, you can rate your own answer. Typing and listening are self-checked so alternative translations aren't automatically marked wrong. Listening uses six original practice sentences and your device's Greek text-to-speech voice; a Greek voice must be installed and enabled. Speech quality and availability depend on the browser and device.

Each answer earns XP, with a daily goal of ten answers and no penalty for missing days. Keep playing after the goal or stop whenever you like. Due course words and listening sentences appear before new ones. Answers schedule them in the existing spaced-review deck, using the same intervals below. If you've exhausted new and due items, **practice ahead** leaves an existing schedule unchanged. Skipping and marking a word known don't earn XP. Known words are skipped in course rounds.

`course-data.js` is a local snapshot of the four cleaned CSVs, included so opening `index.html` directly works without a server. Changing or adding a CSV does not automatically update the snapshot. Custom words remain available in Spaced review; they aren't automatically included in course rounds.

## Daily lesson

Each day presents one of four rotating starter lessons. Each includes three vocabulary items in context, a grammar explanation and question, and an original short reading with an optional hint, translation, and comprehension question. Save words and grammar patterns to add them to review; completing the grammar and reading questions correctly marks those sections complete. The four lessons repeat, so this is not yet a growing daily curriculum.

## Spaced review

Cards saved from a lesson or created from reading start due immediately. Reveal the answer and rate your recall:

- **Again** resets the interval and returns the card after 10 minutes.
- **Hard** resets the progression and returns the card after one day.
- **Good** schedules one day, then three days, then doubles the interval with subsequent good ratings.

These are simple, transparent intervals, not a validated or personalized algorithm. Due counts update on review and when the page becomes visible again; refresh the page if it has remained open past a due time.

Mark a vocabulary word as **known** in the daily lesson or during review to exclude it from review. Known words are skipped when saving a lesson's vocabulary. Use **Known words** under Spaced review to restore any word, including custom words. Restoring a saved card resumes its previous schedule (and it may be due immediately); a word that was never saved still needs to be added to review. Matching uses the word or phrase text, ignoring capitalization and Unicode composition.

## Real-world reading

The ERT News link opens a real publisher's current reporting; each daily vocabulary item also links to an ERT search for that word. Search results are controlled by the publisher and may include irrelevant results or miss inflected forms. The app does not fetch or reproduce news articles. Save a short excerpt you have permission to use, or your own notes, in the reading desk. Add unfamiliar words with your own meanings to review. Only one excerpt is stored at a time; saving replaces the previous one. There is no automatic dictionary, translation, article matching, or verification of user-added words.

## Privacy and limitations

Progress and the reading desk are stored in the browser on the current device; they do not sync and may be deleted when browser data is cleared. Different browsers have different rules for local storage on `file:` URLs; if progress does not persist, serve the folder locally using a simple static web server and use the same local address each time. Visiting a linked news site is subject to that site's own policies.

The original passages and explanations are starter learning material, not native-speaker-verified curriculum. Future work could add more graded lessons, contextual word lookup, article import with appropriate rights, and optional cross-device sync.
