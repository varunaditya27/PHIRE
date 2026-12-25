"""Correcting a misread result (PUT /api/documents/{id}/results) and serving the original file (GET .../file)."""

import sys
import uuid
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

import pytest

backend_path = str(Path(__file__).resolve().parents[2] / "backend")
if backend_path not in sys.path:
    sys.path.insert(0, backend_path)

from fastapi.testclient import TestClient

from app.database.connection import get_db
from app.main import app
from ml.graph.observations import build_lift_observations, correct_lift_observation

DOC_ID = uuid.uuid4()
READ = [
    {"name": "LDL", "value": "9.4", "unit": "mg/dL", "reference_range": "< 100", "interpretation": None},
    {"name": "Blood Pressure", "value": "124/19", "unit": "mmHg"},
    {"name": "Glucose", "value": "101 mg/dL", "unit": None},
]


def _correct(observation_id, value, observations=READ):
    return correct_lift_observation(observations, "d", observation_id, value)


# --- the correction itself ---

def test_correcting_a_value_keeps_what_was_read_and_everything_else():
    ldl = _correct("d:ldl_cholesterol", "94")[0]

    assert ldl == {**READ[0], "value": "94", "corrected_from": "9.4"}
    assert READ[0]["value"] == "9.4"  # the saved extraction isn't changed in place


def test_a_second_correction_still_remembers_the_first_reading_and_undoing_removes_the_mark():
    twice = _correct("d:ldl_cholesterol", "95", _correct("d:ldl_cholesterol", "94"))
    assert twice[0]["corrected_from"] == "9.4"

    assert _correct("d:ldl_cholesterol", "9.4", twice) == READ


def test_a_flag_read_with_the_wrong_value_is_set_aside_until_undone():
    flagged = [{"name": "Glucose", "value": "191", "unit": "mg/dL", "reference_range": "70 - 99", "interpretation": "high"}]
    fixed = _correct("d:glucose", "91", flagged)

    assert fixed[0]["interpretation"] is None
    assert _correct("d:glucose", "92", fixed)[0]["interpretation_as_read"] == "high"
    assert _correct("d:glucose", "191", fixed) == flagged

    without_range = [{**flagged[0], "reference_range": None}]
    assert _correct("d:glucose", "91", without_range)[0]["interpretation"] == "high"


def test_the_corrected_value_reaches_the_facts_with_its_mark():
    facts = {f["code"]: f for f in build_lift_observations(_correct("d:ldl_cholesterol", "94"), "d", "2026-10-09")}

    assert (facts["LDL Cholesterol"]["value"], facts["LDL Cholesterol"]["raw_value"]) == (94.0, "94 mg/dL")
    assert facts["LDL Cholesterol"]["corrected_from"] == "9.4"
    assert "corrected_from" not in facts["Glucose"]


def test_correcting_a_blood_pressure_corrects_both_halves():
    facts = {f["code"]: f for f in build_lift_observations(_correct("d:blood_pressure", "124/79"), "d", "2026-10-09")}

    assert facts["Blood Pressure (Diastolic)"]["value"] == 79.0


def test_a_unit_read_as_part_of_the_value_is_not_lost():
    assert _correct("d:glucose", "110")[2]["value"] == "110 mg/dL"


def test_thousands_separators_are_understood():
    platelets = [{"name": "Platelets", "value": "24500", "unit": "/uL"}]

    assert _correct("d:platelets", "245,000", platelets)[0]["value"] == "245000"


def test_a_number_cannot_become_words_and_an_unknown_result_is_none():
    with pytest.raises(ValueError):
        _correct("d:ldl_cholesterol", "normal")
    assert _correct("d:sodium", "140") is None
    assert _correct("d:blood_pressure_(systolic)", "120") is None  # derived: correct the reading itself


# --- the rebuild ---

def _doc(**overrides):
    base = dict(id=DOC_ID, filename="r.pdf", content_type="application/pdf", status="processed",
                uploaded_at="2026-10-04T10:00:00Z", processed_at=None, error_message=None, document_date="2026-10-09",
                needs_date=False, extracted_data={"observations": READ}, storage_path="/nowhere/r.pdf", chunk_count=3)
    return SimpleNamespace(**{**base, **overrides})


