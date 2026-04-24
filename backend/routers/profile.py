from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, model_validator
from typing import Literal

import backend.db as db

router = APIRouter(prefix="/api/profile", tags=["profile"])

VALID_HEATING = {"gas", "district_heat", "heat_pump", "electric"}
VALID_COMMUTE = {"car", "transit", "bike", "walk"}
VALID_VEHICLE = {"ice", "hybrid", "ev"}


class ProfileUpdate(BaseModel):
    persons: int | None = None
    apartment_m2: float | None = None
    heating_type: str | None = None
    commute_mode: str | None = None
    commute_km_per_day: float | None = None
    commute_days_per_week: int | None = None
    vehicle_type: str | None = None
    wfh_days_per_week: int | None = None

    @model_validator(mode="after")
    def validate_constraints(self):
        if self.heating_type is not None and self.heating_type not in VALID_HEATING:
            raise ValueError(f"heating_type must be one of {sorted(VALID_HEATING)}")
        if self.commute_mode is not None and self.commute_mode not in VALID_COMMUTE:
            raise ValueError(f"commute_mode must be one of {sorted(VALID_COMMUTE)}")
        if self.vehicle_type is not None and self.vehicle_type not in VALID_VEHICLE:
            raise ValueError(f"vehicle_type must be one of {sorted(VALID_VEHICLE)}")
        if self.commute_mode == "car" and self.vehicle_type is None:
            raise ValueError("vehicle_type is required when commute_mode is 'car'")
        commute = self.commute_days_per_week
        wfh = self.wfh_days_per_week
        if commute is not None and wfh is not None and wfh > commute:
            raise ValueError("wfh_days_per_week cannot exceed commute_days_per_week")
        return self


@router.get("")
def get_profile():
    profile = db.get_profile()
    if profile is None:
        raise HTTPException(status_code=500, detail="profile not initialised")
    return profile


@router.put("")
def put_profile(body: ProfileUpdate):
    fields = body.model_dump(exclude_none=True)

    # If we're setting commute_mode=car, also check the current stored vehicle_type
    if "commute_mode" in fields and fields["commute_mode"] == "car":
        current = db.get_profile() or {}
        effective_vehicle = fields.get("vehicle_type") or current.get("vehicle_type")
        if not effective_vehicle:
            raise HTTPException(status_code=422, detail="vehicle_type is required when commute_mode is 'car'")

    # If we're setting wfh days without commute days, check against stored commute days
    if "wfh_days_per_week" in fields and "commute_days_per_week" not in fields:
        current = db.get_profile() or {}
        stored_commute = current.get("commute_days_per_week", 5)
        if fields["wfh_days_per_week"] > stored_commute:
            raise HTTPException(status_code=422,
                                detail="wfh_days_per_week cannot exceed commute_days_per_week")

    return db.upsert_profile("default", fields)
