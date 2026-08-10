from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from api.core.database import get_db
from api.schemas.dataset import (
    DatasetDetailOut,
    DatasetListOut,
    GlobalAnalyticsOut,
    MapLocationOut,
)
from api.services import dataset_service

router = APIRouter(prefix="/datasets", tags=["Datasets"])


@router.get("/", response_model=DatasetListOut)
def list_datasets(db: Session = Depends(get_db)):
    """Verified public research datasets with real observation counts."""
    return dataset_service.list_datasets(db)


@router.get("/map-locations", response_model=list[MapLocationOut])
def map_locations(db: Session = Depends(get_db)):
    """Locations with real published coordinates (never fabricated GPS)."""
    return dataset_service.map_locations(db)


@router.get("/global-analytics", response_model=GlobalAnalyticsOut)
def global_analytics(db: Session = Depends(get_db)):
    """Global research KPIs computed live from the database."""
    return dataset_service.global_analytics(db)


@router.get("/{dataset_id}", response_model=DatasetDetailOut)
def get_dataset(dataset_id: str, db: Session = Depends(get_db)):
    ds = dataset_service.get_dataset(db, dataset_id)
    if ds is None:
        raise HTTPException(status_code=404, detail="Dataset not found")
    return ds
