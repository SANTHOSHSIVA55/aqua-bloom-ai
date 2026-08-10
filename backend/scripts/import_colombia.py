"""Import the Colombia IoTMLCQ dataset (Mendeley, DOI 10.17632/3g2b4sh65m.1).

Montería, Colombia, hourly readings Jan-Jun 2024: DO, pH, water temp,
turbidity, avg fish weight, survival rate, disease cases, oxygenation.
File `Data Model IoTMLCQ 2024.xlsx` (Sheet1). Tilapia (Oreochromis niloticus).
Coordinates: not provided by source -> stored as NULL.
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
RAW_FILE = os.path.join(_RAW_BASE, "Data_Model_IoTMLCQ_2024.xlsx")

DATASET_META = {
    "slug": "colombia-iotmlcq-pond-water",
    "name": "Data Model IoTMLCQ 2024 — Water quality and fish data from a tilapia farm",
    "original_name": "Data Model IoTMLCQ 2024",
    "doi": "10.17632/3g2b4sh65m.1",
    "version": "1",
    "license": "CC BY 4.0",
    "license_url": "https://creativecommons.org/licenses/by/4.0",
    "country_code": "CO",
    "country_name": "Colombia",
    "region": "Montería, Córdoba, Colombia",
    "description": (
        "Hourly water quality and fish production data from a tilapia (Oreochromis niloticus) "
        "farm in Montería, Colombia (Jan-Jun 2024). Includes dissolved oxygen, pH, water "
        "temperature, turbidity, average fish weight, survival rate, disease cases and "
        "oxygenation intervention information."
    ),
    "methodology": (
        "IoT monitoring system (IoTMLCQ model) collecting water quality and fish "
        "production parameters; data compiled into an Excel workbook with hourly records."
    ),
    "collection_start": "2024-01-01",
    "collection_end": "2024-07-01",
    "published_date": "2024-11-05",
    "row_count": 4383,
    "parameter_names": [
        "dissolved_oxygen", "ph", "temperature", "turbidity",
        "fish_weight", "survival_rate", "disease_cases",
    ],
    "species": ["Oreochromis niloticus (tilapia)"],
    "authors": ["Baena-Navarro", "Carriazo-Regino", "Torres-Hoyos"],
    "institution": "Colombia",
    "source_url": "https://data.mendeley.com/datasets/3g2b4sh65m/1",
    "file_urls": [
        "https://data.mendeley.com/public-files/datasets/3g2b4sh65m/files/c93b6197-f7fa-4af0-b510-7febe40445f8/file_downloaded"
    ],
    "raw_files": ["Data_Model_IoTMLCQ_2024.xlsx"],
    "data_category": DATASET_CATEGORY_POND_WATER,
}

POND_NAME = "Montería Tilapia Pond"

param_units = {
    "fish_weight": "g",
    "survival_rate": "%",
    "disease_cases": "cases",
}


def main() -> None:
    df = pd.read_excel(RAW_FILE, sheet_name="Sheet1")
    print(f"Colombia: {df.shape[0]} rows x {df.shape[1]} cols")
    db = get_session()
    try:
        source = upsert_data_source(
            db, "Mendeley Data", "https://data.mendeley.com/",
            description="Research data repository by Elsevier.",
        )
        dataset = upsert_dataset(db, **DATASET_META, data_source=source)
        clear_observations(db, dataset)

        pond = upsert_pond(
            db, dataset,
            name=POND_NAME,
            external_id=POND_NAME,
            location="Montería, Colombia",
            species="Oreochromis niloticus (tilapia)",
        )
        loc = upsert_location(
            db, dataset,
            name=POND_NAME,
            original_id=POND_NAME,
            location_type="POND",
            region="Montería, Colombia",
            description="Tilapia pond monitored by the IoTMLCQ system.",
        )

        # Column names in the source use the degree sign; the workbook stores it
        # as the UTF-8 replacement-free degree char. Match robustly.
        col_map = {
            "ph": "pH",
            "temperature": "Temperature (°C)",
            "dissolved_oxygen": "Dissolved Oxygen (mg/L)",
            "turbidity": "Turbidity (NTU)",
            "fish_weight": "Average Fish Weight (g)",
            "survival_rate": "Survival Rate (%)",
            "disease_cases": "Disease Occurrence (Cases)",
        }
        observations = []
        fish_observations = []
        telemetry_params = ["ph", "temperature", "dissolved_oxygen", "turbidity"]
        units = {
            "ph": "", "temperature": "C",
            "dissolved_oxygen": "mg/L", "turbidity": "NTU",
        }
        for idx, row in df.iterrows():
            ts = row.get("Datetime")
            src_row = str(idx + 1)
            for param in telemetry_params:
                observations.append(
                    TelemetryObservation(
                        dataset_id=dataset.id,
                        location_id=loc.id,
                        pond_id=pond.id,
                        observed_at=ts,
                        parameter=param,
                        source_row_id=src_row,
                        **normalize_value_flag(param, row.get(col_map[param]), units[param]),
                    )
                )
            for param in ["fish_weight", "survival_rate", "disease_cases"]:
                fish_observations.append(
                    FishObservation(
                        dataset_id=dataset.id,
                        location_id=loc.id,
                        pond_id=pond.id,
                        observed_at=ts,
                        species="Oreochromis niloticus (tilapia)",
                        parameter=param,
                        source_row_id=src_row,
                        **normalize_value_flag(param, row.get(col_map[param]), param_units[param]),
                    )
                )

        bulk_insert(db, observations)
        bulk_insert(db, fish_observations)
        db.commit()
        print(f"Imported {len(observations)} telemetry + {len(fish_observations)} fish observations for Colombia.")
    finally:
        db.close()


if __name__ == "__main__":
    main()
