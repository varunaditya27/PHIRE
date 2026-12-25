"""
Builds and writes typed Observation records to Neo4j — primarily from
Lift VLM structured visual extraction (build_lift_observations) and
legacy/table extraction helpers, normalized to the same shape before writing.

Schema (FHIR-inspired field names — code/value/effective/interpretation
mirror FHIR's Observation resource; see docs/GRAPH_SCHEMA_ROADMAP.md for
why full FHIR modeling isn't adopted, just the field vocabulary):

    (:Patient {id})-[:HAS_OBSERVATION]->(:Observation)-[:FROM_DOCUMENT]->(:Document)

Patient is a single well-known node ("self") — PHIRE runs one instance
per person (see CLAUDE.md's local-only, single-user framing), so there's
no multi-patient schema to design around yet. Observation ids are stable
(document_id + code), so re-ingesting a document updates its Observations
via MERGE rather than duplicating them.
"""

from html.parser import HTMLParser
import re

from ml.graph.client import GraphClient
from ml.graph.composite_readings import expand
from ml.graph.document_dates import find_document_date
from ml.graph.metric_resolver import resolve_metric

_TABLE_RE = re.compile(r"<table>.*?</table>", re.DOTALL)


class _TableRowParser(HTMLParser):
    """Collects <tr> rows (each a list of cell strings) from one table block."""

    def __init__(self) -> None:
        super().__init__()
        self.row_cells: list[list[str]] = []
        self._current_row: list[str] | None = None
        self._current_cell: list[str] | None = None

    def handle_starttag(self, tag: str, attrs: list) -> None:
        if tag == "tr":
            self._current_row = []
        elif tag in ("td", "th"):
            self._current_cell = []

    def handle_endtag(self, tag: str) -> None:
        if tag in ("td", "th") and self._current_cell is not None and self._current_row is not None:
            self._current_row.append("".join(self._current_cell).strip())
            self._current_cell = None
        elif tag == "tr" and self._current_row is not None:
            self.row_cells.append(self._current_row)
            self._current_row = None

    def handle_data(self, data: str) -> None:
        if self._current_cell is not None:
            self._current_cell.append(data)


def find_table_blocks(text: str) -> list[str]:
    """Return every <table>...</table> substring in text, in document order."""
    return _TABLE_RE.findall(text)


def parse_table_rows(table_html: str) -> list[dict[str, str]]:
    """Parse one HTML table into a list of header-label -> cell-value dicts."""
    parser = _TableRowParser()
    parser.feed(table_html)
    if not parser.row_cells:
        return []
    headers, *data_rows = parser.row_cells
    return [dict(zip(headers, row)) for row in data_rows]


DEFAULT_PATIENT_ID = "self"

# Leading "-" is optional but real: some panels (e.g. base excess on a
# blood gas panel) report legitimately negative values -- found via
# review, "-3.2 mEq/L" silently failed to parse as numeric under a
# digit/dot-only pattern, dropping that observation out of every
# value-based feature (trend deltas, latest-value dedup) even though its
# raw_value was still stored.
_VALUE_RE = re.compile(r"^(-?[\d.]+)\s*(.*)$")

# A compound reading ("148/92 mmHg" -- systolic/diastolic blood pressure)
# isn't representable by this schema's single value+unit pair. Without
# this guard, _VALUE_RE still matched the leading number and silently
# truncated to (148.0, "/92 mmHg") -- a wrong, half-discarded value with
# a corrupted unit string, not a graceful "unparseable." Found via review:
# metric_resolver.py already aliases "Blood Pressure"/"bp" as an
# anticipated real metric, so prose extraction on a real progress note
# ("...148/92 mmHg") reaches this. Excluded explicitly (returns
# unparseable, like "N/A") rather than guessing which number to keep --
# representing blood pressure properly needs a two-value schema decision,
# which is a scope call for GRAPH_SCHEMA_ROADMAP.md, not something to
# silently half-implement here.
_COMPOUND_VALUE_RE = re.compile(r"^-?\d+(\.\d+)?\s*/\s*-?\d+(\.\d+)?")


