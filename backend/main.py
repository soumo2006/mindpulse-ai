from __future__ import annotations

import json
import logging
import os
import pickle
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Literal

import pandas as pd
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field, model_validator

from backend.Depression_Suggestion import stream_suggestion


ROOT_DIR = Path(__file__).resolve().parent.parent
MODEL_PATH = ROOT_DIR / "burnout_pipeline.pkl"
load_dotenv(ROOT_DIR / ".env")

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


Degree = Literal[
    "B.Arch", "B.Com", "B.Ed", "B.Pharm", "B.Tech", "BA", "BBA", "BCA", "BE",
    "BHM", "BSc", "Class 12", "LLB", "LLM", "M.Com", "M.Ed", "M.Pharm",
    "M.Tech", "MA", "MBA", "MBBS", "MCA", "MD", "ME", "MHM", "MSc", "Others", "PhD",
]
Profession = Literal[
    "Architect", "Chef", "Civil Engineer", "Content Writer", "Digital Marketer",
    "Doctor", "Educational Consultant", "Entrepreneur", "Lawyer", "Manager",
    "Pharmacist", "Student", "Teacher", "UX/UI Designer",
]
SleepDuration = Literal[
    "Less than 5 hours", "5-6 hours", "7-8 hours", "More than 8 hours", "Others",
]
DietaryHabits = Literal["Healthy", "Moderate", "Unhealthy", "Others"]
Gender = Literal["Female", "Male", "Another identity", "Prefer not to say"]
SensitiveAnswer = Literal["Yes", "No", "Prefer not to say"]


class PredictionInput(BaseModel):
    age: int = Field(ge=16, le=100)
    degree: Degree
    profession: Profession
    academic_pressure: int = Field(ge=0, le=5)
    work_pressure: int = Field(ge=0, le=5)
    cgpa: float = Field(ge=0, le=10, allow_inf_nan=False)
    financial_stress: int = Field(ge=1, le=5)
    work_study_hours: float = Field(ge=0, le=16, allow_inf_nan=False)
    study_satisfaction: int = Field(ge=0, le=5)
    job_satisfaction: int = Field(ge=0, le=5)
    sleep_duration: SleepDuration
    dietary_habits: DietaryHabits
    gender: Gender
    suicidal_thoughts: SensitiveAnswer
    family_history_mental_illness: SensitiveAnswer

    @model_validator(mode="after")
    def validate_role_specific_inputs(self) -> "PredictionInput":
        if self.profession == "Student":
            if self.academic_pressure == 0 or self.study_satisfaction == 0:
                raise ValueError("Students must provide academic pressure and study satisfaction.")
            if self.work_pressure != 0 or self.job_satisfaction != 0:
                raise ValueError("Work pressure and job satisfaction must be zero for students.")
        else:
            if self.work_pressure == 0 or self.job_satisfaction == 0:
                raise ValueError("Professionals must provide work pressure and job satisfaction.")
            if self.academic_pressure != 0 or self.study_satisfaction != 0 or self.cgpa != 0:
                raise ValueError("Academic pressure, CGPA, and study satisfaction must be zero for non-students.")
        return self


def build_model_features(payload: PredictionInput, feature_columns: list[str]) -> pd.DataFrame:
    record = pd.DataFrame(
        [
            {
                "Age": payload.age,
                "Degree": payload.degree,
                "Profession": payload.profession,
                "Academic Pressure": payload.academic_pressure,
                "Work Pressure": payload.work_pressure,
                "CGPA": payload.cgpa,
                "Financial Stress": payload.financial_stress,
                "Work/Study Hours": payload.work_study_hours,
                "Study Satisfaction": payload.study_satisfaction,
                "Job Satisfaction": payload.job_satisfaction,
                "Sleep Duration": payload.sleep_duration,
                "Dietary Habits": payload.dietary_habits,
                "Gender": payload.gender,
                "Have you ever had suicidal thoughts ?": payload.suicidal_thoughts,
                "Family History of Mental Illness": payload.family_history_mental_illness,
            }
        ]
    )
    return pd.get_dummies(record).reindex(columns=feature_columns, fill_value=0)


@asynccontextmanager
async def lifespan(app: FastAPI):
    if not MODEL_PATH.is_file():
        raise RuntimeError(f"Burnout model not found: {MODEL_PATH}")
    try:
        with MODEL_PATH.open("rb") as model_file:
            artifact = pickle.load(model_file)
    except Exception as exc:
        raise RuntimeError(f"Could not load burnout model at {MODEL_PATH}: {exc}") from exc

    if not isinstance(artifact, dict) or "model" not in artifact or "feature_columns" not in artifact:
        raise RuntimeError("The model artifact must contain 'model' and 'feature_columns'.")
    app.state.model = artifact["model"]
    app.state.feature_columns = artifact["feature_columns"]
    app.state.scaler = artifact.get("scaler")
    yield


app = FastAPI(title="MindPulse AI API", version="1.0.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health() -> dict[str, bool | str]:
    return {
        "status": "ok",
        "model_ready": hasattr(app.state, "model"),
        "groq_configured": bool(os.getenv("GROQ_API_KEY")),
    }


@app.post("/predict-stream")
def predict_stream(payload: PredictionInput) -> StreamingResponse:
    try:
        aligned = build_model_features(payload, app.state.feature_columns)

        if app.state.scaler is not None:
            aligned = app.state.scaler.transform(aligned)
        probability = float(app.state.model.predict_proba(aligned)[0][1])
    except Exception as exc:
        logger.exception("Burnout prediction failed")
        raise HTTPException(status_code=500, detail="Burnout prediction is temporarily unavailable.") from exc
    risk_level: Literal["Low", "Moderate", "High"] = (
        "High" if probability > 0.70 else "Moderate" if probability >= 0.35 else "Low"
    )

    def event_stream():
        metadata = {"type": "meta", "probability": probability, "risk_level": risk_level}
        yield f"data: {json.dumps(metadata)}\n\n"
        try:
            for content in stream_suggestion(
                age=payload.age,
                degree=payload.degree,
                profession=payload.profession,
                probability=probability,
                academic_pressure=payload.academic_pressure,
                work_pressure=payload.work_pressure,
                cgpa=payload.cgpa,
                financial_stress=payload.financial_stress,
                work_study_hours=payload.work_study_hours,
                study_satisfaction=payload.study_satisfaction,
                job_satisfaction=payload.job_satisfaction,
                sleep_duration=payload.sleep_duration,
                dietary_habits=payload.dietary_habits,
            ):
                yield f"data: {json.dumps({'type': 'token', 'content': content})}\n\n"
        except Exception:
            logger.exception("Groq wellness-plan stream failed")
            yield f"data: {json.dumps({'type': 'error', 'content': 'The AI wellness plan could not be generated. Please try again.'})}\n\n"
        yield "data: [DONE]\n\n"

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )
