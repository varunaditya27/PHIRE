# Frontend Handoff: Architecture, Implemented UI, and Integration Guide

**Audience**: Shashwati (`frontend/`, `evaluation/`) & Frontend Maintainers.  
**As of**: 2026-12-25 (`[0.10.0]` redesign; driven in real Chrome against a stand-in API, not yet against the Docker stack).  
**Status**: The UI has four pages (Timeline, Ask, Records, Evidence) with live SSE progress, a phone layout and light and dark themes. This document maps the architecture, routes, data flows, and what is still open.

---

## 1. Quick Start & Local Development

### Running the Stack
Easiest: `bash scripts/run.sh` starts everything in Docker, including this frontend (`http://localhost:3000`, or your `FRONTEND_PORT`; GPU or CPU variant chosen automatically — see `docs/BACKEND_HANDOFF.md` §8 and `docs/CPU_SETUP.md`). For frontend development, run the backend services (PostgreSQL, Ollama, Neo4j, FastAPI) and then the dev server:
```bash
# Terminal 1: Backend
bash scripts/run_backend.sh

# Terminal 2: Frontend
cd frontend
npm install
npm run dev   # Runs on http://localhost:3000 (use `npx next dev -p 3001` if 3000 is taken; add that origin to the backend's CORS_ORIGINS)
```

### Environment Configuration
- Default `NEXT_PUBLIC_API_URL` is `http://localhost:8000` (an **empty** value means same-origin, for use behind the nginx proxy profile).
- Override by placing `NEXT_PUBLIC_API_URL=...` in `frontend/.env.local`. In Docker it is a **build** argument (Next.js inlines it into the bundle), so changing it needs a rebuild.
- Backend CORS (`CORS_ORIGINS` in `backend/.env`) defaults to `["http://localhost:3000"]`; the Docker setup derives it from `FRONTEND_PORT`.

---

## 2. Pages

| Route | Component | Data and behaviour |
|---|---|---|
| `/` **Timeline** | `components/timeline/` | `GET /api/observations` + `GET /api/documents`. `lib/readings.ts` groups observations into one row per metric, medication or condition, and rows into panels. Systolic and diastolic become one row, drawn as bars. The printed `reference_range` is parsed into the exposed band (`parseRange`, only when the text holds exactly one interval; anything else is shown as printed, never guessed, and the tests in `lib/readings.test.ts` hold it to that). Results in different units stay on separate rows. `standing` puts a result in words against the range printed with it and is the only place that decides in, above or below. "Outside range" means the latest value is outside the printed range or carries the lab's flag. Hollow points sit at a provisional date (`needs_date`). `GET /api/timeline` is no longer used by the UI: it carries no range, flag or document. |
| `/chat` **Ask** | `components/ask/` | `GET /api/chat/messages`, `POST /api/chat/stream`. The backend builds an answer by joining its kept claims, so `segmentAnswer` (`lib/claims.ts`) finds each claim in the text and numbers it; if none match, the text is shown plain. `ABSTENTION_THRESHOLD` there mirrors `ml/chains/qa_chain.py`: keep them equal. Leaving the page aborts the stream; the backend still saves the turn. |
| `/documents` **Records** | `components/records/` | List, upload (several at once), `watch`, delete, `POST /{id}/process` to retry a failed record, `PUT /{id}/date`. "See the original" (`original.tsx`) opens `GET /{id}/file` beside what was read from it, where a misread value is corrected with `PUT /{id}/results`. |
| `/summary` **Summary** | `components/summary/` | A sheet for the doctor, from the same rows as the Timeline. Printed or saved as PDF by the browser; the `@media print` rules in `globals.css` leave only the sheet. The name typed on it is never stored. Reached from the Timeline and the finder. |
| `/search` **Evidence** | `components/evidence/` | `GET /api/search/evidence` (asks for 5 more at a time, up to 20) and `POST /api/evidence/verify`. |

The finder (`components/find/`, ⌘K) lists the same rows and records from every page. It hands the choice over through `lib/goto.ts`, not the URL, so test names stay out of the browser history.

The shell calls `POST /api/health` once per visit and says which service is down, if one is.

---

## 3. Design System

