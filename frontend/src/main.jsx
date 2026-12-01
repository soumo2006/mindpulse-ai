import React, { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import ReactMarkdown from "react-markdown";
import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Brain,
  BookOpen,
  Check,
  ClipboardCheck,
  ChevronDown,
  CircleHelp,
  Clock3,
  Code2,
  Copy,
  Download,
  ExternalLink,
  FileText,
  HeartHandshake,
  Home,
  Moon,
  Phone,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Waves,
  Zap,
} from "lucide-react";
import "./style.css";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL
  || (import.meta.env.PROD ? "https://mindpulse-api.onrender.com" : "http://127.0.0.1:8000")
).replace(/\/+$/, "");

function getApiConnectionError(error) {
  if (error instanceof TypeError && /fetch/i.test(error.message)) {
    return `Could not connect to the MindPulse API at ${API_BASE_URL}. For local development, start the backend with "uvicorn backend.main:app --reload".`;
  }
  return error instanceof Error ? error.message : "The wellness API request failed. Please try again.";
}

const initialForm = {
  age: 21,
  degree: "B.Tech",
  profession: "Student",
  academic_pressure: 3,
  work_pressure: 0,
  cgpa: "",
  financial_stress: 3,
  work_study_hours: 7,
  study_satisfaction: 3,
  job_satisfaction: 0,
  sleep_duration: "7-8 hours",
  dietary_habits: "Moderate",
  gender: "Prefer not to say",
  suicidal_thoughts: "Prefer not to say",
  family_history_mental_illness: "Prefer not to say",
};

const degrees = [
  "B.Arch", "B.Com", "B.Ed", "B.Pharm", "B.Tech", "BA", "BBA", "BCA", "BE",
  "BHM", "BSc", "Class 12", "LLB", "LLM", "M.Com", "M.Ed", "M.Pharm",
  "M.Tech", "MA", "MBA", "MBBS", "MCA", "MD", "ME", "MHM", "MSc", "Others", "PhD",
];
const professions = [
  "Architect", "Chef", "Civil Engineer", "Content Writer", "Digital Marketer",
  "Doctor", "Educational Consultant", "Entrepreneur", "Lawyer", "Manager",
  "Pharmacist", "Student", "Teacher", "UX/UI Designer",
];
const sleepOptions = [
  "Less than 5 hours", "5-6 hours", "7-8 hours", "More than 8 hours", "Others",
];
const dietOptions = ["Healthy", "Moderate", "Unhealthy", "Others"];
const genderOptions = ["Prefer not to say", "Female", "Male", "Another identity"];
const sensitiveAnswerOptions = ["Prefer not to say", "Yes", "No"];
const sections = [
  "Burnout Risk Analysis",
  "Sleep & Recovery Routine",
  "Study & Workload Management",
  "Nutrition & Daily Habits",
  "Early-Warning & Support Precautions",
  "Mentor's Quick Recommendation",
];
const REPORTS_STORAGE_KEY = "mindpulse.saved-reports.v1";
const researchSource = "https://pmc.ncbi.nlm.nih.gov/articles/PMC5419008/";