def _split_value(raw_value: str) -> tuple[float | None, str | None]:
    """Split "138 mEq/L" into (138.0, "mEq/L") for numeric querying; (None, None) if unparseable.

    (None, None) for a compound "systolic/diastolic" reading too, not a
    truncated single number -- see _COMPOUND_VALUE_RE.
    """
    stripped = raw_value.strip()
    if _COMPOUND_VALUE_RE.match(stripped):
        return None, None
    match = _VALUE_RE.match(stripped)
    if not match:
        return None, None
    try:
        return float(match.group(1)), (match.group(2).strip() or None)
    except ValueError:
        return None, None


def _stable_id(document_id: str, code: str) -> str:
    return f"{document_id}:{code.lower().replace(' ', '_')}"


def build_table_observations(
    document_text: str, document_id: str, effective_date: str | None = None,
) -> list[dict]:
    """Parse every Test/Result-shaped table in document_text into observation dicts.

    Only tables with "Test" and "Result" columns are recognized (labs,
    vitals — the shapes actually produced in experiments/eval_data so
    far). A differently-shaped table (e.g. the immunization record's
    Vaccine/Date/Lot#/Site) doesn't match and is silently skipped, not
    mis-typed as a lab result — a real scope limit, not a bug, until a
    second table shape is added deliberately.

    Pass effective_date to skip re-scanning document_text for a date —
    callers that already extracted it once (e.g. ingest_patient_document's
    main(), which calls this alongside build_prose_observations/
    build_medications/build_conditions on the identical text) shouldn't
    each redo the same regex scan.
    """
    effective = effective_date if effective_date is not None else find_document_date(document_text)
    observations = []
    for table_html in find_table_blocks(document_text):
        for row in parse_table_rows(table_html):
            code, raw_value = row.get("Test"), row.get("Result")
            if not code or not raw_value:
                continue
            code = resolve_metric(code)
            value, unit = _split_value(raw_value)
            observations.append({
                "id": _stable_id(document_id, code),
                "code": code,
                "raw_value": raw_value,
                "value": value,
                "unit": unit,
                "reference_range": row.get("Reference Range"),
                "interpretation": row.get("Flag"),
                "effective": effective,
            })
    return observations


def build_prose_observations(
    observations: list[dict], document_text: str, document_id: str, effective_date: str | None = None,
) -> list[dict]:
    """Attach a stable id + effective date to raw observation dicts from free-text extraction."""
    effective = effective_date if effective_date is not None else find_document_date(document_text)
    result = []
    for obs in observations:
        code, raw_value = obs.get("name"), obs.get("value")
        if not code or not raw_value:
            continue
        code = resolve_metric(code)
        value, unit = _split_value(raw_value)
        result.append({
            "id": _stable_id(document_id, code),
            "code": code,
            "raw_value": raw_value,
            "value": value,
            "unit": unit,
            "reference_range": None,
            "interpretation": None,
            "effective": effective,
        })
    return result


def build_lift_observations(
    observations: list[dict],
    document_id: str,
    effective_date: str | None = None,
    *args,
    **kwargs,
) -> list[dict]:
    """Attach stable id and normalized fields to Lift-extracted observations.

    Preserves unit, reference_range, and interpretation produced by Lift.
    Supports both (observations, document_id, effective_date) and
    (observations, document_text, document_id, effective_date) signatures.
    """
    if args:
        document_id, effective_date = effective_date, args[0]

    result = []
    for obs in observations:
        code = obs.get("name")
        val_str = str(obs.get("value", "")).strip()
        if not code or not val_str:
            continue
        code = resolve_metric(code)
        value, parsed_unit = _split_value(val_str)
        unit = obs.get("unit")
        if unit is not None:
            unit = str(unit).strip() or None
        else:
            unit = parsed_unit

        raw_value = val_str
        if unit and unit not in val_str:
            raw_value = f"{val_str} {unit}"

        result.append({
            "id": _stable_id(document_id, code),
            "code": code,
            "raw_value": raw_value,
            "value": value,
            "unit": unit,
            "reference_range": obs.get("reference_range") or None,
            "interpretation": obs.get("interpretation") or None,
            "effective": effective_date,
        })
        if obs.get("corrected_from"):
            result[-1]["corrected_from"] = obs["corrected_from"]
        expansion = expand(code, val_str, unit)
        if expansion:
            if expansion.primary:
                result[-1]["value"], result[-1]["unit"] = expansion.primary
            result.extend(
                _derived_observation(name, number, derived_unit, document_id, effective_date)
                for name, number, derived_unit in expansion.extras
            )
    return result


