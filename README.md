> **Development has moved.** [Open the maintained project](https://github.com/duyuuu2159/duyu-offline/tree/main/apps/recallpier). This repository preserves the original versions and history.

# RecallPier

[简体中文](README.zh-CN.md) · [Scheduling & file format](docs/model.md) · [Example decks](examples/) · [MIT](LICENSE)

**Turn a page of notes into a daily flashcard session.** RecallPier runs directly from a folder or a single HTML file. Write questions, try them from memory, then decide when to see them again. Send a friend the cards without sending your mistakes.

![RecallPier study desk showing an original illustrated coastal deck, ten cards due today and a seven-day workload chart](docs/desktop-en.png)

**Language links.** Open `recallpier.html?lang=zh-CN` or append `?lang=en` to the editor URL to choose the initial UI language. Without a recognised value the usual default applies. The language switch stays available.

## Start with ten cards

Open **index.html** in a modern desktop browser. No install, server, account, external fonts or connection. The first deck, *Coastal Field Notes*, is an original set of 32 short explanations about the coast. Ten questions are due immediately. The other 22 unlock for grading across seven days. **Library → Browse** opens every card right away without changing the schedule.

1. Answer privately. Tap the card or press **Space** to reveal the explanation. Tap again to return to the question.
2. Pick **Again**, **Hard**, **Good** or **Easy** (**1–4**). Each button shows the actual interval. On a new card these are 1, 2, 3 and 6 days respectively. **Z** reverses the most recent rating.
3. Select a bar to inspect the cards due on that date. **Forecast** separates new cards from repeat reviews; today includes missed days. It only counts known next dates.
4. Select the **deck title** to create, rename, switch or delete decks. Switch the interface with **中文 / EN**; choose **New sample** in either language to add that edition without translating or replacing your cards.

[Answer view](docs/answer-en.png) · [Phone view](docs/phone-zh.png) · [Forecast](docs/forecast-zh.png)

## Bring your notes

**Import** accepts pasted text or a UTF-8 file. Choose a new deck or append to the current one. The preview reports exact duplicates skipped and the first invalid line. Questions and answers are plain text, not rendered HTML.

```md
# Field notes
## Light
Q: Why can water look shallower than it is?
A: Light bends as it leaves the water.
The eye traces those rays back in straight lines.

## Sound
Q: What is an echo?
A: A reflected sound heard after the original.
```

- **Markdown subset:** optional `# title` and `## group`, then one or more `Q:` / `A:` pairs. `问：` / `答：` and simple bullet prefixes also work. Unmarked lines continue the previous field. A bare `##` clears grouping. Try [seven sketch prompts](examples/field-sketch.md) or [their Chinese edition](examples/观察练习.md).
- **TSV:** question, answer and optional group, one row per card, literal tabs between fields. An optional `question<TAB>answer<TAB>group` header is recognized. Not CSV: no quoted tabs or multiline fields. Try [studio vocabulary](examples/studio-words.tsv).
- **Library:** search the complete deck by question, answer or group; combine with stars and a group filter. Select a row to edit. You can choose the first due day before a card has been graded. Edits keep IDs and existing review progress. **Browse** respects search results. Use **← / →** to move, **Esc** to leave and **?** for shortcuts.

## Choose what leaves your browser

| Export | Contains | Use it for |
| --- | --- | --- |
| **Save backup** | JSON of the entire active deck with stable IDs, stars, next dates, review counts and misses | Personal recovery. Use **Import** to restore. Replacing an existing deck ID requires explicit confirmation. [Example](examples/field-sketch.json) |
| **Share a study pack** | A standalone HTML reader with title, text, groups and new IDs. All cards initially due. No original schedules, stars or progress. | A friend opens the file offline, grades independently and can export their own JSON for the studio. |
| **Print & cut** | HTML with six fronts per A4 sheet, then backs mirrored left-to-right | Open the download and print **portrait, actual size, duplex, flip on long edge**, headers/footers off. Test one sheet, compare matching Q/A numbers, then cut the dashed lines. |

All exports include all groups, regardless of filters. Review the **content itself** before sharing. No encryption, cloud sync, analytics or network requests. Backups are per deck, not per library.

**Do not rely on browser storage as your only copy.** If available, local storage holds decks in the current browser profile. Behavior for local files varies; moving an HTML file or clearing website data can make that copy inaccessible. When saving fails, pre-existing data looks damaged or another window has changed it, the studio warns you and keeps working in memory. Export each affected deck before closing or reloading. Avoid editing the same library simultaneously.

## Schedule and limits

- Calendar days in the computer’s current local time zone. The next interval starts on the rating date. Again means tomorrow, not a same-session repeat. The other grades scale the previous interval, rounded up and capped at 365 days. This is a transparent heuristic, **not** a retention estimate or a guarantee. See [the model](docs/model.md).
- Up to 2,000 cards per deck, 1,000 UTF-16 units per question, 3,000 per answer, 48 per group and 80 per deck title. File import limit: 32 MiB. Local storage may fill sooner. Print fields have tighter limits (500 units, 15 lines and a layout check).
- Undo holds 50 rating changes in memory. Reload, deck changes, deletion or reimport clear that stack. Deleting cards is not undoable. A backup holds the current state rather than a per-attempt log.
- Text only. No arbitrary Markdown rendering, attachments or server-side collaboration. Print alignment also depends on the printer and its driver.

## Build, verify, extend

Use Node.js 20+ with full ICU data. No runtime dependencies; the unit suite and builder need no package installation.

```sh
npm test
node tools/inline.cjs recallpier.html
npm pack
```

The builder refuses to overwrite files. It includes the license, art, CSS and scripts. The package exports the same CommonJS engine used in the app:

```js
const E = require("./src/engine.js");
const d = E.validate(require("./examples/field-sketch.json"));
const today = "2026-12-19";
const {queue} = E.summary(d.cards, today);
const change = E.rate(d, queue[0].id, "good", today);
console.log(E.future(change.deck.cards, today));
const original = E.undo(change.deck, change.undo);
```

The optional `node tests/browser.cjs` requires `playwright-core` resolvable by Node and a Chromium browser. Set `BROWSER_EXE` to its executable, `STUDIO_PATH` to the studio under test (default `index.html`), and optionally `QA_OUT` to a **dedicated disposable** directory for screenshots, downloads, PDF and report. The suite uses offline browser contexts, fixed test dates, touch input, 16 widths from 320–1440 px, round-trip backups, exported HTML, PDF page counts, 2,000-card decks and storage failure cases.

Contributions: keep the engine independent of the UI, cover boundary cases, update both languages and check a narrow viewport. All illustrations, samples and UI assets are original code or text under [MIT](LICENSE).
