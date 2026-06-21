from fastapi import APIRouter
from pydantic import BaseModel
from api.services.model_service import predict_bloom

router = APIRouter()


class PondParameters(BaseModel):
    temperature: float
    ph: float
    do: float          # dissolved oxygen
    nitrate: float
    phosphate: float
    turbidity: float
    salinity: float


@router.post("/")
def predict(params: PondParameters):
    """
    Run AI bloom prediction on pond parameters.
    Returns bloom probability, risk classification, growth rate, and recommendations.
    """
    result = predict_bloom(params.dict())
    return result


@router.get("/demo")
def demo_predict():
    """Return a demo prediction with sample data."""
    sample = {
        "temperature": 28.5,
        "ph": 7.8,
        "do": 5.2,
        "nitrate": 2.1,
        "phosphate": 0.35,
        "turbidity": 18.0,
        "salinity": 15.0,
    }
    return predict_bloom(sample)
