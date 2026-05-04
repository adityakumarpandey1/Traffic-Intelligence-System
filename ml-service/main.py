"""
Smart Traffic Intelligence System - ML Service
FastAPI-based prediction service with XGBoost + LSTM models
"""

from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from contextlib import asynccontextmanager
import uvicorn
import logging
from app.routes import predictions, health, model_info, routing
from app.services.model_service import ModelService

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger(__name__)

model_service = ModelService()


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("🚀 Loading ML models...")
    model_service.load_models()
    logger.info("✅ Models loaded successfully")
    yield
    logger.info("Shutting down ML service")


app = FastAPI(
    title="Smart Traffic Intelligence - ML Service",
    description="AI-powered traffic prediction, congestion forecasting, and route optimization",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(GZipMiddleware, minimum_size=1000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(health.router, tags=["Health"])
app.include_router(predictions.router, prefix="/predict", tags=["Predictions"])
app.include_router(model_info.router, prefix="/model", tags=["Model"])
app.include_router(routing.router, prefix="/route", tags=["Routing"])


def get_model_service():
    return model_service


# Make model_service available to routes
app.state.model_service = model_service

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True, workers=1)
