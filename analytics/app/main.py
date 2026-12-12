import logging
from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException, status

from app.config import Settings, get_settings
from app.detector import AnomalyDetector
from app.schemas import DetectionRequest, DetectionResult

logger = logging.getLogger("linewatch.analytics")


def get_detector(settings: Annotated[Settings, Depends(get_settings)]) -> AnomalyDetector:
    return AnomalyDetector(settings)


def create_app() -> FastAPI:
    app = FastAPI(title="LineWatch Analytics", version="0.1.0")

    @app.get("/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    @app.post("/api/v1/detect", response_model=DetectionResult)
    def detect(
        request: DetectionRequest,
        detector: Annotated[AnomalyDetector, Depends(get_detector)],
        settings: Annotated[Settings, Depends(get_settings)],
    ) -> DetectionResult:
        # A plain `def` endpoint: FastAPI runs it in a thread pool, so CPU-bound fitting
        # does not block the event loop for other requests.
        if len(request.values) > settings.max_points:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"At most {settings.max_points} values per request",
            )
        result = detector.detect(request.values)
        if result.anomalies:
            logger.info("%s/%s: %d anomalous points", request.unit_id, request.metric, len(result.anomalies))
        return result

    return app


app = create_app()
