import os
from dotenv import load_dotenv
from groq import Groq

load_dotenv()
my_api_key = os.getenv("GROQ_API_KEY")
client = Groq(api_key=my_api_key)


def get_ai_suggestion(
    age,
    degree,
    profession,
    probability,
    academic_pressure,
    financial_stress,
    work_study_hours,
    study_satisfaction,
    sleep_duration,
    dietary_habits,
):
    if probability > 0.70:
        risk_level = "High"
    elif probability >= 0.35:
        risk_level = "Moderate"
    else:
        risk_level = "Low"

    prompt = f"""
### i) Role
You are a warm, empathetic student and developer wellness advisor for India. Your domain is early-warning burnout prevention, healthy academic routines, and stress management.

### ii) Task
Analyze the student/developer profile and XGBoost ML burnout risk prediction below, identify their primary stress triggers, and generate personalized, actionable wellness advice.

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
- Academic Pressure: {academic_pressure}/5
- Financial Stress: {financial_stress}/5
- Study / Work Hours: {work_study_hours} hrs/day
- Study Satisfaction: {study_satisfaction}/5
- Sleep Duration: {sleep_duration}
- Dietary Habits: {dietary_habits}
"""

    completion = client.chat.completions.create(
        model="openai/gpt-oss-120b",
        messages=[
            {
                "role": "system",
                "content": "You are a warm, empathetic student and developer wellness advisor for India.",
            },
            {
                "role": "user",
                "content": prompt,
            },
        ],
        temperature=0.4,
        stream=True,
    )

    full_text = ""
    for chunk in completion:
        content = chunk.choices[0].delta.content or ""
        print(content, end="", flush=True)
        full_text += content
    print()
    return full_text


if __name__ == "__main__":
    get_ai_suggestion(
        age=21,
        degree="B.Tech",
        profession="Student",
        probability=0.88,
        academic_pressure=5,
        financial_stress=4,
        work_study_hours=10,
        study_satisfaction=2,
        sleep_duration="Less than 5 hours",
        dietary_habits="Unhealthy",
    )