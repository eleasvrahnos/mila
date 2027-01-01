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

Pick a course, a mode, a direction and how many questions a round has (10 by default); the app remembers your choices.
A round stops after that many questions and shows how it went, with the words coming back soon, until you start another.
**Mix it up** picks quick choice, typing or listening at random for each question, and **Both ways** picks Greek →
English or English → Greek at random. Quick choice offers the listed answer and three from other words, leaving out
words that share a meaning. Listening uses six original practice sentences and your device's Greek text-to-speech voice
(always Greek to English); a Greek voice must be installed and enabled.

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

Each day presents one of four rotating starter lessons. Each includes three vocabulary items in context, a grammar
explanation and question, and an original short reading with an optional hint, translation, and comprehension question.
Save words and grammar patterns to add them to review; words you've already saved keep their schedule. **I know this**
on a word schedules it two weeks out instead. Completing the grammar and reading questions correctly marks those
sections complete. The four lessons repeat, so this is not yet a growing daily curriculum.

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

The ERT News link opens a real publisher's current reporting; each daily vocabulary item also links to an ERT search for
that word. Search results are controlled by the publisher and may include irrelevant results or miss inflected forms.
The app does not fetch or reproduce news articles. Save a short excerpt you have permission to use, or your own notes,
in the reading desk. Add unfamiliar words with your own meanings to review. Only one excerpt is stored at a time; saving
replaces the previous one. There is no automatic dictionary, translation, article matching, or verification of
user-added words.

## Your data

Progress and the reading desk are saved in the browser's IndexedDB on this device, and the app asks the browser to keep
them permanently; practice settings are in `localStorage`. They do not sync and may be deleted when browser data is
cleared. Progress from the first version of the app (kept in `localStorage`) is copied over the first time you open this
one, and words an earlier version took out of review as "known" are scheduled 14 days out instead. If saved data can't
be read, the app says so and won't save over it. Visiting a linked news site is subject to that site's own policies.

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
| `src/lib/practice.ts` | Practice rounds: grouping words, picking the next one, modes and directions, choices, listening sentences and scoring |
| `src/lib/review.ts` | Cards, Anki-style ratings and intervals, due cards and matching words |
| `src/lib/lessons.ts` | The daily lessons and which one is today's |
| `src/lib/progress.ts` | Your saved data, reading it back, and changes to it, like marking a word known |
| `src/lib/storage.ts` | Saving to IndexedDB, practice settings, and moving progress over from earlier versions |
| `src/lib/speech.ts` | Reading Greek aloud with the device's voice |
| `src/components/` | UI (Practice, Lesson, Quiz, Review, ReadingDesk, and shared pieces in `ui.tsx`) |

The original passages and explanations are starter learning material, not native-speaker-verified curriculum. Future
work could add more graded lessons, contextual word lookup, article import with appropriate rights, and optional
cross-device sync.
