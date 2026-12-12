# BriefReady (Team ScopeWise)

Paste a vague client request. BriefReady separates it into **Confirmed / Unclear / Missing / Ruled out**, quotes the client's exact words for each item, builds an editable brief with a deliverables checklist, and lists prioritised client questions. English, Hinglish and Hindi. No integrations, no login, no server, no AI model at run time.

Live demo: https://anupmish1974.github.io/briefready-scopewise/

## Run it
No install. Clone and open `index.html` in a browser, or run `python3 -m http.server` in the folder.
Tests: `node test.js` (Node 18+, no dependencies).

## Round 3 improvements
1. **Client reply merge** – paste the client's answer. Missing/Unclear items are answered or decided, new items are added, differing values (budget, date, pages, in/out of scope) become a conflict. Each change shows the earlier quote and the reply quote. Duplicate and empty replies are refused.
2. **Human correction** – change an item's status or label, add or remove items. Confirming or ruling out needs a quote that exists in the messages, so nothing is confirmed without evidence. Undo (20 steps). Edited items are tagged in the brief. Editing the brief text pauses auto-update until you press Regenerate.
3. **Hindi and Hinglish** – Devanagari, Roman Hindi and English mixed; Devanagari digits; negation, tentative and deferral phrases; Hindi question list.

Also: tighter phrase-level quotes, new "Ruled out" status, optional save in this browser (checkbox, Reset all clears it).

## Architecture
- `engine.js` – pure functions: clause splitter keeping character offsets, rule extractors (deliverables, features, constraints, dates, budget, pages, responsibilities, vague terms), negation/tentative detection, conflict detection, missing-decision checks, evidence gate (an item stays Confirmed/Ruled out only if every quote equals `source.slice(start,end)`), reply merge, correction operations, brief and question builders.
- `app.js` – UI. User text is only inserted with `textContent` (no innerHTML).
- `index.html` has a Content-Security-Policy that blocks all network requests.
- State: `{messages, items, conflicts, log}`; every operation returns a new state, which makes undo simple.

## Testing
`node test.js`: 66 tests (English, Hinglish/Hindi, evidence gate, reply merge, corrections). Browser checks with Playwright at 1280px and 360px: empty input, samples, merge, duplicate reply, refresh, undo, markup injection, invalid quote, reset, no horizontal scroll, no console errors.
The Hinglish/Hindi tests were written by the same team as the rules, so they show the rules work on those phrases, not that every real message is understood. No user testing has been done yet.

## Limitations
Fixed vocabulary (website-type projects). No cross-sentence reasoning. Sarcasm, long threads and other languages are not understood. Always check each item against the source.

## Roadmap
Editable vocabulary packs; more project types (apps, branding); export to Markdown/PDF; Marathi and other Indian languages; user testing with freelancers.

## Disclosure
Built during the CodeCrafters India 2026 window by Aashi Mishra with AI assistance (Claude). No external libraries or APIs. Round 2 code is in the earlier commits.
