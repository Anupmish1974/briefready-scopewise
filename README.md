# BriefReady (Team ScopeWise)

Paste a vague project request and get a traceable draft brief: Confirmed, Unclear and Missing, with quotes, a checklist and client questions.

**Live demo:** https://anupmish1974.github.io/briefready-scopewise/

## Features
- Three labels, with exact quotes and character positions
- Click an item to highlight its source (improvement 1)
- Conflict alerts for page count, dates, budget, one page vs separate page, and asked vs ruled-out features (improvement 2)
- Questions with priority, what they block and why (improvement 3)
- Negation ("do not add payments") and tentative wording ("maybe")
- Editable brief and questions, copy, .txt download, reset

## Run
Open `index.html` in a browser. No install, build step or API key.
Tests: `node test.js`

## How it works
`engine.js`: clause splitter with offsets → rule extractors → negation and tentative checks → conflict checks → missing-decision checks → evidence gate → brief and questions.
`app.js`: interface. Pasted text is only inserted as text, never as HTML. A Content Security Policy blocks network requests from the page script. Nothing is saved.

## Known limitations
- English only; Hindi and Hinglish are not understood
- Fixed vocabulary: unlisted features (for example "cart") are not detected
- Rules do not follow references across sentences ("Our site has a blog. Remove it." is read wrongly)
- Negation and responsibility detection can be wrong in complex sentences; always review
- Manual edits do not update the review list or checklist; edits are lost on page reload

## Tools and disclosure
Plain HTML, CSS and JavaScript with no third-party libraries. Playwright was used for browser testing. The code and documentation were generated with significant help from an AI assistant (Claude).
