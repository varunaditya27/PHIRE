# PHIRE `frontend/`

**Owned by Shashwati (Frontend & Evaluation).** The Next.js 16 (App Router, React 19, TypeScript, Tailwind) UI for
PHIRE: a timeline of the whole record, questions answered with numbered sources, record upload, and evidence search.
It talks only to PHIRE's own backend (`NEXT_PUBLIC_API_URL`, default `http://localhost:8000`) — nothing leaves the
machine. See the [root README](../README.md) for the whole system and
[docs/FRONTEND_HANDOFF.md](../docs/FRONTEND_HANDOFF.md) for the architecture, page inventory and open items.

## Pages

| Route | Name | What it does |
|---|---|---|
| `/` | Timeline | Every result, medication and condition on one time axis. The crosshair shows all values on a date and the record they came from; a row opens to its readings with their sources |
| `/chat` | Ask | Each sentence of an answer is numbered to its source and confidence; rejected statements are listed with the reason. Live stages over SSE, history survives a reload. `?q=` prefills a question |
| `/documents` | Records | Add (button, or drop anywhere on the page), follow the reading live, see what was extracted, set a missing date, retry, delete. `#<id or filename>` opens that record, which is where citations link |
| `/search` | Evidence | Search records and references with matched words marked, or check one statement |

`app/` only routes; pages live in `components/<page>/`, shared pieces in `components/shell.tsx`, `ui.tsx` and
`steps.tsx`, and everything without markup in `lib/`. The visual rules are in [DESIGN.md](../DESIGN.md); tokens and
the motion system are in `app/globals.css`.

## Run it

Everything together, in Docker (GPU or CPU variant chosen automatically): `bash scripts/run.sh` from the repo root.

For frontend development (backend already running on :8000):

```bash
cd frontend
npm install
npm run dev          # http://localhost:3000   (npx next dev -p 3001 if 3000 is taken — add that origin to the backend's CORS_ORIGINS)
npm run build && npm start     # production build
npx tsc --noEmit     # type check
npm run lint         # ESLint
npm test             # unit tests for lib/ (range parsing, citations)
```

## Configuration

`NEXT_PUBLIC_API_URL` — the backend's base URL. Next.js inlines it into the bundle at **build** time (so in Docker it
is a build argument and changing it needs a rebuild); an empty value means same-origin, for use behind the nginx
proxy profile. Put it in `frontend/.env.local` for local development.

## Notes for contributors

- This is Next.js 16: APIs and conventions differ from older versions — see `AGENTS.md` and
  `node_modules/next/dist/docs/` before writing code.
- Server-Sent Events: `lib/sse.ts` reads a `fetch` stream, so it also works for POST (chat). Stage lists and frame
  formats are in [docs/API_REFERENCE.md](../docs/API_REFERENCE.md).
- There are no automated frontend tests yet; the UI was verified by driving every page in real Chrome
  (see `docs/BACKLOG.md` §1). Adding a committed smoke test is the suggested next step.
- Safety: the UI shows a not-a-medical-device disclaimer (foot of every page, and under the question box). Keep it.
