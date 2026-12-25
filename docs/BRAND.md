# PHIRE brand

![Brand sheet](brand/brand-sheet.png)

The idea behind all of it is in [DESIGN.md §01](../DESIGN.md): a cyanotype adds nothing by hand, the blue
only makes what is there visible. PHIRE does that to a health record.

## Name

**PHIRE**, always in capitals, said "fire". In full, once, where it helps: Personal Health Intelligence and Reasoning Engine.

Line: *Your health record on one timeline. Every answer with its source.*

## Mark

A lowercase *p*. The stem is the mark every record leaves on the time axis, the bowl is a cell, and the nucleus is an
opening, so whatever the mark sits on shows through it.

| File (`frontend/public/brand/`) | Use |
|---|---|
| `phire-lockup-on-dark.svg`, `phire-lockup-on-light.svg` | First choice wherever the name isn't already on the page |
| `phire-mark.svg` | Where the name is already present, down to 16px |
| `phire-mark-mono.svg` | One-colour print; takes `currentColor` |
| `icon-192.png`, `icon-512.png`, `icon-maskable-512.png` | App icons (favicon and Apple icon are in `frontend/app/`) |

`docs/brand/` has the README banner and a 1280x640 social preview for GitHub.

- Keep clear space of one stem-to-nucleus width (a third of the mark's height) on every side.
- The lockup is never narrower than 72px. Below that, use the mark.
- Red `#b02213` on paper or white, `#ffb3a0` on a print, or one colour in ink. Don't otherwise recolour, outline, rotate or stretch it, or lay it over a plate's vessels.
- The nucleus may move: it drifts while PHIRE is working, and once around on hover. Nothing else in the mark moves.

## Colour and type

| | |
|---|---|
| Paper `#e3edf2` | The page |
| Print `#0b3a66`, pooled to `#052341`, thinned to `#1a68a4` | What PHIRE has drawn from the record. Always with its texture, never as a flat panel |
| Exposed `#9fd3ee` | Evidence in a print: the limit of a range |
| Ink `#08243d` | Text and controls |
| Mark `#b02213`, `#ffb3a0` on a print | Points at a record, or at something that needs you. Always small |

Ysabeau Office for titles, questions and figures; Atkinson Hyperlegible Next for everything else. Both are open (OFL) and
bundled in `frontend/app/fonts/`.

## Plates

Four specimens in `frontend/public/print/`: heart (Timeline and the cover), lungs (Ask), kidney (Records), retina (Evidence).
`docs/brand/make/plates.py` grows them: branches compete for space inside an organ's outline, coarse to fine, then the result is
rendered as a photogram, soft where the specimen lifted off the paper. `textures.py` makes the emulsion, paper and brushed edges.

- Show part of a plate, large, running off the page. A small whole one is an icon, and these aren't icons.
- One to a page, and keep text off the vessels.
- They set a mood. Never use one to say something about a person's organ.

## Voice

Plain, short, specific. Say what is in the record and where it says so. No health verdicts, no reassurance, no alarm, no
"AI-powered". Words the interface uses: *timeline, record, result, range, source, statement*. Words it doesn't: *insight,
ingest, claim, NLI, vector, graph fact*.
