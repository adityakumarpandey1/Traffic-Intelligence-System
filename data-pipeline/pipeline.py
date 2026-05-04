"""
Data Pipeline - Smart Traffic Intelligence System
Fetches, cleans, and preprocesses traffic data from multiple sources
Usage: python pipeline.py --source synthetic --samples 100000
"""

import argparse
import json
import logging
import os
import random
from datetime import datetime, timedelta
from pathlib import Path

import numpy as np
import pandas as pd

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger(__name__)

OUTPUT_DIR = Path(__file__).parent / "datasets"
OUTPUT_DIR.mkdir(exist_ok=True)


# ─── Synthetic Data Generator ─────────────────────────────────────────────────

ROAD_SEGMENTS = [
    {"id": "BLR_MG_001", "road": "MG Road", "city": "Bengaluru", "lat": 12.9757, "lng": 77.6057},
    {"id": "BLR_ORR_001", "road": "Outer Ring Road", "city": "Bengaluru", "lat": 12.9352, "lng": 77.6245},
    {"id": "BLR_HSR_001", "road": "Hosur Road", "city": "Bengaluru", "lat": 12.9081, "lng": 77.6476},
    {"id": "BLR_BLR_001", "road": "Bellary Road", "city": "Bengaluru", "lat": 13.0358, "lng": 77.5970},
    {"id": "BLR_WH_001",  "road": "Whitefield Road", "city": "Bengaluru", "lat": 12.9698, "lng": 77.7500},
    {"id": "MUM_WEH_001", "road": "Western Express Hwy", "city": "Mumbai", "lat": 19.1136, "lng": 72.8697},
    {"id": "MUM_EEH_001", "road": "Eastern Express Hwy", "city": "Mumbai", "lat": 19.0760, "lng": 72.9001},
    {"id": "DEL_NH48_001","road": "NH-48", "city": "Delhi", "lat": 28.5355, "lng": 77.3910},
    {"id": "DEL_RP_001",  "road": "Ring Road", "city": "Delhi", "lat": 28.6353, "lng": 77.2250},
    {"id": "CHN_ECR_001", "road": "East Coast Road", "city": "Chennai", "lat": 12.9249, "lng": 80.1000},
]

WEATHER_CONDITIONS = ["clear", "cloudy", "rain", "heavy_rain", "fog", "drizzle"]


def density_for_hour(hour: int, is_weekend: bool, weather_factor: float) -> float:
    """Realistic density curve based on time of day."""
    if is_weekend:
        base = (
            0.15 if hour < 9 else
            0.35 if hour < 12 else
            0.45 if hour < 16 else
            0.40 if hour < 20 else
            0.20
        )
    else:
        # Weekday: sharp morning + evening peaks
        base = (
            0.10 if hour < 6 else
            0.55 if hour in [7, 8, 9] else
            0.35 if hour < 12 else
            0.40 if hour in [12, 13] else
            0.38 if hour < 17 else
            0.65 if hour in [17, 18, 19] else
            0.30 if hour < 22 else
            0.12
        )

    noise = np.random.normal(0, 0.06)
    return float(np.clip(base + noise + weather_factor, 0.0, 1.0))


