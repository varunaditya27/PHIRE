![PHIRE. Your health record on one timeline. Every answer with its source.](docs/brand/banner.png)

# PHIRE: Personal Health Intelligence and Reasoning Engine

**Privacy-preserving, evidence-attributed healthcare AI powered by local LLMs**

PHIRE helps users understand their personal health data through an AI assistant that:
- Keeps all sensitive data local (no cloud, no data leakage)
- Traces every medical claim to exact evidence (lab values, document passages, calculations)
- Reasons over years of health history (detects trends, patterns, contradictions)
- Detects when it's uncertain and abstains (prevents false health information)

**Status**: Core ML pipeline (RAG, claim verification, Longitudinal Health Graph), FastAPI backend, and Next.js frontend are implemented and wired together. See [docs/FEATURES_ALIGNED.md](docs/FEATURES_ALIGNED.md) for feature alignment, [docs/CODEBASE_AUDIT.md](docs/CODEBASE_AUDIT.md) for the codebase audit, and [docs/BACKLOG.md](docs/BACKLOG.md) for known gaps.

---

## 🎯 What PHIRE Does

### Core Features (MVP)
- **Local LLM Chat**: Ask health questions without sending data to the cloud
- **Evidence Attribution**: Every answer traces atomic claims to verified records
- **Longitudinal Analysis**: Understands your health trends over time via graph modeling, follows links between medications, conditions and lab trends, and flags records that disagree
- **Hallucination Detection**: Refuses to guess when evidence is insufficient
- **Document Processing**: Ingests lab reports, health records, and PDFs automatically

### Extended Features (Post-MVP)
- Fitness & nutrition recommendations with ML models
- Wearable data integration (Fitbit, Oura, Apple Watch)
- Doctor-preparation summaries for clinical appointments
- FHIR-compliant health representations

---

## 🏗️ Architecture

```
Frontend (Next.js 16 + React 19)
    ↓
FastAPI Backend (Python 3.12)
    ↓ ↙ ↘
Ollama               RAG System                      Neo4j Graph
(medgemma:4b)        (lift VLM on GPU /               (Longitudinal Health Graph:
                      Ollama vision on CPU +          Observations, Timeline,
                      MedCPT embeddings +             Medications, Conditions;
                      BM25 + Chroma +                 question-focused graph
                      BART-large-MNLI)                retrieval + conflicts)
    ↓
PostgreSQL (Upload Metadata, Chat History, Claims, Audit Logs)
```

RAG is hybrid, not vector-only: lexical (BM25) and semantic (Chroma) search
handle passage retrieval, while a third leg queries a local graph (Neo4j) of structured
patient observations: it links the question to metrics, medications and conditions,
follows one hop between them (a statin to the lipid panel), returns full histories with
overall change, and surfaces conflicting records. Trend deltas are precomputed for
arithmetic verification.

**Key design principle**: All data stays local. No cloud APIs, no external LLM calls.

---

## 🚀 Quick Start

### Requirements
- Python 3.12, Node.js 20+, Docker & Docker Compose
- **GPU variant** (default when an NVIDIA GPU is found): an NVIDIA GPU with 8GB of VRAM, 16GB RAM
- **CPU variant** (any laptop without a GPU): 16GB RAM recommended; slower and reads documents with an Ollama
  vision model instead of lift — see **[docs/CPU_SETUP.md](docs/CPU_SETUP.md)** for setup, measured timings and limits
