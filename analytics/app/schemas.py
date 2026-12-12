from pydantic import BaseModel, Field, field_validator


class DetectionRequest(BaseModel):
    unit_id: str = Field(alias="unitId", min_length=1, max_length=32)
    metric: str = Field(min_length=1, max_length=20)
    values: list[float]

    model_config = {"populate_by_name": True}

    @field_validator("values")
    @classmethod
    def finite_values(cls, values: list[float]) -> list[float]:
        if any(v != v or v in (float("inf"), float("-inf")) for v in values):
            raise ValueError("values must be finite numbers")
        return values


class DetectionResult(BaseModel):
    """`anomalies` are indices into the request values; `scores` are in [0, 1], one per value."""

    anomalies: list[int]
    scores: list[float]