# "245,000": how a person types what the report prints; _split_value would stop at the comma.
_THOUSANDS_RE = re.compile(r"^-?\d{1,3}(,\d{3})+(\.\d+)?$")


def correct_lift_observation(
    observations: list[dict], document_id: str, observation_id: str, new_value: str,
) -> list[dict] | None:
    """A copy of a saved extraction with one misread value replaced; None if observation_id isn't in it.

    What was first read is kept in `corrected_from`, so a correction is always visible as one, and setting
    the value back to it removes the mark. Unit and range stay as read. The flag ("high") was read together
    with the wrong value, so where there is a printed range to judge by it is set aside, and comes back if
    the correction is undone. With no range it is all there is to go on, and stays. The parts derived from a
    composite reading ("Blood Pressure (Systolic)") aren't in the extraction: correct the reading itself.

    Raises ValueError if a value that held a number is replaced by one that doesn't.
    """
    matches = [
        i for i, obs in enumerate(observations)
        if obs.get("name") and _stable_id(document_id, resolve_metric(obs["name"])) == observation_id
    ]
    if not matches:
        return None
    index = matches[-1]  # a name listed twice becomes one fact, and the last one written is the one shown
    current = observations[index]
    old = str(current.get("value", "")).strip()

    new = new_value.strip()
    if _THOUSANDS_RE.match(new):
        new = new.replace(",", "")
    if re.search(r"\d", old) and not re.search(r"\d", new):
        raise ValueError("Enter the number as it is printed on the record.")
    # Some extractions leave the unit inside the value ("94 mg/dL"); replacing the value must not lose it.
    if not current.get("unit"):
        _, inline_unit = _split_value(old)
        if inline_unit and inline_unit not in new:
            new = f"{new} {inline_unit}"

    as_read = current.get("corrected_from") or old
    corrected = {**current, "value": new}
    corrected.pop("corrected_from", None)
    if "interpretation_as_read" in corrected:
        corrected["interpretation"] = corrected.pop("interpretation_as_read")
    if new != as_read:
        corrected["corrected_from"] = as_read
        if corrected.get("interpretation") and corrected.get("reference_range"):
            corrected["interpretation_as_read"] = corrected["interpretation"]
            corrected["interpretation"] = None
    return [*observations[:index], corrected, *observations[index + 1:]]


def _derived_observation(code: str, value: float, unit: str, document_id: str, effective_date: str | None) -> dict:
    """A numeric observation derived from one part of a composite reading (see composite_readings.py)."""
    return {
        "id": _stable_id(document_id, code),
        "code": code,
        "raw_value": f"{value:g} {unit}",
        "value": value,
        "unit": unit,
        "reference_range": None,
        "interpretation": None,
        "effective": effective_date,
    }


def write_observations(
    client: GraphClient, document_id: str, filename: str, observations: list[dict],
    patient_id: str = DEFAULT_PATIENT_ID,
) -> None:
    """Write parsed observations to Neo4j, linked to a Patient and a Document node."""
    if not observations:
        return
    client.run(
        """
        MERGE (p:Patient {id: $patient_id})
        MERGE (d:Document {id: $document_id})
        SET d.filename = $filename
        WITH p, d
        UNWIND $observations AS obs
        MERGE (o:Observation {id: obs.id})
        SET o.code = obs.code, o.raw_value = obs.raw_value, o.value = obs.value,
            o.unit = obs.unit, o.reference_range = obs.reference_range,
            o.interpretation = obs.interpretation, o.effective = obs.effective,
            o.corrected_from = obs.corrected_from
        MERGE (p)-[:HAS_OBSERVATION]->(o)
        MERGE (o)-[:FROM_DOCUMENT]->(d)
        """,
        patient_id=patient_id, document_id=document_id, filename=filename, observations=observations,
    )
