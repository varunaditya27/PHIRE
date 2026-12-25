// Types matching the backend Pydantic models

import { readSSE } from "@/lib/sse";

export interface HealthStatus {
  status: "ok" | "degraded";
  database: boolean;
  ollama: boolean;
  vector_store: boolean;
  graph: boolean;
  detail: Record<string, string>;
}

export interface Claim {
  id: string | null;
  statement: string;
  status: "SUPPORTED" | "DERIVED" | "INFERRED" | "UNCERTAIN" | "CONFLICTING" | "UNSUPPORTED";
  confidence: number | null;
  source_url: string | null;
  source_filename: string | null;
  /** Every uploaded document the claim rests on; a trend spans the documents of both readings. */
  source_filenames: string[];
  source_span: [number, number] | null;
}

export interface ChatResponse {
  id: string;
  answer: string;
  claims: Claim[];
  citations: EvidenceCitation[];
  created_at: string;
}

export interface ChatMessageRead {
  id: string;
  role: "user" | "assistant";
  content: string;
  claims: Claim[] | null;
  created_at: string;
}

export interface DocumentUploadResponse {
  id: string;
  filename: string;
  status: string;
}

export interface DocumentRead {
  id: string;
  filename: string;
  content_type: string;
  status: "uploaded" | "processing" | "processed" | "failed";
  uploaded_at: string;
  processed_at: string | null;
  error_message: string | null;
  /** Clinical date applied to this document's facts (ISO); provisional while needs_date is true. */
  document_date: string | null;
  /** No date could be extracted: the user should supply the real one. */
  needs_date: boolean;
}

export interface ObservationRead {
  id: string;
  document_id: string | null;
  type: "lab" | "medication" | "condition" | "symptom" | "vital";
  name: string;
  // Conditions and medications carry no value / date (the backend sends null).
  value: string | null;
  value_numeric: number | null;
  unit: string | null;
  reference_range: string | null;
  interpretation: string | null;
  status: string | null;
  observed_date: string | null;
  /** What was first read, if the person has since corrected the value. */
  corrected_from?: string | null;
}

export interface TimelinePoint {
  observed_date: string;
  value_numeric: number | null;
  value: string;
  unit: string | null;
  observation_id: string;
}

export interface TimelineSeries {
  name: string;
  type: string;
  points: TimelinePoint[];
}

export interface TimelineResponse {
  series: TimelineSeries[];
  generated_at: string;
}

export interface EvidenceCitation {
  evidence_passage_id: string;
  document_id: string | null;
  text: string;
  source_url: string | null;
  source_filename: string | null;
  authority: number;
  page_number: number | null;
  score: number;
}

/** One backend stage update from an SSE progress stream. */
export interface ProgressEvent {
  stage: string;
  message: string;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

/** FastAPI sends `detail` as a string, or as a list of field errors for a 422. */
async function errorFrom(response: Response): Promise<Error> {
  const detail = await response.json().then(
    (body) => body?.detail,
    () => null,
  );
  if (typeof detail === "string") return new Error(detail);
  if (Array.isArray(detail))
    return new Error(
      detail
        .map((d) => d?.msg)
        .filter(Boolean)
        .join(". "),
    );
  return new Error(`The backend answered ${response.status} ${response.statusText}`.trim());
}

async function request(endpoint: string, options: RequestInit = {}): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        // The browser sets a FormData body's own content type, with its boundary.
        ...(!(options.body instanceof FormData) && { "Content-Type": "application/json" }),
        ...options.headers,
      },
    });
  } catch {
    throw new Error("PHIRE's backend isn't running. Start it with scripts/run.sh, then try again.");
  }
  if (!response.ok) throw await errorFrom(response);
  return response;
}

const fetchAPI = async <T>(endpoint: string, options?: RequestInit): Promise<T> =>
  (await request(endpoint, options)).json();

