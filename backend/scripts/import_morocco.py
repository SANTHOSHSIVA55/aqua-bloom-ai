"""Import the Morocco AQUAIR environmental dataset (Figshare article 28934375).

Amghass, Azrou, Morocco. Indoor air quality at a fish farming facility:
air temp, humidity, CO2, TVOC, PM2.5, PM10 (+ composite score), 15-min samples.
AQUAIR_1.csv: 2024-10-14 -> 2024-12-10; AQUAIR_2.csv: 2024-12-15 -> 2025-01-09.
This is ENVIRONMENTAL data, stored in environmental_observations.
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
)
from api.models.dataset import DATASET_CATEGORY_ENVIRONMENTAL, EnvironmentalObservation
from scripts.dataset_utils import parse_datetime

_RAW_BASE = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "data", "raw"))
RAW_FILES = [
    os.path.join(_RAW_BASE, "AQUAIR_1.csv"),
    os.path.join(_RAW_BASE, "AQUAIR_2.csv"),
]

DATASET_META = {
    "slug": "morocco-aquair-environmental",
    "name": "AQUAIR Dataset — Indoor environmental monitoring at a fish farming facility",
    "original_name": "AQUAIR Dataset",
    "doi": None,
    "version": "1",
    "license": "CC BY 4.0",
    "license_url": "https://creativecommons.org/licenses/by/4.0",
    "country_code": "MA",
    "country_name": "Morocco",
    "region": "Amghass, Azrou, Morocco",
    "description": (
        "Indoor air quality dataset collected at an aquaculture facility in Amghass, Azrou, "
        "Morocco (Oct 2024 - Jan 2025). Records air temperature, relative humidity, CO2, TVOC, "
        "PM2.5, PM10 and a composite air-quality score at ~15-minute intervals. This is an "
        "ENVIRONMENTAL dataset (facility air quality), not pond-water telemetry."
    ),
    "methodology": (
        "Automated environmental sensors monitored facility air parameters continuously; "
        "values logged at 15-minute resolution (AQUAIR_1: Oct-Dec 2024, AQUAIR_2: Dec 2024-Jan 2025)."
    ),
    "collection_start": "2024-10-14",
    "collection_end": "2025-01-09",
    "published_date": "2025-02-01",
    "row_count": 23856,
    "parameter_names": ["score", "temp", "humid", "co2", "voc", "pm25", "pm10"],
    "species": None,
    "authors": ["Sabiri", "Houmaidi", "El Maadi", "Chtouki"],
    "institution": "Morocco",
    "source_url": "https://figshare.com/articles/dataset/AQUAIR_Dataset/28934375",
    "file_urls": [
        "https://ndownloader.figshare.com/files/54232175",
        "https://ndownloader.figshare.com/files/54232172",
    ],
    "raw_files": ["AQUAIR_1.csv", "AQUAIR_2.csv"],
    "data_category": DATASET_CATEGORY_ENVIRONMENTAL,
}

FACILITY_NAME = "AQUAIR Facility — Amghass"


def main() -> None:
    db = get_session()
    try:
        source = upsert_data_source(
            db, "Figshare", "https://figshare.com/",
            description="General-purpose research data repository.",
        )
        dataset = upsert_dataset(db, **DATASET_META, data_source=source)
        clear_observations(db, dataset)

        loc = upsert_location(
            db, dataset,
            name=FACILITY_NAME,
            original_id=FACILITY_NAME,
            location_type="FACILITY",
            region="Amghass, Azrou, Morocco",
            description="Fish farming facility indoor environment monitored by AQUAIR.",
        )

        params = [
            ("score", "aqi_score", ""),
            ("temp", "air_temperature", "C"),
            ("humid", "humidity", "%"),
            ("co2", "co2", "ppm"),
            ("voc", "voc", "ppb"),
            ("pm25", "pm25", "ug/m3"),
            ("pm10", "pm10", "ug/m3"),
        ]
        total = 0
        for raw in RAW_FILES:
            df = pd.read_csv(raw)
            observations = []
            for idx, row in df.iterrows():
                ts = parse_datetime(row.get("timestamp(UTC)"))
                src_row = f"{raw.split('/')[-1]}:{idx + 1}"
                for col, param, unit in params:
                    observations.append(
                        EnvironmentalObservation(
                            dataset_id=dataset.id,
                            location_id=loc.id,
                            observed_at=ts,
                            parameter=param,
                            source_row_id=src_row,
                            **normalize_value_flag(param, row.get(col), unit),
                        )
                    )
            bulk_insert(db, observations)
            total += len(observations)
            print(f"AQUAIR {raw.split('/')[-1]}: {len(observations)} observations")
        db.commit()
        print(f"Imported {total} environmental observations for Morocco (AQUAIR).")
    finally:
        db.close()


if __name__ == "__main__":
    main()
