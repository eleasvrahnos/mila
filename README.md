# Mila

A personal web app (installable on your phone) for learning to read Greek. It's for someone who can read the Greek
alphabet but wants to understand more of what they read: **practice rounds** over real course vocabulary, a **daily
lesson** built from real sentences, **spaced review** and a **reading desk** for articles you find. No account or server;
an AI story in the daily lesson is optional and uses your own free Gemini key.

## Features

### Practice rounds

Choose a course or all four: **Top 5000 Words in Greek**, **Colloquial Modern Greek** and **Advanced Modern Greek** by
SilentShuffle, and **Klik sta Ellenika B2** by greekaz. The app uses the 8,097 entries in the cleaned CSVs, grouping
identical Greek terms for practice and showing their listed meanings. Course translations have not been independently
verified and may be ambiguous or incorrect.

Pick a course, a mode, a direction and how many questions a round has (10 by default); the app remembers your choices.
A round stops after that many questions and shows how it went, with the words coming back soon, until you start another.
**Mix it up** picks quick choice, typing or listening at random for each question, and **Both ways** picks Greek →
English or English → Greek at random. Quick choice offers the listed answer and three from other words, leaving out
words that share a meaning. Listening reads a real [Tatoeba](https://tatoeba.org) sentence that uses one of the
course's words aloud with your device's Greek text-to-speech voice (always Greek to English), and links to the sentence
on Tatoeba once you've answered; a Greek voice must be installed and enabled.

Every mode shows **your answer next to the course's**, and you decide whether you got it, since translations often have
more than one right answer. Before answering you can also say **I don't know this**, which shows the answer, or
**I already know this** for a word; each button says when the item would come back.

Answers schedule each word or sentence in spaced review, like Anki: words you miss or don't know come back in 5
minutes, words you get right come back in 1 day, then 3, then 7, then 2.5× longer each time, and words you already know
start at 14 days. Rounds ask due words first, then new ones; once nothing is new or due, they **practice ahead**, and
getting an item right early leaves its schedule unchanged. Getting it right or already knowing it earns 10 XP, missing
it or not knowing it 2 XP, with a daily goal of ten answers and no penalty for missing days. Custom words remain
available in Spaced review; they aren't included in course rounds.

### Daily lesson

A new lesson every day, built from your deck and real data rather than written lessons, so no two are the same.
**New lesson** makes another whenever you like. It picks five words: up to two from your deck that are due or still
being learned, and new ones from the earliest course words you haven't saved, so common words come first. Only words
with a Tatoeba sentence are picked (about half the course words have one).

1. **Words in context:** each word in a real Tatoeba sentence. Guess its meaning, then open it for the course meaning,
   the sentence's translation and a link to it on Tatoeba. Save the words for review, or mark one **I know this** to
   schedule it two weeks out; words you've already saved keep their schedule.
2. **Word forms:** questions like "η αγορά: genitive plural?", with the word's other forms as the wrong answers, and its
   full table once you get it right. Forms come from the Greek [Wiktionary](https://el.wiktionary.org): cases for
   nouns and adjectives, and present, past continuous, simple past and future for verbs (only the first person for verbs
   whose Wiktionary page lists just their principal parts). About 70% of course words have them.
3. **Reading:** more Tatoeba sentences with today's words; pick each one's translation.
4. **AI story (optional):** with a Gemini key, a short story at about A2–B1 level written around today's words, with its
   translation, one grammar point it uses, and questions on it. It's written when you ask and kept for the day. AI can
   make mistakes, especially in explanations, so the rest of the lesson never depends on it.

Each part is marked done once you've saved the words or answered all its questions right.

### Spaced review

Cards saved from a lesson, practiced in a round or created from reading show up here when they're due. Reveal the
answer and rate your recall; each button shows when the card would come back:

- **Again** starts over and returns the card after 5 minutes.
- **Hard** starts over and returns the card tomorrow.
- **Good** schedules 1 day, then 3 days, then 7 days, then 2.5× the last interval.
- **Easy** schedules at least 14 days, or 3× the last interval.

**I already know this** on a vocabulary card is the same as Easy, and applies to every card for that word. Nothing is
taken out of review for good: words you know just come back less and less often. Words are matched by their text,
ignoring capitalization and Unicode composition. These are simple, transparent intervals, not a validated or
personalized algorithm. Due counts update whenever your progress changes and when the page becomes visible again.

### Real-world reading

The ERT News link opens a real publisher's current reporting; each lesson word also links to an ERT search for that
word. Search results are controlled by the publisher and may include irrelevant results or miss inflected forms.
The app does not fetch or reproduce news articles. Save a short excerpt you have permission to use, or your own notes,
in the reading desk. Add unfamiliar words with your own meanings to review. Only one excerpt is stored at a time; saving
replaces the previous one. There is no automatic dictionary, translation, article matching, or verification of
user-added words.

## Your data

Progress, today's lesson and the reading desk are saved in the browser's IndexedDB on this device, and the app asks the
browser to keep them permanently; settings, including a Gemini key, are in `localStorage`. They do not sync and may be
deleted when browser data is cleared. Progress from the first version of the app (kept in `localStorage`) is copied over the first time you open this
one, and words an earlier version took out of review as "known" are scheduled 14 days out instead. If saved data can't
be read, the app says so and won't save over it. Visiting a linked news site is subject to that site's own policies.

## AI stories: does it cost money?

No, not for one person. Create a key at <https://aistudio.google.com/apikey> and paste it into **Settings → AI
stories**. The default model (`gemini-4-hydrogen`) is on Gemini's free tier, and a story is one request, written only
when you ask and kept for the day. **Test** lists every model your key can use, free-tier ones first. The key is stored
only in your browser and sent only to Google; since the app is a static site with no server, don't hard-code a key into
the source. Without a key, everything else works the same.

## Running locally

Requires Node.js 20.19+ (22+ recommended).

```bash
npm install
npm run dev        # http://localhost:5175 (5173 and 5174 are the chess trainer's and CaliTree's)
npm test           # unit tests (vitest)
npm run lint       # oxlint
npm run build      # production build in dist/
npm run preview    # serve the production build
```

## Deploying to GitHub Pages (free)

1. Push this folder to the `main` branch of a **public** GitHub repository.
2. In the repo: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. The workflow in `.github/workflows/deploy.yml` runs tests, builds and publishes on every push to `main`.

The build uses relative paths, so it also works on any other static host or at a domain root.

### Install it on your phone

Open the site on your phone, then:
- **iPhone (Safari):** Share → *Add to Home Screen*.
- **Android (Chrome):** menu → *Install app* / *Add to Home screen*.

It then opens full-screen like a native app and works offline.

## How it works

- Static single-page app: React + TypeScript + Vite, styled with Tailwind CSS, installable as a PWA. No backend, no
  accounts.
- The course words are read from the cleaned CSVs in `cleaned-courses/` at build time, so editing a CSV updates the app
  on the next build. The original CSVs are kept in the repository root; `cleaned-courses/audit/` lists what cleaning
  changed and what still needs review.
- The sentences and word forms in `data/` are built by `python scripts/build_reading_data.py` (Python 3.10+, no
  packages), which downloads Tatoeba's Greek and English sentences and the Greek Wiktionary as extracted by
  [Wiktextract](https://kaikki.org) into `.cache/` (about 135 MB, not committed). It finds each course word in
  sentences in any of its forms, so η αγορά is found in "στην αγορά" and "αγορές", and keeps up to 12 of the shortest
  sentences per word. Rerun it after changing the course CSVs, or to pick up new Tatoeba sentences.
- The course words, sentences and word forms load separately from the rest of the app, since they're most of its size,
  and are cached for offline use.

| Path | Purpose |
| --- | --- |
| `src/lib/courses.ts` | The four courses and reading their CSVs |
| `src/lib/sentences.ts` | Tatoeba sentences and which words each uses |
| `src/lib/forms.ts` | Wiktionary word forms and their names |
| `src/lib/practice.ts` | Practice rounds: grouping words, picking the next one, modes and directions, choices, listening and scoring |
| `src/lib/lesson.ts` | Planning a day's lesson and building its words, word-form drills and reading checks |
| `src/lib/story.ts` | The AI story's prompt and reading its reply (`gemini.ts` calls Gemini, as in the chess trainer) |
| `src/lib/review.ts` | Cards, Anki-style ratings and intervals, due cards and matching words |
| `src/lib/progress.ts` | Your saved data, reading it back, and changes to it, like marking a word known |
| `src/lib/storage.ts` | Saving to IndexedDB, settings, and moving progress over from earlier versions |
| `src/lib/speech.ts` | Reading Greek aloud with the device's voice |
| `src/components/` | UI (Practice, Lesson, AiStory, Quiz, FormsTable, Review, ReadingDesk, SettingsDialog, and shared pieces in `ui.tsx`) |
| `scripts/build_reading_data.py` | Builds `data/` from Tatoeba and Wiktionary |

## Credits

- Sentences and translations from [Tatoeba](https://tatoeba.org), licensed
  [CC BY 2.0 FR](https://creativecommons.org/licenses/by/2.0/fr/). Each sentence links to its page, with its author.
- Word forms from the Greek [Wiktionary](https://el.wiktionary.org), licensed
  [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), extracted by Wiktextract. `data/forms.json` and the
  word matching in `data/word-sentences.json` are derived from it and shared under the same license.
- Course word lists by SilentShuffle and greekaz.
