"""Import the Indonesia aquaponic pond IoT dataset (Mendeley, DOI 10.17632/yd36bx6f8f.2).

Bandung, Indonesia. 1 m³ aquaponic pond (red tilapia), 118,286 rows:
id, created_date, water_pH, TDS, water_temp. ESP8266 + sensors, Jan-Mar 2023.
Coordinates provided by the user from source metadata:
-6.915120326895839, 107.59353953893746.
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
from api.models.dataset import DATASET_CATEGORY_AQUAPONIC, FishObservation, TelemetryObservation
from scripts.dataset_utils import parse_datetime

_RAW_BASE = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "data", "raw"))
RAW_FILE = os.path.join(_RAW_BASE, "pond_iot_2023.csv")

LAT = "-6.915120326895839"
LNG = "107.59353953893746"

DATASET_META = {
    "slug": "indonesia-aquaponic-pond-iot",
    "name": "Denoised Dataset of Aquaponic Fish Pond Water Quality Measurement using IoT devices",
    "original_name": "pond_iot_2023",
    "doi": "10.17632/yd36bx6f8f.2",
    "version": "2",
    "license": "CC BY 4.0",
    "license_url": "https://creativecommons.org/licenses/by/4.0",
    "country_code": "ID",
    "country_name": "Indonesia",
    "region": "Bandung, Indonesia",
    "description": (
        "Aquaponic pond water quality measurements (pH, TDS, water temperature) from a "
        "1 m x 1 m x 1 m pond (70 cm water column) with a Nutrient Film Technique (NFT) "
        "hydroponic system, red tilapia. 118,286 rows, Jan-Mar 2023, ESP8266 IoT sensors."
    ),
    "methodology": (
        "IoT sensors (ESP8266 microcontroller) recorded pH (PH-4502C), TDS (DFROBOT) and "
        "water temperature (DS18B20) on a 1 m³ aquaponic pond every ~30 minutes from "
        "January to March 2023."
    ),
    "collection_start": "2023-01-26",
    "collection_end": "2023-03-24",
    "published_date": "2023-03-24",
    "row_count": 118286,
    "parameter_names": ["water_pH", "TDS", "water_temp"],
    "species": ["Oreochromis niloticus (red tilapia)"],
    "authors": ["Boby Siswanto"],
    "institution": "Bina Nusantara University",
    "source_url": "https://data.mendeley.com/datasets/yd36bx6f8f/2",
    "file_urls": [
        "https://data.mendeley.com/public-files/datasets/yd36bx6f8f/files/53cca9ef-d980-46f1-bd0a-29c37296fcf8/file_downloaded",
        "https://data.mendeley.com/public-files/datasets/yd36bx6f8f/files/bba672a4-a016-42e1-ba60-bc2381d76187/file_downloaded",
    ],
    "raw_files": ["pond_iot_2023.csv"],
    "data_category": DATASET_CATEGORY_AQUAPONIC,
}

POND_NAME = "Bandung Aquaponic Pond"


def main() -> None:
    df = pd.read_csv(RAW_FILE)
    print(f"Indonesia: {df.shape[0]} rows x {df.shape[1]} cols", flush=True)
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
            location="Bandung, Indonesia",
            latitude=LAT,
            longitude=LNG,
            species="Oreochromis niloticus (red tilapia)",
        )
        loc = upsert_location(
            db, dataset,
            name=POND_NAME,
            original_id=POND_NAME,
            location_type="POND",
            region="Bandung, Indonesia",
            latitude=LAT,
            longitude=LNG,
            area_ha=0.0001,  # 1 m²
            description="1 m³ aquaponic pond with NFT hydroponics.",
        )

        observations = []
        params = [("water_pH", "ph", ""), ("TDS", "tds", "ppm"), ("water_temp", "temperature", "C")]
        n = len(df)
        for idx in range(n):
            row = df.iloc[idx]
            ts = parse_datetime(row.get("created_date"), formats=("%m/%d/%Y %H:%M", "%m/%d/%Y %H:%M:%S"))
            src_row = str(row.get("id", idx + 1))
            for col, param, unit in params:
                observations.append(
                    TelemetryObservation(
                        dataset_id=dataset.id,
                        location_id=loc.id,
                        pond_id=pond.id,
                        observed_at=ts,
                        parameter=param,
                        source_row_id=src_row,
                        **normalize_value_flag(param, row.get(col), unit),
                    )
                )
        bulk_insert(db, observations)
        db.commit()
        print(f"Imported {len(observations)} telemetry observations for Indonesia.", flush=True)
    finally:
        db.close()


if __name__ == "__main__":
    main()
