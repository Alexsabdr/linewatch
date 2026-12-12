import numpy as np
import pytest

from app.config import Settings
from app.detector import AnomalyDetector


@pytest.fixture
def detector() -> AnomalyDetector:
    return AnomalyDetector(Settings())


def healthy_signal(n: int = 240, nominal: float = 850.0, seed: int = 7) -> list[float]:
    rng = np.random.default_rng(seed)
    t = np.arange(n)
    return (nominal + 5 * np.sin(t / 30) + rng.normal(0, 3, n)).tolist()


def test_detects_spike(detector):
    values = healthy_signal()
    values[200] = 930.0
    result = detector.detect(values)
    assert 200 in result.anomalies
    assert result.scores[200] == max(result.scores)


def test_healthy_signal_has_no_alarms(detector):
    result = detector.detect(healthy_signal())
    assert result.anomalies == []
    assert len(result.scores) == 240


def test_short_window_is_not_analysed(detector):
    result = detector.detect([1.0, 2.0, 3.0])
    assert result.anomalies == []
    assert result.scores == [0.0, 0.0, 0.0]


def test_constant_signal_is_not_anomalous(detector):
    assert detector.detect([5.0] * 100).anomalies == []


def test_scores_are_normalized(detector):
    values = healthy_signal()
    values[100] = 700.0
    scores = detector.detect(values).scores
    assert min(scores) == 0.0
    assert max(scores) == 1.0
