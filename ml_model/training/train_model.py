"""
AquaBloom AI – ML Model Training Script
Trains a Random Forest classifier on synthetic pond data.
Artifacts are written to backend/api/models (the single location the API reads).
Run: python train_model.py
"""
import os
import sys
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.metrics import classification_report, confusion_matrix, roc_auc_score
from sklearn.preprocessing import StandardScaler
import joblib

FEATURES = ["temperature", "ph", "do", "nitrate", "phosphate", "turbidity", "salinity"]
# Single canonical artifact location consumed by the API (see api/core/config.py).
OUTPUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../backend/api/models"))
DATA_PATH = os.path.join(os.path.dirname(__file__), "../../demo_dataset/pond_data.csv")


def generate_synthetic_data(n=5000, seed=42):
    """Generate synthetic training data if CSV not available."""
    rng = np.random.default_rng(seed)
    temp = rng.uniform(18, 38, n)
    ph = rng.uniform(5.5, 9.5, n)
    do = rng.uniform(1.0, 14.0, n)
    nitrate = rng.uniform(0.1, 9.0, n)
    phosphate = rng.uniform(0.01, 0.95, n)
    turbidity = rng.uniform(1.0, 90.0, n)
    salinity = rng.uniform(0.5, 33.0, n)

    # Bloom occurs when: high temp + low DO + high nutrients
    bloom_score = (
        np.clip((temp - 24) / 14, 0, 1) * 0.25 +
        np.clip((7 - do) / 7, 0, 1) * 0.30 +
        np.clip(nitrate / 8, 0, 1) * 0.20 +
        np.clip(phosphate / 0.8, 0, 1) * 0.15 +
        np.clip((ph - 8.0) / 2.0, 0, 1) * 0.10
    )
    bloom = (bloom_score + rng.normal(0, 0.05, n) > 0.40).astype(int)

    return pd.DataFrame({
        "temperature": temp, "ph": ph, "do": do,
        "nitrate": nitrate, "phosphate": phosphate,
        "turbidity": turbidity, "salinity": salinity,
        "bloom": bloom,
    })


def train():
    print("=" * 50)
    print("  AquaBloom AI — Model Training")
    print("=" * 50)

    # Load or generate data
    if os.path.exists(DATA_PATH):
        df = pd.read_csv(DATA_PATH)
        print(f"✓ Loaded dataset: {len(df)} rows from {DATA_PATH}")
    else:
        df = generate_synthetic_data(5000)
        print(f"✓ Generated synthetic dataset: {len(df)} rows")

    X = df[FEATURES]
    y = df["bloom"]
    print(f"  Bloom events: {y.sum()} ({y.mean():.1%} positive rate)")

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

    # Train Random Forest
    print("\nTraining Random Forest Classifier...")
    clf = RandomForestClassifier(
        n_estimators=200,
        max_depth=12,
        min_samples_split=4,
        min_samples_leaf=2,
        max_features="sqrt",
        class_weight="balanced",
        random_state=42,
        n_jobs=-1,
    )
    clf.fit(X_train, y_train)

    # Evaluate
    y_pred = clf.predict(X_test)
    y_prob = clf.predict_proba(X_test)[:, 1]
    auc = roc_auc_score(y_test, y_prob)

    print("\n--- Classification Report ---")
    print(classification_report(y_test, y_pred, target_names=["No Bloom", "Bloom"]))
    print(f"ROC-AUC: {auc:.4f}")

    # Cross-validation
    cv_scores = cross_val_score(clf, X, y, cv=5, scoring="roc_auc")
    print(f"5-Fold CV AUC: {cv_scores.mean():.4f} ± {cv_scores.std():.4f}")

    # Feature importance
    print("\n--- Feature Importance ---")
    for feat, imp in sorted(zip(FEATURES, clf.feature_importances_), key=lambda x: -x[1]):
        bar = "█" * int(imp * 40)
        print(f"  {feat:<15} {bar} {imp:.4f}")

    # Save model
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    model_path = os.path.join(OUTPUT_DIR, "bloom_model.pkl")
    joblib.dump(clf, model_path)
    print(f"\n✓ Model saved: {model_path}")

    # Save scaler (for inference)
    scaler = StandardScaler().fit(X_train)
    joblib.dump(scaler, os.path.join(OUTPUT_DIR, "scaler.pkl"))
    print("✓ Scaler saved")
    print("\nTraining complete!")


if __name__ == "__main__":
    train()
