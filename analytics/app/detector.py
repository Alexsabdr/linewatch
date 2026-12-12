import numpy as np
from sklearn.ensemble import IsolationForest

from app.config import Settings
from app.features import build_features, robust_z_scores
from app.schemas import DetectionResult


class AnomalyDetector:
    """Isolation Forest over the recent window of one channel.

    Isolation Forest always labels some share of points as outliers, even in a perfectly healthy
    signal. A point is reported only if the forest isolates it AND it is far from the median by the
    robust z-score, which removes the noise-level false alarms an operator would quickly learn to ignore.
    """

    def __init__(self, settings: Settings) -> None:
        self._settings = settings

    def detect(self, values: list[float]) -> DetectionResult:
        series = np.asarray(values, dtype=np.float64)
        if len(series) < self._settings.min_points or np.ptp(series) == 0:
            return DetectionResult(anomalies=[], scores=[0.0] * len(series))

        features = build_features(series, self._settings.rolling_window)
        forest = IsolationForest(
            n_estimators=100,
            contamination=self._settings.contamination,
            random_state=self._settings.random_state,
        )
        labels = forest.fit_predict(features)
        scores = self._normalize(-forest.score_samples(features))

        z = np.abs(robust_z_scores(series))
        anomalies = np.flatnonzero((labels == -1) & (z > self._settings.z_threshold))
        return DetectionResult(anomalies=anomalies.tolist(), scores=np.round(scores, 4).tolist())

    @staticmethod
    def _normalize(raw: np.ndarray) -> np.ndarray:
        low, high = raw.min(), raw.max()
        if high == low:
            return np.zeros_like(raw)
        return (raw - low) / (high - low)