[`DESIGN.md`](../DESIGN.md) has the rules and the reasons; [`frontend/app/globals.css`](../frontend/app/globals.css) has the
tokens and the motion utilities. In one line each: the page is paper, whatever PHIRE draws is a cyanotype print on it
(`.print` turns the colour tokens over), exposure marks evidence, details are white slips, one small red mark points at a record
or at something that needs the person, health values are never coloured as verdicts, and everything that moves is a *travel*, a *stain* or a *press*.
Page transitions use React's `<ViewTransition>`; browsers without support simply cut.

---

## 4. API Client & Data Models (`frontend/lib/api.ts`)

The frontend communicates with the backend exclusively via typed wrappers in [`frontend/lib/api.ts`](file:///home/varun/Projects/PHIRE/frontend/lib/api.ts):
- `api.health.check()`: Calls `POST /api/health`
- `api.health.ping()`: Calls `GET /api/ping`
- `api.chat.send(message)`: Calls `POST /api/chat` (non-streaming; still available)
- `api.documents.upload(file)`: Streams `multipart/form-data` to `POST /api/documents/upload`
- `api.documents.remove(id)`: Calls `DELETE /api/documents/{id}` (documents page trash button, confirm dialog; throws the server's `detail` on 409/404)
- `api.documents.list()`: Calls `GET /api/documents` (documents page loads from the backend)
- `api.chat.history()`: Calls `GET /api/chat/messages` (chat page rehydrates on mount)
- `api.documents.correct(id, observationId, value)`: Calls `PUT /api/documents/{id}/results`; reload the observations afterwards
- `api.documents.file(id)`: The original, as a `Blob`
- `api.documents.setDate(id, 'YYYY-MM-DD')`: Calls `PUT /api/documents/{id}/date` (supplies a missing clinical date; returns the updated document)
- `api.documents.get(id)`: Calls `GET /api/documents/{id}` (final status after a stream ends)
- `api.documents.watch(id, onProgress, signal?)`: SSE stream from `GET /api/documents/{id}/events`; resolves when the server closes it
- `api.chat.stream(message, onProgress)`: SSE from `POST /api/chat/stream`; calls `onProgress` per stage and resolves with the final `ChatResponse` (rejects on an `error` event)
- `api.observations.list(params)`: Calls `GET /api/observations`
- `api.timeline.get()`: Calls `GET /api/timeline`
- `api.evidence.search(query, top_k)`: Calls `GET /api/search/evidence`
- `api.evidence.verify(claim)`: Calls `POST /api/evidence/verify`
- `api.claims.extract(text)`: Calls `POST /api/claims/extract`

SSE is read with `frontend/lib/sse.ts`'s `readSSE()` (fetch + stream reader, so it works for POST; `EventSource` is GET-only). `ProgressEvent` (`{stage, message}`) is exported from `api.ts`.

---

## 5. Active Frontend Work Items & Gaps

1. ~~**Fix `EvidenceCitation.score` in Search**~~ — **done in `[0.7.1]` (backend).** Original note:
   Backend `chunk_to_citation()` leaves `score` as `None`, causing `frontend/app/search/page.tsx` to display `0.0%`. Pass score through in backend service.
2. ~~**Remove `localStorage` Workaround for Documents**~~ — **done in `[0.7.2]`** (page uses `GET /api/documents`). Original note:
   Currently, `frontend/app/documents/page.tsx` caches document IDs in browser `localStorage`. Once backend exposes `GET /api/documents`, switch to fetching the full document list directly on component mount.
3. ~~**Add Chat History Rehydration**~~ — **done in `[0.7.2]`** (`api.chat.history()` on mount). Original note:
   Implement a chat message list fetch on mount in `frontend/app/chat/page.tsx` once backend exposes `GET /api/chat/messages`.
4. ~~**Remove Redundant Ingestion Call**~~ — **done 2026-10-04.** The documents page no longer calls `api.documents.process` after upload (it would also have reset the SSE progress history mid-run); it just watches the stream.
5. ~~**Type Alignment**~~ — **done** (`Claim.source_span` is `[number, number] | null`, `ObservationRead.value`/`observed_date` are nullable, `Claim.source_filenames`, `DocumentRead.document_date`/`needs_date`).
6. ~~**Observation Status Badges**~~ — **done**: conditions and medications show their status as the card's headline value on the dashboard.

**Still open** (details in `docs/BACKLOG.md` §1): no browser smoke test, and no "clear conversation" (the backend has no endpoint for it).
