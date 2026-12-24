# PHIRE brand

![Brand sheet](brand/brand-sheet.png)

The idea behind all of it is in [DESIGN.md §01](../DESIGN.md): a stain adds nothing to a tissue, it only makes what is
there visible. PHIRE does that to a health record.

## Name

**PHIRE**, always in capitals, said "fire". In full, once, where it helps: Personal Health Intelligence and Reasoning Engine.

Line: *Your health record on one timeline. Every answer with its source.*

## Mark

A lowercase *p*. The stem is the mark every record leaves on the time axis, the bowl is a stained cell, and the nucleus is
what the stain makes visible.

| File (`frontend/public/brand/`) | Use |
|---|---|
| `phire-lockup-on-dark.svg`, `phire-lockup-on-light.svg` | First choice wherever the name isn't already on the page |
| `phire-mark.svg` | Where the name is already present, down to 16px |
| `phire-mark-mono.svg` | One-colour print; takes `currentColor` |
| `icon-192.png`, `icon-512.png`, `icon-maskable-512.png` | App icons (favicon and Apple icon are in `frontend/app/`) |

`docs/brand/` has the README banner and a 1280x640 social preview for GitHub.

- Keep clear space of one stem-to-nucleus width (a third of the mark's height) on every side.
- The lockup is never narrower than 72px. Below that, use the mark.
- Don't recolour, outline, rotate or stretch it, or put it on a photo or a gradient.
- The nucleus may move: it drifts while PHIRE is working, and once around on hover. Nothing else in the mark moves.

## Colour and type

| | |
|---|---|
| Haematoxylin `#2b1839` | The person and the interface |
| Eosin `#ff9ab8`, `#a81f50` for text, `#f9dbe4` as a wash | Evidence, and nothing else |
| Nucleus `#7a5ba6` | Medications and conditions |
| Slide glass `#f4f1f6` | The page |

Ysabeau Office for titles, questions and figures; Atkinson Hyperlegible Next for everything else. Both are open (OFL) and
bundled in `frontend/app/fonts/`.

## Voice

Plain, short, specific. Say what is in the record and where it says so. No health verdicts, no reassurance, no alarm, no
"AI-powered". Words the interface uses: *timeline, record, result, range, source, statement*. Words it doesn't: *insight,
ingest, claim, NLI, vector, graph fact*.
