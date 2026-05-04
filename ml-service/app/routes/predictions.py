from fastapi import APIRouter, Request, HTTPException
from pydantic import BaseModel, Field
from typing import Optional, Dict, Any
import logging

router = APIRouter()
logger = logging.getLogger(__name__)


class PredictRequest(BaseModel):
    segment_id: str
    horizon_minutes: int = Field(default=60, ge=15, le=360)
    current_features: Optional[Dict[str, Any]] = None


class BulkPredictRequest(BaseModel):
    segment_ids: list[str]
    horizon_minutes: int = Field(default=60, ge=15, le=360)


@router.post("")
async def predict(request: Request, body: PredictRequest):
    """Generate traffic prediction for a single road segment."""
    try:
        ms = request.app.state.model_service
        result = ms.predict_segment(
            segment_id=body.segment_id,
            horizon_minutes=body.horizon_minutes,
            current_features=body.current_features,
        )
        return result
    except Exception as e:
        logger.error(f"Prediction error for {body.segment_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/bulk")
async def predict_bulk(request: Request, body: BulkPredictRequest):
    """Generate predictions for multiple segments."""
    ms = request.app.state.model_service
    results = []
    errors = []
    for seg_id in body.segment_ids[:20]:  # cap at 20
        try:
            r = ms.predict_segment(seg_id, body.horizon_minutes)
            results.append(r)
        except Exception as e:
            errors.append({"segment_id": seg_id, "error": str(e)})
    return {"predictions": results, "errors": errors, "count": len(results)}
