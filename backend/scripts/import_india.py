"""Import the India ARA water-quality dataset (Fish Welfare Initiative, GitHub).

Real farm water-quality data from fish farms in Andhra Pradesh, India
(June 2021 - Aug 2026). 13,567 rows, 317 ponds, regions Eluru + Nellore.
Columns: DO (mg/L), pH, Turbidity (in cm, Secchi depth), Ammonia TAN (NH3-N)
mg/L, Temp (C), TDS (ppt), alkalinity/hardness, species, stocking density.
License CC BY 4.0. Coordinates: not provided by source -> NULL.
"""
import os

import pandas as pd

from scripts.dataset_utils import normalize_value_flag
from scripts.import_common import (
    bulk_insert,
    clear_observations,
    get_session,
    upsert_data_source,
    upsert_dataset,
    upsert_location,
    upsert_pond,
)
from api.models.dataset import DATASET_CATEGORY_POND_WATER, FishObservation, TelemetryObservation

_RAW_BASE = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "data", "raw"))
RAW_FILE = os.path.join(_RAW_BASE, "ara_water_quality.csv")

DATASET_META = {
    "slug": "india-ara-andhra-pradesh-water-quality",
    "name": "Alliance for Responsible Aquaculture (ARA) — Farm water quality, Andhra Pradesh",
    "original_name": "ARA water_quality.csv",
    "doi": None,
    "version": "2026.08",
    "license": "CC BY 4.0",
    "license_url": "https://creativecommons.org/licenses/by/4.0",
    "country_code": "IN",
    "country_name": "India",
    "region": "Andhra Pradesh (Eluru, Nellore)",
    "description": (
        "Water quality observations from fish farms in Andhra Pradesh, India collected by "
        "the Alliance for Responsible Aquaculture (ARA) program. 13,567 records across 317 "
        "ponds in the Eluru and Nellore regions (June 2021 - Aug 2026). Includes dissolved "
        "oxygen, pH, turbidity (Secchi depth, cm), ammonia TAN, temperature, TDS, alkalinity, "
        "hardness, feed amount, stocking density, species and corrective-action tracking."
    ),
    "methodology": (
        "Field measurements by trained farm staff and program observers using calibrated "
        "equipment (Winkler's method for DO, pH pens, thermometers, Secchi disk, ammonia test "
        "kits). Routine farm monitoring visits with corrective-action follow-up."
    ),
    "collection_start": "2021-06-01",
    "collection_end": "2026-08-06",
    "published_date": "2026-08-07",
    "row_count": 13567,
    "parameter_names": [
        "DO", "pH", "Turbidity", "Ammonia-TAN", "Temp", "TDS", "Stocking density",
    ],
    "species": [
        "Catla (Catla catla)",
        "Rohu (Labeo rohita)",
        "Roopchand",
    ],
    "authors": ["Fish Welfare Initiative"],
    "institution": "Fish Welfare Initiative",
    "source_url": "https://github.com/fish-welfare-initiative/fwi-farm-data-india",
    "file_urls": [
        "https://raw.githubusercontent.com/fish-welfare-initiative/fwi-farm-data-india/main/data/water_quality.csv"
    ],
    "raw_files": ["ara_water_quality.csv"],
    "data_category": DATASET_CATEGORY_POND_WATER,
}

# Source uses em-dash in the ammonia column header (Ammonia—TAN (NH3-N) (mg/L)).
AMMONIA_COL = "Ammonia\u2014TAN (NH3-N) (mg/L)"


def main() -> None:
    df = pd.read_csv(RAW_FILE, encoding="utf-8", encoding_errors="replace")
    print(f"India: {df.shape[0]} rows x {df.shape[1]} cols, ponds={df['pond_id'].nunique()}", flush=True)
    db = get_session()
    try:
        source = upsert_data_source(
            db, "GitHub", "https://github.com/",
            kind="repository",
            description="Public data repository for the ARA program.",
        )
        dataset = upsert_dataset(db, **DATASET_META, data_source=source)
        clear_observations(db, dataset)

        # One location + pond per unique pond_id, preserving the source id.
        pond_ids = sorted(df["pond_id"].dropna().unique().tolist())
        loc_by_pid = {}
        pond_by_pid = {}
        for pid in pond_ids:
            sub = df[df["pond_id"] == pid]
            region = sub["region"].dropna().iloc[0] if sub["region"].notna().any() else "Andhra Pradesh"
            loc_by_pid[pid] = upsert_location(
                db, dataset,
                name=pid,
                original_id=pid,
                location_type="POND",
                region=region,
                description=f"ARA program pond {pid} ({region}).",
            )
            pond_by_pid[pid] = upsert_pond(db, dataset, name=pid, external_id=pid, location=region)

        observations = []
        fish_observations = []
        telemetry_map = [
            ("DO (mg/L)", "dissolved_oxygen", "mg/L"),
            ("pH", "ph", ""),
            ("Turbidity (in cm)", "turbidity", "cm"),
            (AMMONIA_COL, "ammonia", "mg/L"),
            ("Temp (in \u00b0C)", "temperature", "C"),
            ("TDS (ppt)", "tds", "ppt"),
        ]
        fish_map = [
            ("Stocking density (per acre)", "stocking_density", "per_acre"),
            ("Feed amount (kg)", "feed_amount", "kg"),
        ]
        for idx, row in df.iterrows():
            pid = row.get("pond_id")
            if pd.isna(pid):
                continue
            date_s = row.get("Date of data collection")
            time_s = row.get("Time of data collection")
            ts = None
            if isinstance(date_s, str) and date_s.strip():
                try:
                    ts = pd.to_datetime(f"{date_s} {str(time_s).strip() if pd.notna(time_s) else '00:00'}", format="%d/%m/%Y %H:%M", errors="coerce")
                    ts = ts.to_pydatetime() if pd.notna(ts) else None
                except Exception:
                    ts = None
            src_row = str(idx + 1)
            for col, param, unit in telemetry_map:
                if col in df.columns and pd.notna(row.get(col)):
                    observations.append(
                        TelemetryObservation(
                            dataset_id=dataset.id,
                            location_id=loc_by_pid[pid].id,
                            pond_id=pond_by_pid[pid].id,
                            observed_at=ts,
                            parameter=param,
                            source_row_id=src_row,
                            **normalize_value_flag(param, row.get(col), unit),
                        )
                    )
            species = row.get("Species")
            for col, param, unit in fish_map:
                if col in df.columns and pd.notna(row.get(col)):
                    fish_observations.append(
                        FishObservation(
                            dataset_id=dataset.id,
                            observed_at=ts,
                            species=str(species).strip() if pd.notna(species) else None,
                            parameter=param,
                            source_row_id=src_row,
                            **normalize_value_flag(param, row.get(col), unit),
                        )
                    )

        def _flush_batch(items, label):
            bulk_insert(db, items, label=label)
            print(f"  {label}: {len(items)}", flush=True)

        _flush_batch(observations, "telemetry")
        _flush_batch(fish_observations, "fish")
        db.commit()
        print(f"Imported India ARA: {len(observations)} telemetry + {len(fish_observations)} fish observations.")
    finally:
        db.close()


if __name__ == "__main__":
    main()
