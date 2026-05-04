"""
Train XGBoost + optional LSTM models on the preprocessed traffic dataset.
Usage: python train_model.py --data datasets/train.csv
"""

import argparse
import logging
import pickle
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger(__name__)

FEATURE_COLS = [
    "hour", "day_of_week", "month", "is_weekend", "is_peak_hour",
    "temperature_c", "humidity_pct", "rainfall_mm", "visibility_km",
    "prev_density", "prev_speed", "rolling_density_1h", "rolling_density_3h",
]
TARGET = "density"
MODEL_DIR = Path(__file__).parent.parent / "ml-service" / "trained_models"
MODEL_DIR.mkdir(parents=True, exist_ok=True)


def train_xgboost(X_train, X_test, y_train, y_test, scaler):
    from xgboost import XGBRegressor

    logger.info("Training XGBoost model...")
    model = XGBRegressor(
        n_estimators=500,
        max_depth=7,
        learning_rate=0.05,
        subsample=0.85,
        colsample_bytree=0.8,
        min_child_weight=3,
        gamma=0.1,
        reg_alpha=0.1,
        reg_lambda=1.0,
        random_state=42,
        n_jobs=-1,
        early_stopping_rounds=30,
    )
    model.fit(
        X_train, y_train,
        eval_set=[(X_test, y_test)],
        verbose=50,
    )

    y_pred = model.predict(X_test)
    metrics = evaluate(y_test, y_pred)
    logger.info(f"XGBoost → MAE: {metrics['mae']:.4f} | RMSE: {metrics['rmse']:.4f} | R²: {metrics['r2']:.4f}")

    # Save
    with open(MODEL_DIR / "xgb_traffic.pkl", "wb") as f:
        pickle.dump(model, f)
    with open(MODEL_DIR / "scaler.pkl", "wb") as f:
        pickle.dump(scaler, f)

    # Feature importance
    imp = pd.DataFrame({
        "feature": FEATURE_COLS,
        "importance": model.feature_importances_,
    }).sort_values("importance", ascending=False)
    logger.info(f"\nTop Features:\n{imp.head(8).to_string(index=False)}")
    imp.to_csv(MODEL_DIR / "feature_importance.csv", index=False)

    return model, metrics


def evaluate(y_true, y_pred):
    return {
        "mae": float(mean_absolute_error(y_true, y_pred)),
        "rmse": float(np.sqrt(mean_squared_error(y_true, y_pred))),
        "r2": float(r2_score(y_true, y_pred)),
    }


def main(data_path: str):
    logger.info(f"Loading data from {data_path}")
    df = pd.read_csv(data_path)

    # Rename columns to match training features
    rename_map = {"temperature_c": "temperature_c", "humidity_pct": "humidity_pct",
                  "rainfall_mm": "rainfall_mm", "visibility_km": "visibility_km"}
    df = df.rename(columns=rename_map)

    missing = [c for c in FEATURE_COLS if c not in df.columns]
    if missing:
        logger.error(f"Missing columns: {missing}")
        return

    df = df.dropna(subset=FEATURE_COLS + [TARGET])
    X = df[FEATURE_COLS].values
    y = df[TARGET].values

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.15, random_state=42)

    scaler = StandardScaler()
    X_train_s = scaler.fit_transform(X_train)
    X_test_s = scaler.transform(X_test)

    logger.info(f"Train: {len(X_train):,} | Test: {len(X_test):,}")
    model, metrics = train_xgboost(X_train_s, X_test_s, y_train, y_test, scaler)

    import json
    with open(MODEL_DIR / "metrics.json", "w") as f:
        json.dump(metrics, f, indent=2)
    logger.info(f"\n✅ Model saved to {MODEL_DIR}")
    logger.info(f"Final metrics: {metrics}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--data", type=str, default="data-pipeline/datasets/train.csv")
    args = parser.parse_args()
    main(args.data)
