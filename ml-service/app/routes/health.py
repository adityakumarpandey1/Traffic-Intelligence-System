from fastapi import APIRouter, Request
router = APIRouter()

@router.get("/health")
async def health(request: Request):
    ms = request.app.state.model_service
    return {"status": "healthy", "model_loaded": ms._is_loaded, "model_version": ms.model_version}