- [Ollama](https://ollama.com) running on the host with `medgemma:4b` pulled (`ollama pull medgemma:4b`)
- ~20GB disk space (GPU variant: lift alone is 18GB; CPU variant: ~10GB)

### Installation

```bash
# Clone repository
git clone https://github.com/varunaditya27/PHIRE.git
cd PHIRE

# Setup environment & dependencies
cp .env.example .env
bash scripts/setup.sh

# Start all services (PostgreSQL, Neo4j, Backend, Frontend). Builds the GPU variant if an NVIDIA runtime
# is present, otherwise the CPU variant (force with PHIRE_VARIANT=gpu|cpu); uses the Ollama already
# running on your host (or starts a bundled one if there is none); waits until the backend is healthy.
# Always uses the root .env.
bash scripts/run.sh

# One-time: seed the public reference corpus (MedlinePlus/PubMed/USDA; needs network)
docker compose --env-file .env -f docker/docker-compose.yml --profile ingest run --rm ingest

# Verify system health
curl -X POST http://localhost:8000/api/health
```

### First Use

1. **Timeline**: open `http://localhost:3000`: every result, medication and condition on one time axis.
2. **Upload Records**: Go to `http://localhost:3000/documents` and upload a PDF or scanned lab report. If no date can be found in a document, the page asks you for it (it never silently assumes today).
3. **Ask Questions**: Open `http://localhost:3000/chat` and ask "What was my most recent LDL level?".
4. **Inspect Evidence**: every sentence of an answer is numbered to its source and confidence; "statements left out" shows what the verifier rejected and why.

Both long waits show live progress over Server-Sent Events: uploads display each ingestion stage (loading the vision model, reading the document, indexing, saving to your timeline), and chat displays each pipeline stage (reading records, searching evidence, drafting, verifying claim *i* of *n*).

> Ports come from your `.env` (`FRONTEND_PORT`, `BACKEND_PORT`, …); if another app already uses 3000 or 7687, change them there — see [docs/BACKEND_HANDOFF.md §9.3](docs/BACKEND_HANDOFF.md).

---

### Start from scratch (clear demo/test data)

Before a real user ingests their own records, wipe everything left over from development:

```bash
PYTHONPATH=. ml/.venv/bin/python scripts/reset_data.py --dry-run   # show targets + counts, change nothing
PYTHONPATH=. ml/.venv/bin/python scripts/reset_data.py             # asks you to type RESET
```

It clears, using the targets in `backend/.env`: PostgreSQL (`documents`, `chat_messages`, `claims`, `audit_log`), the whole Neo4j health graph, **patient-document chunks** in Chroma, and uploaded files + the audit log file. Flags: `--keep-audit` (keep audit rows/file), `--include-reference` (also wipe the public reference corpus), `--yes` (skip the prompt). Restart the backend afterwards.

**Why the reference corpus is kept by default:** it is not user data. It is the public medical knowledge (MedlinePlus, PubMed abstracts, USDA nutrition) PHIRE retrieves from to ground general statements — without it a claim like "statins lower LDL" has nothing to be verified against and comes back unsupported, so answers could only restate the user's own records. It was ingested once with `ml/rag/ingest/run_ingest.py` (needs network); wiping it means re-running that.

## 📊 Features & Status

**Core**
- [x] Local LLM inference (Ollama, medgemma:4b)
- [x] Hybrid retrieval (BM25 + Chroma semantic search, MedCPT-reranked)
- [x] Evidence attribution (claim-level, with exact source citations)
- [x] Claim verification / hallucination detection (BART-large-MNLI, abstains below confidence threshold)
- [x] Longitudinal reasoning (Neo4j-backed patient fact graph: current state + trend deltas)
- [x] Graph retrieval: question-focused entity linking, one-hop expansion (medication/condition → metric), full-history summaries, conflicting-record detection (`ml/graph/graph_retrieval.py`)
- [x] Missing document dates are asked for in the UI (extraction saved; facts and search chunks rebuilt at the user's date)
- [x] CPU-only variant: Ollama vision extraction, CPU PyTorch image (~2.7GB), auto-selected by `scripts/run.sh` (see docs/CPU_SETUP.md)
- [x] SSE live progress for document ingestion and chat (`GET /api/documents/{id}/events`, `POST /api/chat/stream`)
- [x] LIFT/CHAT GPU modes so lift and the chat models share an 8GB GPU by swapping (`backend/app/services/gpu_modes.py`)
- [x] Document ingestion: single-pass visual extraction via `datalab-to/lift` 9.7B VLM (4-bit NF4, ~6.5GiB peak on an 8GB GPU), or an Ollama vision model on CPU-only machines (`PHIRE_EXTRACTOR=auto|lift|ollama`)
- [x] Backend API integration (FastAPI with 9 routers, HIPAA audit logging, LIFT/CHAT GPU modes)
- [x] Frontend UI (Next.js 16 App Router: Timeline, Ask, Records, Evidence)

**Extended (post-core)**
- [ ] Fitness recommendations (HAR model)
- [ ] Nutrition recommendations (meal planner)
- [ ] Wearable integration
- [ ] FHIR-compliant representation

See [docs/FEATURES_ALIGNED.md](docs/FEATURES_ALIGNED.md) for the complete feature checklist.

---

## 🛠️ Tech Stack

- **Frontend**: Next.js 16, React 19, TypeScript, Tailwind CSS, Lucide icons (charts are hand-built SVG)
- **Backend**: FastAPI, Python 3.12, SQLAlchemy, Alembic, PostgreSQL
- **LLM & VLM**: Ollama (`medgemma:4b` for chat, and for document extraction on CPU-only machines), `datalab-to/lift` (9.7B parameter schema-guided VLM for single-pass visual document extraction on GPU machines)
- **Embeddings / Reranking**: `ncbi/MedCPT` (dual encoder + cross-encoder)
- **Claim verification**: `facebook/bart-large-mnli` (NLI entailment/contradiction scoring)
- **Vector DB**: Chroma (in-process)
- **Graph DB**: Neo4j (Community Edition 5), queried directly via Cypher
- **Deployment**: Docker, Docker Compose (host networking for local privacy compliance)

---

## 📖 Documentation

- **[docs/CODEBASE_AUDIT.md](docs/CODEBASE_AUDIT.md)** - Comprehensive master audit of features, inconsistencies, bugs, and design decisions
- **[docs/BACKLOG.md](docs/BACKLOG.md)** - Known gaps, tech debt, and open design questions across all subsystems
- **[docs/API_REFERENCE.md](docs/API_REFERENCE.md)** - Full request/response reference for every backend endpoint
- **[docs/BRAND.md](docs/BRAND.md)** - Logo files, colour, type and voice
- **[docs/FRONTEND_HANDOFF.md](docs/FRONTEND_HANDOFF.md)** - Frontend UI architecture, page inventory, and active tasks
- **[docs/BACKEND_HANDOFF.md](docs/BACKEND_HANDOFF.md)** - Backend integration history, verification tests, architecture, Docker and GPU details
- **[docs/CPU_SETUP.md](docs/CPU_SETUP.md)** - Running on a laptop without an NVIDIA GPU (setup, measured timings, limits)
- **[docs/GRAPH_SCHEMA_ROADMAP.md](docs/GRAPH_SCHEMA_ROADMAP.md)** - What the Longitudinal Health Graph does today and what is deliberately deferred
- **[docs/FEATURES_ALIGNED.md](docs/FEATURES_ALIGNED.md)** - Complete feature roadmap aligned to NLP-06 specifications
- **[CONTRIBUTING.md](CONTRIBUTING.md)** - Roles, work division, detailed task breakdown
- **[GET_STARTED.md](GET_STARTED.md)** - First-day setup & onboarding checklist
- **[ml/README.md](ml/README.md)** - `ml/` subsystem architecture, benchmarks, and model selection
- **[backend/README.md](backend/README.md)** - `backend/` subsystem configuration and quick start
- **[REPO_STRUCTURE.md](REPO_STRUCTURE.md)** - Repository layout & folder ownership

---

## 🔬 Research & Publication

**Research Questions**:
1. Can claim-level evidence attribution reduce hallucinations in local healthcare LLMs?
2. Does structured temporal representation improve trend reasoning accuracy?
3. Can explicit verification reduce unsupported medical claims by 40%+?
4. What privacy-utility trade-offs emerge at 7B vs 70B model scale?

**Publication Timeline**:
- Paper 1 (Month 4): Evidence attribution + longitudinal reasoning
- Paper 2 (Month 8): Hallucination detection + privacy-utility trade-offs
- Target venues: ACL, EMNLP, NeurIPS, Medical AI conferences

---

## 🤝 Contributing

PHIRE is built by a 3-person team with parallel workstreams:
- **Varun**: ML & Intelligence (RAG, claims, evidence attribution, recommendations)
- **Anika**: Backend Infrastructure (FastAPI, Ollama, PostgreSQL, Chroma, Docker)
- **Shashwati**: Frontend & Evaluation (Next.js UI, metrics, benchmarks, research)

---

## ⚠️ Disclaimer

**PHIRE is NOT a medical device and NOT a substitute for professional medical advice.**

PHIRE is designed for **wellness and decision-support** purposes only:
- ✅ Help you understand your health data
- ✅ Prepare questions for your doctor
- ✅ Track trends in your health metrics
- ❌ NOT for diagnosis or treatment decisions
- ❌ NOT a replacement for talking to healthcare professionals
- ❌ NOT for medical emergencies (contact your doctor or your local emergency number)

---

## 📚 Citation

```bibtex
@software{phire2026,
  title={PHIRE: Privacy-Preserving Local Healthcare AI with Evidence Attribution},
  author={Aditya, Varun and Bhat, Anika U and Rao, M. Shashwati},
  year={2026},
  url={https://github.com/varunaditya27/PHIRE}
}
```
