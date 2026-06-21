"""
Generate demo_dataset/pond_data.csv for ML training and dashboard demos.
Run: python generate_dataset.py
"""
import csv
import math
import random
import os
from datetime import datetime, timedelta

random.seed(42)
OUTPUT = os.path.join(os.path.dirname(__file__), "pond_data.csv")

PONDS = ["pond-01", "pond-02", "pond-03", "pond-04", "pond-05", "pond-06"]
FIELDS = ["pond_id", "timestamp", "temperature", "ph", "do",
          "nitrate", "phosphate", "turbidity", "salinity", "bloom"]


def gen_row(pond_id, ts, t):
    temp = round(26 + math.sin(t / 12) * 4 + random.gauss(0, 0.8), 2)
    ph = round(7.4 + math.sin(t / 16) * 0.6 + random.gauss(0, 0.1), 2)
    do = round(max(1.5, 6.5 + math.sin(t / 10) * 2.0 + random.gauss(0, 0.4)), 2)
    nitrate = round(max(0.1, 1.5 + math.sin(t / 20) * 1.2 + random.gauss(0, 0.2)), 3)
    phosphate = round(max(0.01, 0.25 + math.sin(t / 18) * 0.12 + random.gauss(0, 0.02)), 4)
    turbidity = round(max(1.0, 12 + math.sin(t / 15) * 6 + random.gauss(0, 1.5)), 2)
    salinity = round(max(0.5, 15 + math.sin(t / 30) * 3 + random.gauss(0, 0.3)), 2)

    # Bloom label
    temp_s = max(0, (temp - 24) / 14)
    do_s = max(0, (7 - do) / 7)
    n_s = min(1, nitrate / 8)
    p_s = min(1, phosphate / 0.8)
    score = temp_s * 0.25 + do_s * 0.30 + n_s * 0.22 + p_s * 0.13 + random.gauss(0, 0.06)
    bloom = 1 if score > 0.38 else 0

    return [pond_id, ts.isoformat(), temp, ph, do, nitrate, phosphate, turbidity, salinity, bloom]


rows = []
base = datetime(2022, 1, 1)
for pond in PONDS:
    t = 0
    for day in range(730):  # 2 years
        for hour in [0, 6, 12, 18]:
            ts = base + timedelta(days=day, hours=hour)
            rows.append(gen_row(pond, ts, t))
            t += 1

random.shuffle(rows)

with open(OUTPUT, "w", newline="") as f:
    writer = csv.writer(f)
    writer.writerow(FIELDS)
    writer.writerows(rows)

bloom_count = sum(1 for r in rows if r[-1] == 1)
print(f"Generated {len(rows)} rows → {OUTPUT}")
print(f"Bloom events: {bloom_count} ({bloom_count/len(rows):.1%})")
