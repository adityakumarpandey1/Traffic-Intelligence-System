from fastapi import APIRouter, Request
router = APIRouter()

@router.get("/metrics")
async def get_metrics(request: Request):
    ms = request.app.state.model_service
    return {"model_version": ms.model_version, "metrics": ms.metrics,
            "features": ms._feature_names(), "model_loaded": ms._is_loaded}

@router.post("/retrain")
async def retrain(request: Request):
    ms = request.app.state.model_service
    ms._train_default_model()
    return {"status": "retrained", "metrics": ms.metrics}
