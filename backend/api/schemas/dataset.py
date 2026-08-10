from datetime import date, datetime

from pydantic import BaseModel, ConfigDict


class DataSourceOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    kind: str
    url: str
    description: str | None


class DatasetCounts(BaseModel):
    telemetry: int
    fish: int
    environmental: int
    locations: int
    ponds: int
    total: int


class DatasetSummaryOut(BaseModel):
    id: str
    slug: str
    name: str
    original_name: str | None
    data_source: DataSourceOut
    doi: str | None
    version: str | None
    license: str | None
    license_url: str | None
    country_code: str
    country_name: str
    region: str | None
    description: str | None
    data_category: str
    verification_status: str
    verified_by: str | None
    verified_at: datetime | None
    source_url: str | None
    collection_start: date | None
    collection_end: date | None
    published_date: date | None
    row_count: int | None
    parameter_names: list | None
    species: list | None
    authors: list | None
    institution: str | None
    counts: DatasetCounts


class DatasetListOut(BaseModel):
    datasets: list[DatasetSummaryOut]
    total: int


class ParameterStat(BaseModel):
    parameter: str
    unit: str
    observations: int
    min: float | None
    max: float | None
    mean: float | None


class DatasetDetailOut(DatasetSummaryOut):
    methodology: str | None
    file_urls: list | None
    raw_files: list | None
    created_at: datetime | None
    observation_period: dict | None
    quality: dict | None
    parameter_stats: list[ParameterStat]
    fish_species: list[dict] | None


class MapLocationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    dataset_id: str
    dataset_slug: str
    dataset_name: str
    country_code: str
    country_name: str
    region: str | None
    location_type: str
    latitude: float
    longitude: float
    area_ha: float | None


class CountrySummary(BaseModel):
    country_code: str
    country_name: str
    datasets: int
    locations: int
    telemetry: int
    fish: int
    environmental: int


class CategorySummary(BaseModel):
    category: str
    datasets: int
    locations: int
    observations: int


class GlobalAnalyticsOut(BaseModel):
    total_datasets: int
    total_locations: int
    total_ponds: int
    total_observations: int
    telemetry: int
    fish: int
    environmental: int
    observation_period: dict | None
    by_country: list[CountrySummary]
    by_category: list[CategorySummary]
    top_species: list[dict]
