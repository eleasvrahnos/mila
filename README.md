# Mila

A personal web app (installable on your phone) for learning to read Greek. It's for someone who can read the Greek
alphabet but wants to understand more of what they read: **practice rounds** over real course vocabulary, a **daily
lesson**, **spaced review** and a **reading desk** for articles you find. No account, server, API key or paid service.

## Features

### Practice rounds

Choose a course or all four: **Top 5000 Words in Greek**, **Colloquial Modern Greek** and **Advanced Modern Greek** by
SilentShuffle, and **Klik sta Ellenika B2** by greekaz. The app uses the 8,097 entries in the cleaned CSVs, grouping
identical Greek terms for practice and showing their listed meanings. Course translations have not been independently
verified and may be ambiguous or incorrect.

Quick choice asks for a listed meaning; if another choice could also be right, you can rate your own answer. Typing and
listening are self-checked so alternative translations aren't automatically marked wrong. Listening uses six original
practice sentences and your device's Greek text-to-speech voice; a Greek voice must be installed and enabled. Speech
quality and availability depend on the browser and device.

Each answer earns XP, with a daily goal of ten answers and no penalty for missing days. Keep playing after the goal or
stop whenever you like. Due course words and listening sentences appear before new ones. Answers schedule them in the
spaced-review deck, using the same intervals below. If you've exhausted new and due items, **practice ahead** leaves an
existing schedule unchanged. Skipping and marking a word known don't earn XP. Known words are skipped in course rounds.
Custom words remain available in Spaced review; they aren't automatically included in course rounds.

### Daily lesson

Each day presents one of four rotating starter lessons. Each includes three vocabulary items in context, a grammar
explanation and question, and an original short reading with an optional hint, translation, and comprehension question.
Save words and grammar patterns to add them to review; completing the grammar and reading questions correctly marks
those sections complete. The four lessons repeat, so this is not yet a growing daily curriculum.

### Spaced review

Cards saved from a lesson or created from reading start due immediately. Reveal the answer and rate your recall:

- **Again** resets the interval and returns the card after 10 minutes.
- **Hard** resets the progression and returns the card after one day.
- **Good** schedules one day, then three days, then doubles the interval with subsequent good ratings.

These are simple, transparent intervals, not a validated or personalized algorithm. Due counts update whenever your
progress changes and when the page becomes visible again.

Mark a vocabulary word as **known** in the daily lesson, during practice or during review to exclude it from review.
Known words are skipped when saving a lesson's vocabulary. Use **Known words** under Spaced review to restore any word,
including custom words. Restoring a saved card resumes its previous schedule (and it may be due immediately); a word that
was never saved still needs to be added to review. Matching uses the word or phrase text, ignoring capitalization and
Unicode composition.

### Real-world reading

The ERT News link opens a real publisher's current reporting; each daily vocabulary item also links to an ERT search for
that word. Search results are controlled by the publisher and may include irrelevant results or miss inflected forms.
The app does not fetch or reproduce news articles. Save a short excerpt you have permission to use, or your own notes,
in the reading desk. Add unfamiliar words with your own meanings to review. Only one excerpt is stored at a time; saving
replaces the previous one. There is no automatic dictionary, translation, article matching, or verification of
user-added words.

## Your data

Progress and the reading desk are saved in the browser's IndexedDB on this device, and the app asks the browser to keep
them permanently. They do not sync and may be deleted when browser data is cleared. Progress from the first version of
the app (kept in `localStorage`) is copied over the first time you open this one. If saved data can't be read, the app
says so and won't save over it. Visiting a linked news site is subject to that site's own policies.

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
  on the next build. They load separately from the rest of the app, since they're most of its size. The original CSVs
  are kept in the repository root; `cleaned-courses/audit/` lists what cleaning changed and what still needs review.

| Path | Purpose |
| --- | --- |
| `src/lib/courses.ts` | The four courses and reading their CSVs |
| `src/lib/practice.ts` | Practice rounds: grouping words, picking the next one, choices, listening sentences and scoring |
| `src/lib/review.ts` | Cards, review intervals, due cards and matching words |
| `src/lib/lessons.ts` | The daily lessons and which one is today's |
| `src/lib/progress.ts` | Your saved data, reading it back, and changes to it |
| `src/lib/storage.ts` | Saving to IndexedDB and moving progress over from the first version |
| `src/lib/speech.ts` | Reading Greek aloud with the device's voice |
| `src/components/` | UI (Practice, Lesson, Quiz, Review, ReadingDesk, and shared pieces in `ui.tsx`) |

The original passages and explanations are starter learning material, not native-speaker-verified curriculum. Future
work could add more graded lessons, contextual word lookup, article import with appropriate rights, and optional
cross-device sync.
