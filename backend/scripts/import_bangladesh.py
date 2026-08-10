"""Import the Bangladesh pond-water IoT dataset (Mendeley, DOI 10.17632/hxd382z2fg.2).

40,280 rows, columns: ph, temperature, turbidity, fish (category label).
The published CSV contains NO timestamps and NO pond identifier column, so
observed_at and pond_id are stored as NULL (honest provenance) and the 5 ponds
are recorded as dataset-level locations without coordinates.

Fish column is a category label (11 classes); per-row presence is stored as a
fish observation with value 1 so species counts remain traceable to source rows.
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
)
from api.models.dataset import DATASET_CATEGORY_POND_WATER, FishObservation, TelemetryObservation

_RAW_BASE = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "data", "raw"))
RAW_FILE = os.path.join(_RAW_BASE, "realfishdataset.csv")

DATASET_META = {
    "slug": "bangladesh-pond-water-iot",
    "name": "A Real-Time Dataset of Pond Water for Fish Farming using IoT devices",
    "original_name": "A Real-Time Dataset of Pond Water for Fish Farming using IoT devices",
    "doi": "10.17632/hxd382z2fg.2",
    "version": "2",
    "license": "CC BY 4.0",
    "license_url": "https://creativecommons.org/licenses/by/4.0",
    "country_code": "BD",
    "country_name": "Bangladesh",
    "region": "Dhaka, Bangladesh",
    "description": (
        "Real-time pond water quality measurements for fish farming captured with an IoT "
        "framework (Arduino + pH, temperature and turbidity sensors, logged to ThingSpeak). "
        "4 columns, 40,280 rows, 5 ponds, 11 fish categories. The `fish` column is the "
        "recorded fish category for each observation (target label of the original study). "
        "NOTE: the published CSV contains no timestamps and no pond identifier; observations "
        "are stored without fabricated timestamps."
    ),
    "methodology": (
        "Embedded system using sensors and an Arduino Uno; sensors placed in cultivating "
        "pond water, each connected to a common microcontroller. Readings stored as CSV in "
        "ThingSpeak cloud. Data collected from 5 ponds of various sizes and environments."
    ),
    "collection_start": None,
    "collection_end": None,
    "published_date": "2023-09-29",
    "row_count": 40280,
    "parameter_names": ["ph", "temperature", "turbidity", "fish"],
    "species": [
        "tilapia", "rui", "pangas", "silverCup", "katla", "sing",
        "shrimp", "karpio", "prawn", "koi", "magur",
    ],
    "authors": ["Md Monirul Islam", "Mohammod Abul Kashem"],
    "institution": "Dhaka University of Engineering and Technology",
    "source_url": "https://data.mendeley.com/datasets/hxd382z2fg/2",
    "file_urls": [
        "https://data.mendeley.com/public-files/datasets/hxd382z2fg/files/a0120ff2-11ad-4f8c-93cf-77b949778ccc/file_downloaded"
    ],
    "raw_files": ["realfishdataset.csv"],
    "data_category": DATASET_CATEGORY_POND_WATER,
}

POND_NAMES = [f"Pond {i}" for i in range(1, 6)]


def main() -> None:
    df = pd.read_csv(RAW_FILE)
    print(f"Bangladesh: {df.shape[0]} rows x {df.shape[1]} cols")
    db = get_session()
    try:
        source = upsert_data_source(
            db, "Mendeley Data", "https://data.mendeley.com/",
            description="Research data repository by Elsevier.",
        )
        dataset = upsert_dataset(db, **DATASET_META, data_source=source)
        clear_observations(db, dataset)

        for pname in POND_NAMES:
            upsert_location(
                db, dataset,
                name=pname,
                original_id=pname,
                location_type="POND",
                region="Dhaka, Bangladesh",
                description="Pond monitored in the Bangladesh IoT fish-farming study.",
            )

        observations = []
        fish_observations = []
        # Bulk array construction for performance.
        obs_params = [("ph", ""), ("temperature", "C"), ("turbidity", "NTU")]
        n = len(df)
        for idx in range(n):
            row = df.iloc[idx]
            src_row = str(idx + 1)
            for param, unit in obs_params:
                observations.append(
                    TelemetryObservation(
                        dataset_id=dataset.id,
                        observed_at=None,
                        parameter=param,
                        source_row_id=src_row,
                        **normalize_value_flag(param, row.get(param), unit),
                    )
                )
            fish_observations.append(
                FishObservation(
                    dataset_id=dataset.id,
                    observed_at=None,
                    species=str(row.get("fish")).strip(),
                    parameter="presence",
                    quality_status="VALID",
                    source_row_id=src_row,
                )
            )

        bulk_insert(db, observations)
        bulk_insert(db, fish_observations)
        db.commit()
        print(f"Imported {len(observations)} telemetry + {len(fish_observations)} fish observations for Bangladesh.")
    finally:
        db.close()


if __name__ == "__main__":
    main()