export const api = {
  health: {
    check: () => fetchAPI<HealthStatus>("/api/health", { method: "POST" }),
    ping: () => fetchAPI<{ status: string }>("/api/ping"),
  },
  chat: {
    send: (message: string) =>
      fetchAPI<ChatResponse>("/api/chat", {
        method: "POST",
        body: JSON.stringify({ message }),
      }),
    /** Persisted conversation, oldest first, to rebuild the chat after a reload. */
    history: () => fetchAPI<ChatMessageRead[]>("/api/chat/messages"),
    /** Same turn as send(), reporting each pipeline stage while it runs. */
    stream: async (
      message: string,
      onProgress: (e: ProgressEvent) => void,
      signal?: AbortSignal,
    ): Promise<ChatResponse> => {
      let result: ChatResponse | null = null;
      let failure: string | null = null;
      await readSSE(
        `${API_BASE_URL}/api/chat/stream`,
        { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message }), signal },
        (f) => {
          if (f.event === "progress") onProgress(f.data as ProgressEvent);
          else if (f.event === "result") result = f.data as ChatResponse;
          else if (f.event === "error") failure = (f.data as { message: string }).message;
        },
      );
      if (failure) throw new Error(failure);
      if (!result) throw new Error("Connection closed before an answer arrived.");
      return result;
    },
  },
  documents: {
    /** Stream ingestion stages; resolves when the server finishes (processed or failed). */
    watch: (id: string, onProgress: (e: ProgressEvent) => void, signal?: AbortSignal) =>
      readSSE(`${API_BASE_URL}/api/documents/${id}/events`, { signal }, (f) => {
        if (f.event === "progress") onProgress(f.data as ProgressEvent);
      }),
    upload: async (file: File) => {
      const formData = new FormData();
      formData.append("file", file);
      return fetchAPI<DocumentUploadResponse>("/api/documents/upload", { method: "POST", body: formData });
    },
    list: () => fetchAPI<DocumentRead[]>("/api/documents"),
    /** Supply a missing clinical date (YYYY-MM-DD); the backend rebuilds the document's facts at that date. */
    setDate: (id: string, documentDate: string) =>
      fetchAPI<DocumentRead>(`/api/documents/${id}/date`, {
        method: "PUT",
        body: JSON.stringify({ document_date: documentDate }),
      }),
    /** Replace a misread value; the backend rebuilds the document's facts and search passages from it. */
    correct: (id: string, observationId: string, value: string) =>
      fetchAPI<DocumentRead>(`/api/documents/${id}/results`, {
        method: "PUT",
        body: JSON.stringify({ observation_id: observationId, value }),
      }),
    /** The original, exactly as it was added. */
    file: async (id: string) => (await request(`/api/documents/${id}/file`)).blob(),
    get: (id: string) => fetchAPI<DocumentRead>(`/api/documents/${id}`),
    /** Delete a document and everything derived from it (vectors, graph facts, file). */
    remove: async (id: string) => {
      await request(`/api/documents/${id}`, { method: "DELETE" });
    },
    process: (id: string) => fetchAPI(`/api/documents/${id}/process`, { method: "POST" }),
  },
  observations: {
    list: (params?: { type?: string; start_date?: string; end_date?: string }) => {
      const query = new URLSearchParams(params as Record<string, string>).toString();
      return fetchAPI<ObservationRead[]>(`/api/observations${query ? `?${query}` : ""}`);
    },
  },
  timeline: {
    get: () => fetchAPI<TimelineResponse>("/api/timeline"),
  },
  evidence: {
    search: (query: string, top_k: number = 5) => {
      const q = new URLSearchParams({ query, top_k: top_k.toString() }).toString();
      return fetchAPI<EvidenceCitation[]>(`/api/search/evidence?${q}`);
    },
    verify: (claim: string) =>
      fetchAPI<{ claim: Claim }>("/api/evidence/verify", {
        method: "POST",
        body: JSON.stringify({ claim }),
      }),
  },
  claims: {
    extract: (text: string) =>
      fetchAPI<{ claims: Claim[] }>("/api/claims/extract", {
        method: "POST",
        body: JSON.stringify({ text }),
      }),
  },
};