function readSavedReports() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(REPORTS_STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function makeReportFilename(report) {
  const date = new Date(report.createdAt).toISOString().slice(0, 10);
  return `mindpulse-wellness-report-${date}`;
}

function downloadReportText(report) {
  const metrics = report.metrics;
  const content = [
    "MINDPULSE AI — PERSONAL WELLNESS REPORT",
    `Created: ${new Date(report.createdAt).toLocaleString()}`,
    `Risk signal: ${report.riskLevel} (${Math.round(report.probability * 100)}%)`,
    `Profile: age ${report.profile.age}, ${report.profile.degree}, ${report.profile.profession}`,
    ...(metrics ? [
      ...(metrics.academic_pressure > 0 ? [`Academic pressure: ${metrics.academic_pressure}/5`] : []),
      ...(metrics.work_pressure > 0 ? [`Work pressure: ${metrics.work_pressure}/5`] : []),
      ...(metrics.profession === "Student" ? [`CGPA: ${metrics.cgpa}/10`] : []),
      `Financial stress: ${metrics.financial_stress}/5`,
      `Work / study hours: ${metrics.work_study_hours} hrs/day`,
      ...(metrics.study_satisfaction > 0 ? [`Study satisfaction: ${metrics.study_satisfaction}/5`] : []),
      ...(metrics.job_satisfaction > 0 ? [`Job satisfaction: ${metrics.job_satisfaction}/5`] : []),
      `Sleep: ${metrics.sleep_duration}`,
      `Dietary habits: ${metrics.dietary_habits}`,
    ] : []),
    "",
    "This is a burnout-awareness estimate, not a medical diagnosis.",
    "",
    report.markdown,
  ].join("\n");
  const link = document.createElement("a");
  const objectUrl = URL.createObjectURL(new Blob([content], { type: "text/markdown;charset=utf-8" }));
  link.href = objectUrl;
  link.download = `${makeReportFilename(report)}.md`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

async function downloadReportPdf(report) {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 18;
  const lineWidth = pageWidth - margin * 2;
  let y = 22;
  pdf.setFillColor(11, 17, 32);
  pdf.rect(0, 0, pageWidth, 49, "F");
  pdf.setTextColor(110, 231, 183);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(10);
  pdf.text("MINDPULSE AI  /  YOUR PERSONAL WELLNESS RADAR", margin, y);
  y += 12;
  pdf.setTextColor(245, 248, 255);
  pdf.setFontSize(21);
  pdf.text("Your wellness report", margin, y);
  y += 9;
  pdf.setTextColor(187, 199, 217);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  pdf.text(`${new Date(report.createdAt).toLocaleString()}  ·  ${report.riskLevel} signal  ·  ${Math.round(report.probability * 100)}%`, margin, y);
  y = 62;

  const writeParagraph = (text, { size = 10, color = [68, 80, 99], bold = false, gap = 4 } = {}) => {
    pdf.setFont("helvetica", bold ? "bold" : "normal");
    pdf.setFontSize(size);
    pdf.setTextColor(...color);
    const lines = pdf.splitTextToSize(text, lineWidth);
    for (const line of lines) {
      if (y > pageHeight - 22) {
        pdf.addPage();
        y = 22;
      }
      pdf.text(line, margin, y);
      y += size * 0.48;
    }
    y += gap;
  };

  const riskColor = report.riskLevel === "High" ? [190, 55, 78] : report.riskLevel === "Moderate" ? [176, 112, 25] : [24, 132, 93];
  writeParagraph(`${report.profile.degree} · ${report.profile.profession} · Age ${report.profile.age}`, { size: 10, bold: true, color: [35, 48, 69], gap: 2 });
  if (report.metrics) {
    const metrics = report.metrics;
    const visibleMetrics = [
      metrics.academic_pressure > 0 && `Academic pressure ${metrics.academic_pressure}/5`,
      metrics.work_pressure > 0 && `Work pressure ${metrics.work_pressure}/5`,
      metrics.profession === "Student" && `CGPA ${metrics.cgpa}/10`,
      `Financial stress ${metrics.financial_stress}/5`,
      `Work/study ${metrics.work_study_hours} hrs/day`,
      metrics.study_satisfaction > 0 && `Study satisfaction ${metrics.study_satisfaction}/5`,
      metrics.job_satisfaction > 0 && `Job satisfaction ${metrics.job_satisfaction}/5`,
      `Sleep ${metrics.sleep_duration}`,
      `Diet ${metrics.dietary_habits}`,
    ].filter(Boolean);
    writeParagraph(visibleMetrics.join("  ·  "), { size: 8, color: [95, 106, 123], gap: 5 });
  }
  writeParagraph(`Estimated burnout risk: ${report.riskLevel} (${Math.round(report.probability * 100)}%). This score is a wellbeing awareness signal, not a diagnosis.`, { size: 10, bold: true, color: riskColor, gap: 8 });

  const content = getSections(report.markdown);
  for (const section of content) {
    writeParagraph(section.title.replace(/^[^\w']+\s*/, ""), { size: 12, bold: true, color: [20, 42, 59], gap: 2 });
    const body = section.body
      .replace(/\*\*(.*?)\*\*/g, "$1")
      .replace(/^\s*[-*]\s+/gm, "• ")
      .trim();
    if (body) writeParagraph(body, { size: 9, color: [67, 78, 96], gap: 5 });
  }
  writeParagraph("Support in India: Tele-MANAS 14416. This app does not replace professional support.", { size: 9, color: [58, 93, 82], gap: 2 });
  pdf.save(`${makeReportFilename(report)}.pdf`);
}

function MindPulseLogo({ className = "" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 48 48"
      fill="none"
      role="img"
      aria-label="MindPulse"
    >
      <defs>
        <linearGradient id="mindpulse-tile" x1="5" y1="4" x2="44" y2="46" gradientUnits="userSpaceOnUse">
          <stop stopColor="#153D3A" />
          <stop offset="1" stopColor="#24274B" />
        </linearGradient>
        <linearGradient id="mindpulse-stroke" x1="9" y1="15" x2="39" y2="34" gradientUnits="userSpaceOnUse">
          <stop stopColor="#A7F3D0" />
          <stop offset=".54" stopColor="#5EE0AE" />
          <stop offset="1" stopColor="#A5B4FC" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="44" height="44" rx="15" fill="url(#mindpulse-tile)" />
      <rect x="2.75" y="2.75" width="42.5" height="42.5" rx="14.25" stroke="white" strokeOpacity=".13" strokeWidth="1.5" />
      <path d="M9.5 25h7l4-8 6.5 15 4.5-9h7" stroke="url(#mindpulse-stroke)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M31.3 13.2c2.8-3.1 6.8-2.7 8.5-2.1-.1 3.1-1.6 6.7-5.7 7.5-1.3.2-2.5 0-3.4-.7" stroke="#A7F3D0" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M30.8 18.1c1.3-1.3 2.8-2.3 4.7-3" stroke="#A7F3D0" strokeWidth="1.35" strokeLinecap="round" />
    </svg>
  );
}

function RangeField({ label, value, min, max, onChange, suffix = "/ 5", tone = "mint" }) {
  const percent = ((value - min) / (max - min)) * 100;
  const descriptor = label === "Work / study hours"
    ? value >= 12 ? "Long day" : value >= 8 ? "Steady pace" : "Balanced"
    : value >= 4 ? "Elevated" : value <= 2 ? "Gentle" : "Moderate";
  return (
    <div className={`range-field range-${tone}`}>
      <div className="range-top">
        <label>{label}</label>
        <span className="range-value">{value}<small>{suffix}</small></span>
      </div>
      <div className="range-track-wrap">
        <input
          aria-label={label}
          type="range"
          min={min}
          max={max}
          step={label === "Work / study hours" ? 0.5 : 1}
          value={value}
          style={{ "--range-progress": `${percent}%` }}
          onChange={(event) => onChange(Number(event.target.value))}
        />
      </div>
      <div className="range-foot"><span>{min} {suffix === "hrs" ? "hrs" : ""}</span><span>{descriptor}</span><span>{max} {suffix === "hrs" ? "hrs" : ""}</span></div>
    </div>
  );
}

function SelectField({ label, value, options, onChange }) {
  return (
    <label className="select-field">
      <span>{label}</span>
      <span className="select-control">
        <select value={value} onChange={(event) => onChange(event.target.value)}>
          {options.map((option) => <option key={option}>{option}</option>)}
        </select>
        <ChevronDown size={16} aria-hidden="true" />
      </span>
    </label>
  );
}

function RiskGauge({ probability, riskLevel }) {
  const radius = 72;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - (probability || 0));
  return (
    <div className={`gauge-wrap risk-${riskLevel?.toLowerCase() || "empty"}`}>
      <svg className="gauge" viewBox="0 0 180 180" role="img" aria-label={`Burnout risk ${Math.round((probability || 0) * 100)} percent`}>
        <circle className="gauge-track" cx="90" cy="90" r={radius} />
        <circle
          className="gauge-progress"
          cx="90"
          cy="90"
          r={radius}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="gauge-center">
        <span className="gauge-number">{probability == null ? "--" : `${Math.round(probability * 100)}%`}</span>
        <span className="gauge-caption">risk score</span>
      </div>
    </div>
  );
}

function getSections(markdown) {
  if (!markdown.trim()) return [];
  const chunks = markdown.split(/(?=^##\s)/m).filter(Boolean);
  return chunks.map((chunk, index) => {
    const [firstLine, ...body] = chunk.split("\n");
    const heading = firstLine.match(/^##\s+(.*)$/);
    return {
      title: heading?.[1] || `Wellness note ${index + 1}`,
      body: heading ? body.join("\n").trim() : chunk.trim(),
    };
  });
}

function App() {
  const [view, setView] = useState("home");
  const [form, setForm] = useState(initialForm);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isDark, setIsDark] = useState(true);
  const [engineStatus, setEngineStatus] = useState("checking");
  const [probability, setProbability] = useState(null);
  const [riskLevel, setRiskLevel] = useState(null);
  const [report, setReport] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [savedReports, setSavedReports] = useState(readSavedReports);
  const activeRequest = useRef(null);
  const parsedSections = useMemo(() => getSections(report), [report]);

  useEffect(() => {
    let active = true;
    const checkHealth = () => {
      fetch(`${API_BASE_URL}/health`)
        .then((response) => {
          if (!response.ok) throw new Error("Wellness API is unavailable.");
          return response.json();
        })
        .then((status) => {
          if (active) setEngineStatus(status.model_ready && status.groq_configured ? "ready" : "offline");
        })
        .catch(() => {
          if (active) setEngineStatus("offline");
        });
    };
    checkHealth();
    const intervalId = window.setInterval(checkHealth, 15000);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, []);

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const updateProfession = (profession) => setForm((current) => profession === "Student"
    ? {
      ...current,
      profession,
      work_pressure: 0,
      job_satisfaction: 0,
      academic_pressure: current.academic_pressure || 3,
      study_satisfaction: current.study_satisfaction || 3,
      cgpa: current.profession === "Student" ? current.cgpa : "",
    }
    : {
      ...current,
      profession,
      academic_pressure: 0,
      study_satisfaction: 0,
      cgpa: 0,
      work_pressure: current.work_pressure || 3,
      job_satisfaction: current.job_satisfaction || 3,
    });
  const reset = () => {
    activeRequest.current?.abort();
    activeRequest.current = null;
    setForm(initialForm);
    setProbability(null);
    setRiskLevel(null);
    setReport("");
    setError("");
    setIsAnalyzing(false);
    setView("assessment");
  };
  const highRiskDemo = () => {
    const demo = {
      ...initialForm,
      academic_pressure: 5,
      financial_stress: 4,
      work_study_hours: 12,
      study_satisfaction: 1,
      cgpa: 6.5,
      sleep_duration: "Less than 5 hours",
      dietary_habits: "Unhealthy",
    };
    setForm(demo);
    setProbability(null);
    setRiskLevel(null);
    setReport("");
    setError("");
    runAnalysis(demo);
  };

  async function analyze(event) {
    event.preventDefault();
    await runAnalysis(form);
  }

  async function runAnalysis(input) {
    activeRequest.current?.abort();
    const controller = new AbortController();
    activeRequest.current = controller;
    setIsAnalyzing(true);
    setProbability(null);
    setRiskLevel(null);
    setReport("");
    setError("");
    let streamedReport = "";
    let prediction = null;
    try {
      const response = await fetch(`${API_BASE_URL}/predict-stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
        body: JSON.stringify({
          ...input,
          age: Number(input.age),
          cgpa: input.profession === "Student" ? Number(input.cgpa) : 0,
        }),
        signal: controller.signal,
      });
      if (!response.ok) {
        const detail = await response.text();
        throw new Error(detail || `Request failed (${response.status})`);
      }
      if (!response.body) throw new Error("Streaming is not supported by this browser.");
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let completed = false;
      while (true) {
        const { value, done } = await reader.read();
        buffer += decoder.decode(value || new Uint8Array(), { stream: !done });
        const messages = buffer.split(/\r?\n\r?\n/);
        buffer = messages.pop() || "";
        for (const message of messages) {
          const dataLine = message.split(/\r?\n/).find((line) => line.startsWith("data: "));
          if (!dataLine) continue;
          const data = dataLine.slice(6);
          if (data === "[DONE]") {
            completed = true;
            continue;
          }
          const item = JSON.parse(data);
          if (item.type === "meta") {
            prediction = item;
            setProbability(item.probability);
            setRiskLevel(item.risk_level);
          } else if (item.type === "token") {
            streamedReport += item.content;
            setReport((current) => current + item.content);
          } else if (item.type === "error") {
            setError(item.content);
          }
        }
        if (done) break;
      }
      if (!completed) {
        setError("The wellness stream ended before completion. Please try again.");
      } else if (prediction && streamedReport) {
        const savedReport = {
          id: window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`,
          createdAt: new Date().toISOString(),
          probability: prediction.probability,
          riskLevel: prediction.risk_level,
          profile: { age: Number(input.age), degree: input.degree, profession: input.profession },
          metrics: {
            profession: input.profession,
            academic_pressure: input.academic_pressure,
            work_pressure: input.work_pressure,
            cgpa: input.profession === "Student" ? Number(input.cgpa) : 0,
            financial_stress: input.financial_stress,
            work_study_hours: input.work_study_hours,
            study_satisfaction: input.study_satisfaction,
            job_satisfaction: input.job_satisfaction,
            sleep_duration: input.sleep_duration,
            dietary_habits: input.dietary_habits,
          },
          markdown: streamedReport,
        };
        try {
          const nextReports = [savedReport, ...readSavedReports()].slice(0, 20);
          window.localStorage.setItem(REPORTS_STORAGE_KEY, JSON.stringify(nextReports));
          setSavedReports(nextReports);
        } catch {
          setError("Your report is ready, but this browser could not save a local copy. You can still download it from this page.");
        }
        setView("results");
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else if (completed) {
        setError("The risk estimate is ready, but the AI could not return a wellness plan. Please try again.");
        setView("results");
      }
    } catch (requestError) {
      if (requestError instanceof Error && requestError.name !== "AbortError") {
        setError(getApiConnectionError(requestError));
      }
    } finally {
      if (activeRequest.current === controller) {
        activeRequest.current = null;
        setIsAnalyzing(false);
      }
    }
  }

  async function copyHelpline() {
    try {
      await navigator.clipboard.writeText("14416");
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Could not copy the helpline number. You can call 14416 directly.");
    }
  }

  function removeSavedReport(id) {
    const remaining = savedReports.filter((item) => item.id !== id);
    try {
      window.localStorage.setItem(REPORTS_STORAGE_KEY, JSON.stringify(remaining));
      setSavedReports(remaining);
    } catch {
      setError("The report could not be removed from this browser.");
    }
  }

  function openAssessment() {
    setView("assessment");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function navigateTo(nextView) {
    setView(nextView);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const reportPlaceholder = probability == null;

  return (
    <main className={`app-shell ${isDark ? "theme-dark" : "theme-light"}`}>
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <div className="ambient ambient-three" />
      <div className="page-wrap">
        <header className="topbar">
          <a className="brand" href="#" onClick={(event) => { event.preventDefault(); navigateTo("home"); }} aria-label="MindPulse AI home">
            <MindPulseLogo className="brand-mark" />
            <span className="brand-copy"><strong>MindPulse<span> AI</span></strong><small>YOUR PERSONAL WELLNESS RADAR</small></span>
          </a>
          <nav className="site-nav" aria-label="Main navigation">
            <button aria-current={view === "home" ? "page" : undefined} className={view === "home" ? "nav-link active" : "nav-link"} onClick={() => navigateTo("home")}>Overview</button>
            <button aria-current={view === "assessment" || view === "results" ? "page" : undefined} className={view === "assessment" || view === "results" ? "nav-link active" : "nav-link"} onClick={openAssessment}>Check-in</button>
            <button aria-current={view === "documents" ? "page" : undefined} className={view === "documents" ? "nav-link active" : "nav-link"} onClick={() => navigateTo("documents")}>My reports <span className="nav-count">{savedReports.length}</span></button>
          </nav>
          <div className="topbar-right">
            <div className={`system-status ${engineStatus}`}><span className="status-dot" /><span>{engineStatus === "ready" ? <>XGBoost + Groq LPU <b>Ready</b></> : engineStatus === "checking" ? "Connecting to wellness engine" : "Wellness engine offline"}</span></div>
            <button className="icon-button theme-toggle" onClick={() => setIsDark((value) => !value)} aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}>
              {isDark ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <button className="reset-button" onClick={reset}><RotateCcw size={14} /> <span>Reset</span></button>
          </div>
        </header>
        <nav className="mobile-tabbar" aria-label="App navigation">
          <button aria-current={view === "home" ? "page" : undefined} className={view === "home" ? "mobile-tab active" : "mobile-tab"} onClick={() => navigateTo("home")}>
            <Home size={19} strokeWidth={1.8} /><span>Home</span>
          </button>
          <button aria-current={view === "assessment" || view === "results" ? "page" : undefined} className={view === "assessment" || view === "results" ? "mobile-tab active" : "mobile-tab"} onClick={openAssessment}>
            <ClipboardCheck size={19} strokeWidth={1.8} /><span>Check-in</span>
          </button>
          <button aria-current={view === "documents" ? "page" : undefined} className={view === "documents" ? "mobile-tab active" : "mobile-tab"} onClick={() => navigateTo("documents")}>
            <span className="mobile-reports-icon"><FileText size={19} strokeWidth={1.8} />{savedReports.length > 0 && <i>{Math.min(savedReports.length, 9)}</i>}</span><span>Reports</span>
          </button>
        </nav>

        {view === "home" && (
          <section className="landing-page">
            <div className="landing-hero">
              <div className="landing-copy">
                <span className="landing-eyebrow"><span className="eyebrow-line" /> A KINDER CHECK-IN STARTS HERE</span>
                <h1>It’s okay to not<br />have it <span>all figured out.</span></h1>
                <p>A private, thoughtful check-in for students and professionals. Understand your burnout signals, then get small, human steps to help you find your balance.</p>
                <div className="landing-actions">
                  <button className="primary-button landing-cta" onClick={openAssessment}><Sparkles size={17} /> Start your check-in <ArrowRight size={17} /></button>
                  <span className="landing-duration"><Clock3 size={14} /> About 2 minutes · No account</span>
                </div>
                <div className="landing-trust"><ShieldCheck size={15} /> No account needed. Reports stay in this browser and you can remove them anytime.</div>
              </div>
              <div className="landing-art" aria-hidden="true">
                <div className="landing-halo halo-large" /><div className="landing-halo halo-small" />
                <div className="landing-art-logo"><MindPulseLogo className="landing-mark" /></div>
                <div className="landing-float float-mind"><Brain size={16} /><span>Mind, meet moment</span></div>
                <div className="landing-float float-balance"><Waves size={16} /><span>One breath at a time</span></div>
                <span className="landing-spark spark-a">✦</span><span className="landing-spark spark-b">✳</span>
              </div>
            </div>

            <div className="research-heading">
              <div><span className="panel-kicker">A MOMENT FOR PERSPECTIVE</span><h2>India, in the bigger picture.</h2><p>Depression is common, treatable, and nothing to be ashamed of.</p></div>
              <span className="research-badge"><BookOpen size={14} /> THE RESEARCH</span>
            </div>
            <div className="stats-grid">
              <article className="stat-card stat-highlight"><span className="stat-icon"><Brain size={17} /></span><strong>2.7<span>%</span></strong><h3>Current depressive disorder</h3><p>Estimated among adults in India’s National Mental Health Survey.</p><span className="stat-foot">NMHS · 2015–16</span></article>
              <article className="stat-card"><span className="stat-icon stat-violet"><HeartHandshake size={17} /></span><strong>10.6<span>%</span></strong><h3>Any mental morbidity</h3><p>Adults experiencing a mental health condition—not depression alone.</p><span className="stat-foot">NMHS · 2015–16</span></article>
              <article className="stat-card"><span className="stat-icon stat-blue"><Activity size={17} /></span><strong>12 <span>states</span></strong><h3>A nationwide research effort</h3><p>India’s survey explored mental health across six regions.</p><span className="stat-foot">NIMHANS-led · 2015–16</span></article>
            </div>
            <div className="research-note">
              <span>These are survey estimates from 2015–16, not a live count or a prediction about any individual. Burnout and depression are not the same thing.</span>
              <a href={researchSource} target="_blank" rel="noreferrer">Read the survey overview <ExternalLink size={12} /></a>
            </div>

            <div className="landing-bottom">
              <div><span className="bottom-heart">♡</span><span><b>Start where you are.</b><small>No judgment. Just a little more clarity.</small></span></div>
              <button className="text-link-button" onClick={openAssessment}>Take the check-in <ArrowRight size={15} /></button>
            </div>
          </section>
        )}

        {view === "documents" && (
          <section className="documents-page">
            <div className="page-intro-row">
              <div><span className="panel-kicker">YOUR PRIVATE LIBRARY</span><h1>Your reports,<br /><span>your progress.</span></h1><p>Reports are saved only in this browser. Download a PDF to keep, print, or share with someone you trust.</p></div>
              <div className="document-hero-icon"><FileText size={33} /></div>
            </div>
            <div className="document-toolbar"><div><h2>Saved reports</h2><p>{savedReports.length} {savedReports.length === 1 ? "report" : "reports"} stored on this device</p></div><button className="outline-action" onClick={openAssessment}><Sparkles size={15} /> New check-in</button></div>
            {savedReports.length === 0 ? (
              <div className="documents-empty panel">
                <div className="empty-visual"><span className="empty-orbit" /><span className="empty-core"><FileText size={22} /></span><span className="empty-star">✦</span></div>
                <h3>Your next check-in can become a keepsake.</h3>
                <p>Complete an assessment and your personalized AI guide will appear here. Download a clean PDF or a Markdown copy whenever you need it.</p>
                <button className="primary-button landing-cta" onClick={openAssessment}><Sparkles size={16} /> Start a check-in <ArrowRight size={16} /></button>
              </div>
            ) : (
              <>
                {error && <div className="error-message" role="alert"><CircleHelp size={15} />{error}</div>}
                <div className="saved-report-list">
                  {savedReports.map((item) => (
                    <article className="saved-report-card panel" key={item.id}>
                      <span className={`saved-report-icon saved-${item.riskLevel.toLowerCase()}`}><FileText size={19} /></span>
                      <div className="saved-report-info">
                        <div className="saved-report-title"><h3>Wellness check-in</h3><span className={`risk-pill pill-${item.riskLevel.toLowerCase()}`}><span />{item.riskLevel} signal</span></div>
                        <p>{new Date(item.createdAt).toLocaleString()} <i>·</i> {item.profile.degree} <i>·</i> {item.profile.profession}</p>
                        <small>{Math.round(item.probability * 100)}% model estimate · Saved on this device</small>
                      </div>
                      <div className="saved-report-actions">
                        <button className="outline-action" onClick={() => downloadReportPdf(item).catch(() => setError("Could not create the PDF. Please try downloading the Markdown report instead."))}><Download size={14} /> <span>PDF</span></button>
                        <button className="outline-action" onClick={() => downloadReportText(item)}><FileText size={14} /> <span>MD</span></button>
                        <button className="delete-action" onClick={() => removeSavedReport(item.id)} aria-label="Delete saved report"><Trash2 size={15} /></button>
                      </div>
                    </article>
                  ))}
                </div>
              </>
            )}
            <div className="local-storage-note"><ShieldCheck size={14} /> Reports are stored locally in this browser only. Clearing browser data removes them.</div>
          </section>
        )}

        {view === "results" && (
          <section className="results-page">
            <div className="results-topline">
              <div><span className="panel-kicker">YOUR CHECK-IN IS COMPLETE</span><h1>A little clarity.<br /><span>A softer next step.</span></h1></div>
              <div className="results-actions">
                {probability != null && report && <button className="outline-action" onClick={() => downloadReportPdf({ createdAt: new Date().toISOString(), probability, riskLevel, profile: { age: form.age, degree: form.degree, profession: form.profession }, metrics: { academic_pressure: form.academic_pressure, financial_stress: form.financial_stress, work_study_hours: form.work_study_hours, study_satisfaction: form.study_satisfaction, sleep_duration: form.sleep_duration, dietary_habits: form.dietary_habits }, markdown: report }).catch(() => setError("Could not create the PDF. Please try downloading the Markdown report from My documents."))}><Download size={15} /> Download PDF</button>}
                <button className="primary-button landing-cta" onClick={() => navigateTo("documents")}><FileText size={15} /> My documents <ArrowRight size={15} /></button>
              </div>
            </div>
            {error && <div className="error-message" role="alert"><CircleHelp size={15} />{error}</div>}
            <div className="results-grid">
              <section className="panel results-score-card">
                <div className="results-score-top"><span className="panel-kicker">YOUR WELLNESS SIGNAL</span><span className={`risk-pill pill-${riskLevel?.toLowerCase() || "low"}`}><span />{riskLevel || "Pending"} signal</span></div>
                <div className="results-score-body"><RiskGauge probability={probability} riskLevel={riskLevel} /><div><h2>{riskLevel === "High" ? "Let’s make room for support." : riskLevel === "Moderate" ? "A few gentle shifts may help." : "Keep protecting what’s working."}</h2><p>This is an estimate from the check-in—not a diagnosis, and not a measure of your worth. Your own experience matters most.</p></div></div>
                <div className="score-disclaimer"><ShieldCheck size={14} /> A wellbeing signal—not a clinical assessment.</div>
              </section>
              <section className="panel recommendations-card">
                <div className="recommendations-heading"><span className="recommendation-spark"><Sparkles size={17} /></span><div><span className="panel-kicker">MADE FOR YOUR DAY</span><h2>Your AI wellness guide</h2></div></div>
                {report ? (
                  <div className="recommendation-sections">
                    {parsedSections.map((section, index) => (
                      <article className="recommendation-section" key={`${section.title}-${index}`}>
                        <div className="recommendation-title"><span>0{index + 1}</span><h3>{section.title.replace(/^[^\w']+\s*/, "")}</h3></div>
                        <ReactMarkdown>{section.body}</ReactMarkdown>
                      </article>
                    ))}
                  </div>
                ) : <p className="recommendation-fallback">Your risk signal is ready. The personalized guide could not be loaded this time. You can try another check-in or connect with a support service below.</p>}
                <div className="recommendation-footer"><Waves size={15} /> Take only the steps that feel right for you.</div>
              </section>
            </div>

            <div className="support-section-heading"><div><span className="panel-kicker">REAL PEOPLE, REAL SUPPORT</span><h2>Talk to someone, anytime.</h2><p>These confidential services are available across India. Reaching out is a strong first step.</p></div><HeartHandshake size={24} /></div>
            <div className="helpline-grid">
              <article className="helpline-card helpline-featured">
                <div className="helpline-top"><span className="helpline-icon"><Waves size={19} /></span><span className="helpline-open"><i /> 24 × 7</span></div>
                <span className="panel-kicker">GOVERNMENT OF INDIA</span><h3>Tele-MANAS</h3>
                <p>Free, confidential mental-health support and guidance in multiple Indian languages.</p>
                <div className="helpline-actions"><a className="call-button" href="tel:14416"><Phone size={15} /> Call 14416</a><a className="helpline-source" href="https://telemanas.mohfw.gov.in/home" target="_blank" rel="noreferrer">Details <ExternalLink size={12} /></a></div>
              </article>
              <article className="helpline-card">
                <div className="helpline-top"><span className="helpline-icon helpline-violet"><HeartHandshake size={19} /></span><span className="helpline-open"><i /> 24 × 7</span></div>
                <span className="panel-kicker">AASRA FOUNDATION</span><h3>AASRA</h3>
                <p>Confidential emotional support for anyone experiencing distress, loneliness, or overwhelm.</p>
                <div className="helpline-actions"><a className="call-button call-secondary" href="tel:+912227546669"><Phone size={15} /> 022 2754 6669</a><a className="helpline-source" href="https://aasra.info/helpline.html" target="_blank" rel="noreferrer">Details <ExternalLink size={12} /></a></div>
              </article>
              <div className="support-footnote"><ShieldCheck size={14} /> If you or someone else is in immediate danger, contact local emergency services or go to the nearest hospital.</div>
            </div>
            <div className="results-bottom-actions"><button className="text-link-button" onClick={openAssessment}><RotateCcw size={14} /> Start another check-in</button><button className="text-link-button" onClick={() => setView("home")}>Back to overview <ArrowRight size={14} /></button></div>
          </section>
        )}

        {view === "assessment" && (
          <>
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-line" /> A LITTLE CHECK-IN, A LOT OF CLARITY</div>
            <h1>Your wellbeing,<br /><span>in focus.</span></h1>
            <p>A thoughtful burnout check-in for the minds building tomorrow. Get a clear signal, then a plan that feels human.</p>
            <div className="hero-points">
              <span><ShieldCheck size={15} /> No account needed</span>
              <span><Zap size={14} /> ML + AI, in real time</span>
            </div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="orbit orbit-one" /><div className="orbit orbit-two" />
            <div className="art-glow" />
            <div className="pulse-emblem"><MindPulseLogo className="hero-logo" /></div>
            <div className="float-chip chip-top"><span className="chip-pulse" /> SIGNAL DETECTED</div>
            <div className="float-chip chip-bottom"><Sparkles size={14} /> gentle insights, ahead</div>
            <span className="art-star star-one">✳</span><span className="art-star star-two">✦</span>
          </div>
        </section>

        <section className="dashboard-grid">
          <form className="panel assessment-panel" onSubmit={analyze}>
            <div className="panel-heading">
              <div><span className="panel-kicker">YOUR CHECK-IN</span><h2>Assessment studio</h2></div>
              <span className="step-count">01 <i>/ 02</i></span>
            </div>
            <div className="privacy-note"><ShieldCheck size={15} /><span>Check-in details are sent to the configured prediction API; selected non-sensitive details are used for AI guidance. Reports are saved in this browser only. Sensitive answers are excluded from AI guidance and saved reports.</span></div>

            <div className="form-section">
              <div className="section-title"><span className="section-icon"><Brain size={15} /></span><div><h3>Your profile</h3><p>A little context helps personalize your check-in.</p></div></div>
              <div className="profile-grid">
                <label className="text-field age-field"><span>Age</span><input type="number" min="16" max="100" value={form.age} onChange={(event) => update("age", event.target.value)} required /></label>
                <SelectField label="Degree / education" value={form.degree} options={degrees} onChange={(value) => update("degree", value)} />
                <SelectField label="Current role" value={form.profession} options={professions} onChange={updateProfession} />
              </div>
            </div>

            <div className="form-section">
              <div className="section-title"><span className="section-icon icon-lilac"><Activity size={15} /></span><div><h3>Stress & workload</h3><p>No right answers. Just what feels true for you.</p></div></div>
              <div className="sliders-grid">
                {form.profession === "Student" ? (
                  <>
                    <RangeField label="Academic pressure" value={form.academic_pressure} min={1} max={5} onChange={(value) => update("academic_pressure", value)} tone="rose" />
                    <RangeField label="Study satisfaction" value={form.study_satisfaction} min={1} max={5} onChange={(value) => update("study_satisfaction", value)} tone="mint" />
                  </>
                ) : (
                  <>
                    <RangeField label="Work pressure" value={form.work_pressure} min={1} max={5} onChange={(value) => update("work_pressure", value)} tone="rose" />
                    <RangeField label="Job satisfaction" value={form.job_satisfaction} min={1} max={5} onChange={(value) => update("job_satisfaction", value)} tone="mint" />
                  </>
                )}
                <RangeField label="Financial stress" value={form.financial_stress} min={1} max={5} onChange={(value) => update("financial_stress", value)} tone="amber" />
                <RangeField label="Work / study hours" value={form.work_study_hours} min={0} max={16} onChange={(value) => update("work_study_hours", value)} suffix="hrs" tone="blue" />
              </div>
              {form.profession === "Student" && (
                <label className="text-field cgpa-field">
                  <span>CGPA (0–10)</span>
                  <input type="number" min="0" max="10" step="0.01" value={form.cgpa} onChange={(event) => update("cgpa", event.target.value)} required />
                </label>
              )}
            </div>

            <div className="form-section lifestyle-section">
              <div className="section-title"><span className="section-icon icon-blue"><Moon size={15} /></span><div><h3>Everyday rhythms</h3><p>Small habits can tell a meaningful story.</p></div></div>
              <div className="profile-grid lifestyle-grid">
                <SelectField label="Sleep duration" value={form.sleep_duration} options={sleepOptions} onChange={(value) => update("sleep_duration", value)} />
                <SelectField label="Dietary habits" value={form.dietary_habits} options={dietOptions} onChange={(value) => update("dietary_habits", value)} />
              </div>
            </div>

            <div className="form-section sensitive-section">
              <div className="section-title"><span className="section-icon icon-lilac"><ShieldCheck size={15} /></span><div><h3>Optional personal context</h3><p>Skip any question you do not want to answer.</p></div></div>
              <p className="sensitive-note">These answers are sensitive. They are used only by the prediction API, are not sent to the AI guidance provider, and are not included in saved or downloaded reports. “Prefer not to say” is treated as unknown, not as “No.”</p>
              <div className="profile-grid">
                <SelectField label="Gender (optional)" value={form.gender} options={genderOptions} onChange={(value) => update("gender", value)} />
                <SelectField label="Have you ever had thoughts of suicide? (optional)" value={form.suicidal_thoughts} options={sensitiveAnswerOptions} onChange={(value) => update("suicidal_thoughts", value)} />
                <SelectField label="Family history of mental illness? (optional)" value={form.family_history_mental_illness} options={sensitiveAnswerOptions} onChange={(value) => update("family_history_mental_illness", value)} />
              </div>
              {form.suicidal_thoughts === "Yes" && (
                <div className="safety-notice" role="status">
                  <strong>You deserve support.</strong>
                  <span>If these thoughts are happening now or you may be in immediate danger, contact local emergency services or someone you trust. In India, call Tele-MANAS at <a href="tel:14416">14416</a> for mental-health support.</span>
                </div>
              )}
            </div>

            {error && <div className="error-message" role="alert"><CircleHelp size={15} />{error}</div>}
            <div className="form-actions">
              <button className="primary-button" type="submit" disabled={isAnalyzing}>
                {isAnalyzing ? <><span className="button-spinner" /> Reading your signal…</> : <><Sparkles size={17} /> Analyze my burnout risk <ArrowUpRight size={16} /></>}
              </button>
              <button className="demo-button" type="button" onClick={highRiskDemo} disabled={isAnalyzing}><Zap size={14} /> Try high-risk demo</button>
            </div>
            <p className="disclaimer"><CircleHelp size={12} /> This tool is for wellbeing awareness, not a medical diagnosis.</p>
          </form>

          <div className="diagnostics-column">
            <section className="panel diagnostics-panel">
              <div className="panel-heading diagnostics-heading">
                <div><span className="panel-kicker">LIVE DIAGNOSTICS</span><h2>Your wellness signal</h2></div>
                <span className={`live-badge ${isAnalyzing ? "is-live" : ""}`}><span />{isAnalyzing ? "ANALYZING" : probability == null ? "AWAITING INPUT" : "ANALYSIS READY"}</span>
              </div>
              <div className="gauge-area">
                <RiskGauge probability={probability} riskLevel={riskLevel} />
                <div className="gauge-details">
                  <span className="detail-label">{probability == null ? "YOUR SIGNAL" : "PREDICTED RISK"}</span>
                  <h3>{riskLevel || "Not checked yet"}</h3>
                  <p>{probability == null ? "Your check-in will appear here, with care and context." : riskLevel === "High" ? "A gentle nudge to pause, connect, and find support." : riskLevel === "Moderate" ? "Some pressure is showing up. Small changes can help." : "Your current rhythms look encouraging. Keep caring for yourself."}</p>
                  {riskLevel && <span className={`risk-pill pill-${riskLevel.toLowerCase()}`}><span />{riskLevel} risk</span>}
                </div>
              </div>
              <div className="diagnostic-foot">
                <span><span className="mini-dot mint-dot" /> ML probability</span>
                <span className="foot-divider" />
                <span><span className="mini-dot lilac-dot" /> Personalized AI plan</span>
              </div>
              {riskLevel === "High" && (
                <div className="support-card">
                  <div className="support-icon"><Waves size={19} /></div>
                  <div className="support-copy"><span>YOU DON’T HAVE TO DO THIS ALONE</span><strong>Tele-MANAS <em>24/7 · Free</em></strong><p>Confidential mental-health support across India.</p></div>
                  <div className="support-actions"><a href="tel:14416" aria-label="Call Tele-MANAS at 14416"><ArrowUpRight size={16} /></a><button type="button" onClick={copyHelpline} aria-label="Copy helpline number">{copied ? <Check size={15} /> : <Copy size={15} />}</button></div>
                </div>
              )}
            </section>

            <section className="panel report-panel">
              <div className="panel-heading report-heading">
                <div><span className="panel-kicker">YOUR PERSONALIZED GUIDE</span><h2>A softer way forward</h2></div>
                {!reportPlaceholder && <span className="report-sparkle"><Sparkles size={16} /></span>}
              </div>
              {reportPlaceholder ? (
                <div className="empty-report">
                  <div className="empty-visual"><span className="empty-orbit" /><span className="empty-core"><Brain size={23} /></span><span className="empty-star">✦</span></div>
                  <h3>Your next step starts with a check-in.</h3>
                  <p>Our burnout radar pairs a careful ML signal with a thoughtful AI guide—built around your day, not a diagnosis.</p>
                  <div className="engine-steps">
                    <div><span className="engine-icon"><Activity size={15} /></span><span><b>01 · Notice</b><small>A clear, private risk signal</small></span><ArrowDownRight size={14} /></div>
                    <div><span className="engine-icon engine-ai"><Sparkles size={15} /></span><span><b>02 · Nurture</b><small>Small steps, tailored to you</small></span><span className="engine-ready"><span /> READY</span></div>
                  </div>
                </div>
              ) : (
                <div className="report-content">
                  {parsedSections.map((section, index) => (
                    <article className="report-section" key={`${section.title}-${index}`}>
                      <div className="report-section-title"><span className="section-index">0{index + 1}</span><h3>{section.title.replace(/^[^\w']+\s*/, "")}</h3></div>
                      <ReactMarkdown
                        components={{
                          p: ({ children }) => <p>{children}</p>,
                          ul: ({ children }) => <ul>{children}</ul>,
                          li: ({ children }) => <li>{children}</li>,
                          strong: ({ children }) => <strong>{children}</strong>,
                        }}
                      >
                        {section.body}
                      </ReactMarkdown>
                    </article>
                  ))}
                  {isAnalyzing && <span className="stream-cursor" aria-label="Response is streaming" />}
                  {!isAnalyzing && sections.filter((heading) => !report.includes(heading)).length > 0 && report.length > 0 && (
                    <p className="report-note">Your guide is ready. Take what feels useful, one step at a time.</p>
                  )}
                </div>
              )}
              {isAnalyzing && reportPlaceholder && <div className="generating-note"><span className="button-spinner" /> Connecting your signal to a thoughtful plan…</div>}
              <div className="report-footer"><Clock3 size={13} /><span>Gentle guidance, grounded in your check-in</span><Code2 size={13} /></div>
            </section>

            <div className="bottom-note"><span className="bottom-heart">♡</span> You deserve rest, support, and room to grow.</div>
          </div>
        </section>
          </>
        )}
        <footer className="page-footer"><span>MINDPULSE AI <i>·</i> MADE FOR THE HUMANS BEHIND THE WORK</span><span>Not a clinical assessment <i>·</i> If you need help, reach out.</span></footer>
      </div>
    </main>
  );
}

const mountNode = document.getElementById("root");
if (!mountNode) throw new Error("App mount node is missing.");
const appRoot = mountNode.__mindpulseRoot ?? (mountNode.__mindpulseRoot = createRoot(mountNode));
appRoot.render(<App />);
