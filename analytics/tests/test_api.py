from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health():
    assert client.get("/health").json() == {"status": "ok"}


def test_detect_accepts_backend_payload():
    values = [100.0 + (i % 5) * 0.5 for i in range(120)]
    values[110] = 160.0
    response = client.post(
        "/api/v1/detect", json={"unitId": "press-1", "metric": "PRESSURE", "values": values}
    )
    assert response.status_code == 200
    body = response.json()
    assert 110 in body["anomalies"]
    assert len(body["scores"]) == 120


def test_rejects_non_finite_values():
    response = client.post("/api/v1/detect", json={"unitId": "a", "metric": "SPEED", "values": [1, "NaN"]})
    assert response.status_code == 422


def test_rejects_too_many_values():
    response = client.post("/api/v1/detect", json={"unitId": "a", "metric": "SPEED", "values": [1.0] * 5001})
    assert response.status_code == 422