def generate_synthetic_dataset(n_days: int = 90, output_file: str = "traffic_synthetic.csv") -> pd.DataFrame:
    logger.info(f"Generating {n_days} days of synthetic traffic data across {len(ROAD_SEGMENTS)} segments...")

    records = []
    start_date = datetime.now() - timedelta(days=n_days)

    for seg in ROAD_SEGMENTS:
        for day_offset in range(n_days):
            current_date = start_date + timedelta(days=day_offset)
            is_weekend = current_date.weekday() >= 5
            weather = random.choice(WEATHER_CONDITIONS)
            temp = np.random.normal(28, 5)
            humidity = np.random.uniform(40, 95)
            rainfall = np.random.exponential(4) if "rain" in weather else 0.0
            visibility = max(1, 10 - rainfall * 0.4 + np.random.normal(0, 0.5))
            weather_factor = rainfall * 0.01 + (0.05 if weather == "fog" else 0)

            # Every 15 minutes
            for hour in range(24):
                for minute in [0, 15, 30, 45]:
                    ts = current_date.replace(hour=hour, minute=minute, second=0, microsecond=0)
                    density = density_for_hour(hour, is_weekend, weather_factor)
                    speed = float(np.clip(90 - density * 85 + np.random.normal(0, 3), 0, 110))
                    flow = float(np.clip(2000 * (1 - density) * np.random.uniform(0.8, 1.2), 0, 2500))
                    traveltime = float(np.clip(60 / max(speed, 1) * 1000 + np.random.normal(0, 30), 30, 1800))

                    records.append({
                        "timestamp": ts.isoformat(),
                        "segment_id": seg["id"],
                        "road": seg["road"],
                        "city": seg["city"],
                        "lat": seg["lat"],
                        "lng": seg["lng"],
                        "hour": hour,
                        "day_of_week": current_date.weekday(),
                        "month": current_date.month,
                        "is_weekend": int(is_weekend),
                        "is_peak_hour": int((7 <= hour <= 9) or (17 <= hour <= 19)),
                        "density": round(density, 4),
                        "speed_kmh": round(speed, 2),
                        "flow_vph": round(flow, 0),
                        "travel_time_sec": round(traveltime, 0),
                        "congestion_level": (
                            "free" if density < 0.2 else
                            "light" if density < 0.4 else
                            "moderate" if density < 0.6 else
                            "heavy" if density < 0.8 else "standstill"
                        ),
                        "weather": weather,
                        "temperature_c": round(temp, 1),
                        "humidity_pct": round(humidity, 1),
                        "rainfall_mm": round(rainfall, 2),
                        "visibility_km": round(visibility, 1),
                    })

    df = pd.DataFrame(records)
    out_path = OUTPUT_DIR / output_file
    df.to_csv(out_path, index=False)
    logger.info(f"✅ Saved {len(df):,} records → {out_path}")
    return df


# ─── Preprocessing Pipeline ───────────────────────────────────────────────────

def preprocess(df: pd.DataFrame) -> pd.DataFrame:
    logger.info("Preprocessing data...")
    df = df.dropna(subset=["density", "speed_kmh", "timestamp"])
    df["timestamp"] = pd.to_datetime(df["timestamp"])
    df = df.sort_values(["segment_id", "timestamp"])

    # Lag features
    df["prev_density"] = df.groupby("segment_id")["density"].shift(1)
    df["prev_speed"] = df.groupby("segment_id")["speed_kmh"].shift(1)
    df["rolling_density_1h"] = df.groupby("segment_id")["density"].transform(lambda x: x.rolling(4, min_periods=1).mean())
    df["rolling_density_3h"] = df.groupby("segment_id")["density"].transform(lambda x: x.rolling(12, min_periods=1).mean())

    # Remove first row per segment (NaN lags)
    df = df.dropna(subset=["prev_density", "prev_speed"])

    # Clip outliers
    df["density"] = df["density"].clip(0, 1)
    df["speed_kmh"] = df["speed_kmh"].clip(0, 150)
    df["rainfall_mm"] = df["rainfall_mm"].clip(0, 200)

    logger.info(f"Preprocessed → {len(df):,} records, {df['segment_id'].nunique()} segments")
    return df


def save_train_test_split(df: pd.DataFrame, test_days: int = 14):
    cutoff = df["timestamp"].max() - timedelta(days=test_days)
    train = df[df["timestamp"] <= cutoff]
    test = df[df["timestamp"] > cutoff]
    train.to_csv(OUTPUT_DIR / "train.csv", index=False)
    test.to_csv(OUTPUT_DIR / "test.csv", index=False)
    logger.info(f"Train: {len(train):,} | Test: {len(test):,}")


# ─── CLI ─────────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Smart Traffic Data Pipeline")
    parser.add_argument("--days", type=int, default=90, help="Days of historical data to generate")
    parser.add_argument("--output", type=str, default="traffic_synthetic.csv")
    args = parser.parse_args()

    df_raw = generate_synthetic_dataset(n_days=args.days, output_file=args.output)
    df_clean = preprocess(df_raw)
    save_train_test_split(df_clean)

    logger.info("\n📊 Dataset Summary:")
    logger.info(f"  Segments : {df_clean['segment_id'].nunique()}")
    logger.info(f"  Date range: {df_clean['timestamp'].min()} → {df_clean['timestamp'].max()}")
    logger.info(f"  Avg density: {df_clean['density'].mean():.3f}")
    logger.info(f"  Avg speed: {df_clean['speed_kmh'].mean():.1f} km/h")
    logger.info(f"  Output dir: {OUTPUT_DIR}")