def test_correcting_rebuilds_the_document_at_its_own_date():
    from app.services.document_processor import correct_result

    document, graph = _doc(needs_date=True), MagicMock()
    with patch("app.services.document_processor.get_retriever") as retriever, \
         patch("app.services.document_processor.new_graph_client", return_value=graph), \
         patch("ml.graph.deletion.delete_document_facts") as delete_facts, \
         patch("app.services.document_processor._write_derived", return_value=5) as write:
        assert correct_result(MagicMock(), document, f"{DOC_ID}:ldl_cholesterol", "94") is True

    retriever.return_value.delete_by_document_id.assert_called_once_with(str(DOC_ID))
    delete_facts.assert_called_once()
    assert write.call_args[0][2] == "2026-10-09"
    assert document.extracted_data["observations"][0]["value"] == "94"
    assert document.chunk_count == 5
    assert document.needs_date is True  # a corrected value says nothing about the date


def test_a_failed_rebuild_leaves_the_saved_extraction_as_it_was():
    from app.services.document_processor import correct_result

    document, db = _doc(), MagicMock()
    with patch("app.services.document_processor.get_retriever"), \
         patch("app.services.document_processor.new_graph_client", return_value=MagicMock()), \
         patch("ml.graph.deletion.delete_document_facts"), \
         patch("app.services.document_processor._write_derived", side_effect=RuntimeError("graph down")):
        with pytest.raises(RuntimeError):
            correct_result(db, document, f"{DOC_ID}:ldl_cholesterol", "94")

    assert document.extracted_data["observations"] == READ
    db.commit.assert_not_called()


def test_saving_the_same_value_does_no_work():
    from app.services.document_processor import correct_result

    with patch("app.services.document_processor._rebuild") as rebuild:
        assert correct_result(MagicMock(), _doc(), f"{DOC_ID}:ldl_cholesterol", "9.4") is True
    rebuild.assert_not_called()


# --- the endpoints ---

def _client(document):
    session = MagicMock()
    session.get.return_value = document
    app.dependency_overrides[get_db] = lambda: session
    return TestClient(app)


@pytest.fixture(autouse=True)
def _clear_overrides():
    yield
    app.dependency_overrides.clear()


def _put(document, observation="ldl_cholesterol", value="94"):
    body = {"observation_id": f"{DOC_ID}:{observation}", "value": value}
    return _client(document).put(f"/api/documents/{DOC_ID}/results", json=body)


def test_correction_status_codes():
    assert _put(None).status_code == 404
    assert _put(_doc(status="processing")).status_code == 409
    assert _put(_doc(extracted_data=None)).status_code == 409
    assert _put(_doc(), observation="sodium").status_code == 404
    assert _put(_doc(), value="   ").status_code == 422
    words = _put(_doc(), value="normal")
    assert words.status_code == 422 and "printed on the record" in words.json()["detail"]
    with patch("app.services.document_processor._rebuild"):
        assert _put(_doc()).status_code == 200


def test_the_original_file_is_served_as_uploaded_and_not_cached(tmp_path):
    stored = tmp_path / "x.pdf"
    stored.write_bytes(b"%PDF-1.4 original")

    response = _client(_doc(storage_path=str(stored), filename="r\u00e9sultats.pdf")).get(f"/api/documents/{DOC_ID}/file")

    assert response.status_code == 200 and response.content == b"%PDF-1.4 original"
    assert response.headers["content-type"] == "application/pdf"
    assert response.headers["content-disposition"].startswith("inline")
    assert response.headers["cache-control"] == "no-store"
    assert response.headers["x-content-type-options"] == "nosniff"


def test_a_missing_document_or_file_is_404():
    assert _client(None).get(f"/api/documents/{DOC_ID}/file").status_code == 404
    gone = _client(_doc()).get(f"/api/documents/{DOC_ID}/file")
    assert gone.status_code == 404 and "no longer" in gone.json()["detail"]
