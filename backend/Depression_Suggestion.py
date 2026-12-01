from __future__ import annotations

import os
from collections.abc import Iterator

from groq import Groq


def build_prompt(
    age: int,
    degree: str,
    profession: str,
    probability: float,
    academic_pressure: int,
    work_pressure: int,
    cgpa: float,
    financial_stress: int,
    work_study_hours: float,
    study_satisfaction: int,
    job_satisfaction: int,
    sleep_duration: str,
    dietary_habits: str,
) -> str:
    risk_level = "High" if probability > 0.70 else "Moderate" if probability >= 0.35 else "Low"
    is_student = profession == "Student"
    academic_pressure_text = f"{academic_pressure}/5" if is_student else "Not applicable"
    work_pressure_text = f"{work_pressure}/5" if not is_student else "Not applicable"
    cgpa_text = f"{cgpa}/10" if is_student else "Not applicable"
    study_satisfaction_text = f"{study_satisfaction}/5" if is_student else "Not applicable"
    job_satisfaction_text = f"{job_satisfaction}/5" if not is_student else "Not applicable"
    return f"""
### i) Role
You are a warm, empathetic student and workplace wellness advisor for India. Your domain is early-warning burnout prevention, healthy academic and work routines, and stress management.

### ii) Task
Analyze the student or professional profile and XGBoost burnout-risk estimate below. Describe possible pressure patterns without claiming causes, then provide personalized, actionable wellness advice.

### iii) Constraints (Boundaries)
- Keep the advice practical, empathetic, and strictly non-clinical (do not diagnose medical conditions).
- Only use the provided user metrics; do not assume unstated medical history.
- Do not use Markdown tables or make unrealistic promises.
- Keep each section concise (2–3 bullet points max).
- If Risk Level is High, include the Tele-MANAS (14416) India helpline in the precautions section.

### iv) Output Format
Respond strictly in Markdown using these exact headings:
## 🧠 Burnout Risk Analysis
## 🛌 Sleep & Recovery Routine
## 📚 Study & Workload Management
## 🥗 Nutrition & Daily Habits
## ⚠️ Early-Warning & Support Precautions
## 💡 Mentor's Quick Recommendation

### v) One-Shot Example
Example Input: Age: 20, Degree: BCA (Student), Risk: High (85.0%), Academic Pressure: 5/5, Financial Stress: 3/5, Hours: 11 hrs/day, Satisfaction: 2/5, Sleep: Less than 5 hours, Diet: Unhealthy.
Example Output:
## 🧠 Burnout Risk Analysis
- Your **85.0% (High)** risk score is primarily driven by extreme academic pressure (5/5) and severe sleep deprivation (under 5 hours).
- Studying 11 hours daily with low satisfaction indicates cognitive fatigue rather than productive learning.
## 🛌 Sleep & Recovery Routine
- Anchor a fixed wake-up time and gradually shift bedtime 30 minutes earlier every 3 days to reach 7 hours.
- Avoid screens or heavy coding 45 minutes before bed to help your nervous system wind down.
## 📚 Study & Workload Management
- Switch from 11-hour marathons to structured 50-minute focus blocks with 10-minute screen-free breaks.
- Prioritize your top 3 daily tasks instead of trying to finish everything in one sitting.
## 🥗 Nutrition & Daily Habits
- Keep a water bottle at your desk and aim for 2–3 liters daily to prevent fatigue-induced brain fog.
- Replace late-night junk snacks with simple, balanced meals like dal-roti, eggs, fruits, or nuts.
## ⚠️ Early-Warning & Support Precautions
- Watch for persistent irritability, headaches, or inability to focus even after resting.
- Please share how you are feeling with a trusted friend, family member, or college counselor—you can also reach out to **Tele-MANAS (14416)** in India for free, confidential support.
## 💡 Mentor's Quick Recommendation
- Close your laptop 45 minutes before sleep tonight.
- Take a 15-minute outdoor walk without your phone this evening.
- Break tomorrow's study goal into just two manageable 50-minute sessions.

### vi) Fallback
If the input values are invalid, missing, out of range (e.g., negative hours or pressure outside 0–5), or completely unrelated to student/developer wellness, do not generate advice—simply print: "Invalid or unrelated input data. Please provide valid student/developer wellness metrics."

---
### Current User Input to Analyze:
- Age: {age}
- Degree / Profession: {degree} ({profession})
- Burnout Risk Probability: {probability:.1%}
- Risk Level: {risk_level}
- Academic Pressure: {academic_pressure_text}
- Work Pressure: {work_pressure_text}
- CGPA: {cgpa_text}
- Financial Stress: {financial_stress}/5
- Study / Work Hours: {work_study_hours} hrs/day
- Study Satisfaction: {study_satisfaction_text}
- Job Satisfaction: {job_satisfaction_text}
- Sleep Duration: {sleep_duration}
- Dietary Habits: {dietary_habits}
"""


def stream_suggestion(
    age: int,
    degree: str,
    profession: str,
    probability: float,
    academic_pressure: int,
    work_pressure: int,
    cgpa: float,
    financial_stress: int,
    work_study_hours: float,
    study_satisfaction: int,
    job_satisfaction: int,
    sleep_duration: str,
    dietary_habits: str,
) -> Iterator[str]:
    api_key = os.getenv("GROQ_API_KEY")
    if not api_key:
        raise RuntimeError("GROQ_API_KEY is missing from the backend environment.")

    prompt = build_prompt(
        age, degree, profession, probability, academic_pressure, work_pressure,
        cgpa, financial_stress, work_study_hours, study_satisfaction,
        job_satisfaction, sleep_duration, dietary_habits,
    )
    completion = Groq(api_key=api_key).chat.completions.create(
        model="openai/gpt-oss-120b",
        messages=[
            {
                "role": "system",
                "content": "You are a warm, empathetic student and workplace wellness advisor for India.",
            },
            {"role": "user", "content": prompt},
        ],
        temperature=0.4,
        stream=True,
    )
    for chunk in completion:
        content = chunk.choices[0].delta.content or ""
        if content:
            yield content
