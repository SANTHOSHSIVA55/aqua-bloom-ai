"""
Standalone prediction script.
Usage: python predict.py --temperature 28.5 --ph 7.8 --do 5.2 --nitrate 2.1 --phosphate 0.35 --turbidity 18 --salinity 15
"""
import argparse
import json
import os
import sys

MODEL_PATH = os.path.join(os.path.dirname(__file__), "../models/bloom_model.pkl")


def predict_cli(args):
    params = {
        "temperature": args.temperature,
        "ph": args.ph,
        "do": args.do,
        "nitrate": args.nitrate,
        "phosphate": args.phosphate,
        "turbidity": args.turbidity,
        "salinity": args.salinity,
    }

    try:
        import joblib
        import numpy as np
        model = joblib.load(MODEL_PATH)
        features = [list(params.values())]
        prob = float(model.predict_proba(features)[0][1]) * 100
        bloom_prob = int(min(95, max(5, round(prob))))
        source = "random-forest"
    except Exception:
        # Fallback
        sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../../backend"))
        from api.services.model_service import predict_bloom
        result = predict_bloom(params)
        print(json.dumps(result, indent=2))
        return

    risk = "Low" if bloom_prob < 30 else "Medium" if bloom_prob < 65 else "High"
    result = {"bloom_probability": bloom_prob, "risk_level": risk, "model": source}
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    p = argparse.ArgumentParser(description="AquaBloom AI – CLI Prediction")
    p.add_argument("--temperature", type=float, default=27.0)
    p.add_argument("--ph", type=float, default=7.5)
    p.add_argument("--do", type=float, default=6.0)
    p.add_argument("--nitrate", type=float, default=1.5)
    p.add_argument("--phosphate", type=float, default=0.25)
    p.add_argument("--turbidity", type=float, default=12.0)
    p.add_argument("--salinity", type=float, default=15.0)
    predict_cli(p.parse_args())
