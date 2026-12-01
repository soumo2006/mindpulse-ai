<div align="center">

<img src="frontend/public/mindpulse-mark.svg" width="110" alt="MindPulse AI logo">

# MindPulse AI

### A thoughtful burnout-risk radar for students and professionals

MindPulse AI combines a machine-learning risk estimate with warm, actionable wellness guidance—streamed directly into a polished React interface.

[![FastAPI](https://img.shields.io/badge/FastAPI-0.116+-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=111827)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![XGBoost](https://img.shields.io/badge/XGBoost-2.1.4-EC6C00)](https://xgboost.readthedocs.io/)
[![Groq](https://img.shields.io/badge/Groq-GPT--OSS--120B-F55036)](https://groq.com/)

**[Overview](#-overview) · [Features](#-features) · [Quick Start](#-quick-start) · [API](#-api) · [Architecture](#-architecture) · [Privacy](#-privacy) · [Disclaimer](#-disclaimer)**

</div>

---

## ✨ Overview

MindPulse AI turns a short wellbeing check-in into a personal, easy-to-understand report:

1. **Assess** profile, role-specific academic or work factors, lifestyle, and optional personal context.
2. **Predict** a burnout probability using a serialized XGBoost pipeline.
3. **Explain** the result as a **Low**, **Moderate**, or **High** risk signal.
4. **Guide** the user through an AI-generated wellness plan delivered with real-time streaming.

The experience is designed for reflection, not diagnosis. Every result includes clear language, practical next steps, and India-specific support resources.

## 🚀 Features

- **Role-aware assessment** — students see academic pressure, CGPA, and study satisfaction; professionals see work pressure and job satisfaction
- **Model-aligned inputs** for all features expected by the bundled XGBoost artifact
- **Optional sensitive inputs** for gender, suicidal-thought history, and family mental-health history, with “Prefer not to say” treated as unknown
- **Three-level risk display** — Low, Moderate, or High
- **Streaming AI guidance** powered by Groq's `openai/gpt-oss-120b` model
- **Instant report sections** for sleep, workload, nutrition, precautions, and quick recommendations
- **Saved reports library** stored locally in the browser
- **PDF and Markdown exports** for keeping or sharing a check-in
- **Light and dark themes** with a responsive desktop/mobile interface
- **Tele-MANAS support guidance** for users who need additional help
- **Sensitive-data safeguards** — optional sensitive answers are used only by the prediction API, not sent to Groq or stored in reports
- **One-click request API** with CORS support and Pydantic input validation
- **Health endpoint** for readiness monitoring

## 🖼️ Product Preview

> Add screenshots or a short demo GIF at `docs/screenshots/` and link them here. The current UI includes a calm assessment workspace, a live risk report, and a private local reports library.

<!-- Example:
<p align="center">
  <img src="docs/screenshots/dashboard.png" width="49%" alt="MindPulse dashboard">
  <img src="docs/screenshots/report.png" width="49%" alt="MindPulse report">
</p>
-->

## 🧱 Tech Stack

| Layer | Technology | Responsibility |
|---|---|---|
| Frontend | React 18, Vite, Tailwind CSS | Interactive assessment, themes, reports, exports |
| API | FastAPI, Pydantic | Validation, prediction endpoint, SSE streaming |
| ML | XGBoost, pandas, scikit-learn | Burnout probability estimation |
| AI guidance | Groq Python SDK | Personalized, streamed wellness recommendations |
| Storage | Browser `localStorage` | Private report history on the user's device |
| Deployment | Vercel + Render | Frontend and backend hosting configuration |

## 🏗️ Architecture

```mermaid
flowchart LR
    U[User] --> F[React + Vite UI]
    F -->|POST /predict-stream| A[FastAPI]
    A -->|Validate and encode inputs| P[Preprocessing]
    P -->|Feature vector| M[burnout_pipeline.pkl]
    M -->|Probability| A
    A -->|Groq prompt| G[Groq GPT-OSS-120B]
    G -->|SSE token stream| A
    A -->|Metadata + AI plan| F
    F -->|Save locally| L[(Browser localStorage)]
```

## ⚡ Quick Start

### Prerequisites

- Python 3.11+
- Node.js 18+
- A [Groq API key](https://console.groq.com/) for AI-generated recommendations

### 1. Clone the repository

```bash
git clone https://github.com/soumo2006/mindpulse-ai.git
cd mindpulse-ai
```

### 2. Configure the backend

Create a `.env` file in the repository root:

```env
GROQ_API_KEY=replace-with-your-groq-api-key
```

You can copy the supplied template:

```bash
copy .env.example .env
```

Create and activate a virtual environment:

```powershell
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r backend/requirements.txt
```

Start FastAPI:

```bash
uvicorn backend.main:app --reload
```

The API is available at `http://127.0.0.1:8000`. Interactive docs are served at `http://127.0.0.1:8000/docs`.

### 3. Configure and start the frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Vite typically serves the app at `http://localhost:5173`.

To point the UI at another API, set `VITE_API_URL` in `frontend/.env`:

```env
VITE_API_URL=http://127.0.0.1:8000
```

## 🔌 API

### `GET /health`

Checks API availability and whether required services are configured.

```bash
curl http://127.0.0.1:8000/health
```

### `POST /predict-stream`

Predicts burnout risk and streams a personalized Markdown wellness plan as Server-Sent Events.

```bash
curl -N http://127.0.0.1:8000/predict-stream \
  -H "Content-Type: application/json" \
  -d '{
    "age": 21,
    "degree": "B.Tech",
    "profession": "Student",
    "academic_pressure": 4,
    "work_pressure": 0,
    "cgpa": 8.2,
    "financial_stress": 3,
    "work_study_hours": 9,
    "study_satisfaction": 2,
    "job_satisfaction": 0,
    "sleep_duration": "5-6 hours",
    "dietary_habits": "Moderate",
    "gender": "Prefer not to say",
    "suicidal_thoughts": "Prefer not to say",
    "family_history_mental_illness": "Prefer not to say"
  }'
```

Example stream event:

```text
data: {"type":"meta","probability":0.62,"risk_level":"Moderate"}

data: {"type":"token","content":"## 🧠 Burnout Risk Analysis"}

data: [DONE]
```

## 📊 Prediction Inputs

| Field | Accepted values |
|---|---|
| `age` | Integer from 16 to 100 |
| `degree` | Degree categories including B.Tech, BCA, MBA, MSc, PhD, and Others |
| `profession` | Student, developer-adjacent roles, healthcare, education, business, and other supported professions |
| `academic_pressure` | 1–5 for students; `0` for non-students |
| `work_pressure` | 1–5 for non-students; `0` for students |
| `cgpa` | 0–10 for students; `0` for non-students |
| `financial_stress` | 1–5 |
| `work_study_hours` | 0–16 hours per day |
| `study_satisfaction` | 1–5 for students; `0` for non-students |
| `job_satisfaction` | 1–5 for non-students; `0` for students |
| `sleep_duration` | Less than 5 hours, 5–6 hours, 7–8 hours, More than 8 hours, or Others |
| `dietary_habits` | Healthy, Moderate, Unhealthy, or Others |
| `gender` | Female, Male, Another identity, or Prefer not to say; unrepresented choices are encoded as unknown |
| `suicidal_thoughts` | Yes, No, or Prefer not to say |
| `family_history_mental_illness` | Yes, No, or Prefer not to say |

For students, `academic_pressure`, `CGPA`, and `study_satisfaction` are used while work pressure and job satisfaction are set to zero. For other professions, work pressure and job satisfaction are used while student-only features are zeroed. The API validates this role-specific contract. Sensitive questions are optional; “Prefer not to say” is encoded as unknown (all category indicators unset), not as “No.” Sensitive answers are excluded from AI prompts and saved/downloaded reports.

Risk estimates are not guaranteed to be accurate or “perfect”; model performance depends on training data quality, representativeness, and validation.

## ☁️ Deployment

### Backend on Render

The included [`render.yaml`](render.yaml) defines:

- Python 3.11.11 runtime
- `uvicorn backend.main:app --host 0.0.0.0 --port $PORT`
- `/health` readiness check
- Secure `GROQ_API_KEY` environment variable

Set `GROQ_API_KEY` in the Render dashboard or service environment.

### Frontend on Vercel

Deploy `frontend/` with the Vite build configuration already included:

```text
Framework: Vite
Build command: npm run build
Output directory: dist
```

Set `VITE_API_URL` to the public FastAPI base URL, for example:

```env
VITE_API_URL=https://your-mindpulse-api.onrender.com
```

If `VITE_API_URL` is not set, production builds use `https://mindpulse-api.onrender.com` by default. Local development uses `http://127.0.0.1:8000`; keep the FastAPI backend running while using the app locally.

## 🔐 Privacy

- Assessment data is sent to the configured backend to generate a prediction and wellness response.
- Groq receives only the non-sensitive metrics used to create the personalized plan. Gender, suicidal-thought history, and family mental-health history are not sent to Groq.
- Saved reports are stored only in the user's browser.
- Sensitive answers are not included in local reports or report downloads.
- Users can delete saved reports from **My reports** or through browser storage controls.
- The app does not currently provide authentication or server-side report storage.

## ⚠️ Disclaimer

MindPulse AI is a **burnout-awareness tool**, not a diagnostic or medical system. Its predictions can help users notice stress patterns, but they must not replace professional mental-health or medical care.

If someone may be in immediate danger or needs urgent support, contact local emergency services or a qualified professional.

**India support:** Tele-MANAS is available at **14416**.

## 📁 Project Structure

```text
mindpulse-ai/
├── backend/
│   ├── main.py                  # FastAPI app, validation, prediction, SSE
│   └── Depression_Suggestion.py # Groq prompt and streaming client
├── frontend/
│   ├── public/                  # Logo and web manifest
│   └── src/
│       ├── main.jsx             # React application
│       └── style.css            # Application styling
├── burnout_pipeline.pkl         # Serialized prediction artifact
├── render.yaml                  # Render deployment configuration
├── .env.example                 # Backend environment template
└── Depression_Suggesion.py      # Training/reference script
```

## 🤝 Contributing

Contributions are welcome.

1. Fork the repository.
2. Create a feature branch: `git checkout -b feature/my-improvement`
3. Make the change and test both frontend and backend.
4. Commit with a clear message and open a Pull Request.

Before submitting UI changes, run:

```bash
cd frontend
npm run build
```

Before submitting API changes, run:

```bash
uvicorn backend.main:app --reload
curl http://127.0.0.1:8000/health
```

## 📄 License

No license has been added to this repository yet. Please contact the repository owner before reusing or distributing the project for commercial purposes.

---

<div align="center">

Built with care for students and professionals navigating the pressure to perform.

<a href="https://github.com/soumo2006/mindpulse-ai">View on GitHub</a>

</div>
