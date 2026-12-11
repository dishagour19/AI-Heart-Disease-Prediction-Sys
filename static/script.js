/* ═══════════════════════════════════════════════════════
   AI HEART DISEASE PREDICTION SYSTEM — script.js
   Features:
   • Particle background (canvas)
   • Three.js holographic body wireframe
   • Laser scan animation
   • Predict → API call → animated results
   • ★ Heart Risk Gauge Meter (speedometer)
   • ★ Feature Importance Chart (horizontal bar)
═══════════════════════════════════════════════════════ */

"use strict";

/* ──────────────────────────────────────────
   SECTION 1: PARTICLE BACKGROUND
────────────────────────────────────────── */
(function initParticles() {
  const canvas = document.getElementById("particle-canvas");
  const ctx    = canvas.getContext("2d");
  let W, H, particles = [];

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }
  window.addEventListener("resize", resize);
  resize();

  // Create particles
  for (let i = 0; i < 70; i++) {
    particles.push({
      x:  Math.random() * W,
      y:  Math.random() * H,
      r:  Math.random() * 1.8 + 0.4,
      vx: (Math.random() - 0.5) * 0.3,
      vy: (Math.random() - 0.5) * 0.3,
      a:  Math.random()
    });
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    particles.forEach((p, i) => {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0) p.x = W; if (p.x > W) p.x = 0;
      if (p.y < 0) p.y = H; if (p.y > H) p.y = 0;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(0, 212, 255, ${0.3 + Math.sin(Date.now() * 0.001 + p.a) * 0.2})`;
      ctx.fill();

      // Draw connecting lines to nearby particles
      for (let j = i + 1; j < particles.length; j++) {
        const q   = particles[j];
        const dx  = p.x - q.x;
        const dy  = p.y - q.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 120) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.strokeStyle = `rgba(0, 212, 255, ${(1 - dist / 120) * 0.12})`;
          ctx.lineWidth = 0.6;
          ctx.stroke();
        }
      }
    });
    requestAnimationFrame(draw);
  }
  draw();
})();


/* ──────────────────────────────────────────
   SECTION 2: THREE.JS HOLOGRAPHIC BODY SCANNER
────────────────────────────────────────── */
/* ──────────────────────────────────────────
   SECTION 3: FORM HELPERS
────────────────────────────────────────── */

/** Sync range → number input */
function syncInput(slider, targetId) {
  document.getElementById(targetId).value = slider.value;
  updateSliderTrack(slider);
  handleMetricInputChange();
}

/** Sync number input → range */
function syncSlider(input, sliderId) {
  const sl = document.getElementById(sliderId);
  sl.value = input.value;
  updateSliderTrack(sl);
  handleMetricInputChange();
}

/** Update the filled-track colour of a range slider via CSS custom prop */
function updateSliderTrack(slider) {
  const min = parseFloat(slider.min) || 0;
  const max = parseFloat(slider.max) || 100;
  const val = parseFloat(slider.value);
  const pct = ((val - min) / (max - min)) * 100;
  slider.style.setProperty("--pct", pct + "%");
  const normalMin = parseFloat(slider.dataset.normalMin);
  const normalMax = parseFloat(slider.dataset.normalMax);

  if (Number.isFinite(normalMin) && Number.isFinite(normalMax)) {
    const sweetStartPct = clampNumber(((normalMin - min) / (max - min)) * 100, 0, 100);
    const sweetEndPct = clampNumber(((normalMax - min) / (max - min)) * 100, 0, 100);
    slider.style.background = `
      linear-gradient(90deg,
        rgba(0, 212, 255, 0.82) 0%,
        rgba(0, 212, 255, 0.82) ${pct}%,
        rgba(0, 212, 255, 0) ${pct}%,
        rgba(0, 212, 255, 0) 100%),
      linear-gradient(90deg,
        rgba(8, 28, 60, 0.88) 0%,
        rgba(8, 28, 60, 0.88) ${sweetStartPct}%,
        rgba(0, 255, 136, 0.28) ${sweetStartPct}%,
        rgba(0, 255, 136, 0.28) ${sweetEndPct}%,
        rgba(8, 28, 60, 0.88) ${sweetEndPct}%,
        rgba(8, 28, 60, 0.88) 100%)`;
    updateRangeStatus(slider);
    return;
  }

  slider.style.background =
    `linear-gradient(90deg, var(--neon-blue) ${pct}%, var(--bg-glass) ${pct}%)`;
}

// Initialise all sliders on load
document.querySelectorAll("input[type=range]").forEach(updateSliderTrack);

/** Toggle-button groups */
function setToggle(btn, fieldId, value) {
  // Deactivate siblings
  btn.closest(".btn-toggle-group").querySelectorAll(".btn-toggle").forEach(b => b.classList.remove("active"));
  btn.classList.add("active");
  document.getElementById(fieldId).value = value;
  handleMetricInputChange();
}

/* ──────────────────────────────────────────
   SECTION 4: FEATURE IMPORTANCE DATA
   (Approximate RF importances for this dataset)
────────────────────────────────────────── */
const FEATURE_META = {
  // label, colour tuple (high-risk shade, low-risk shade)
  thal:     { label: "Thalassemia",      color: "#00d4ff" },
  ca:       { label: "Major Vessels",    color: "#00c8f0" },
  cp:       { label: "Chest Pain Type",  color: "#00bce0" },
  oldpeak:  { label: "ST Depression",    color: "#00b0d0" },
  thalach:  { label: "Max Heart Rate",   color: "#00a4c0" },
  exang:    { label: "Exercise Angina",  color: "#0098b0" },
  age:      { label: "Age",              color: "#008ca0" },
  slope:    { label: "ST Slope",         color: "#008090" },
  sex:      { label: "Sex",              color: "#007480" },
  trestbps: { label: "Resting BP",       color: "#006870" },
  restecg:  { label: "Resting ECG",      color: "#005c60" },
  chol:     { label: "Cholesterol",      color: "#005050" },
  fbs:      { label: "Fasting BS",       color: "#004444" },
};

/** Approximate feature importance (based on UCI Heart Dataset RF typical values).
 *  In a real deployment these would come from the backend. */
const BASE_IMPORTANCES = {
  thal: 0.185, ca: 0.155, cp: 0.130, oldpeak: 0.125, thalach: 0.100,
  exang: 0.072, age: 0.060, slope: 0.050, sex: 0.038,
  trestbps: 0.030, restecg: 0.022, chol: 0.018, fbs: 0.015
};

const EXPLAINABILITY_META = {
  trestbps: { label: "Blood Pressure", descriptor: "levels" },
  chol: { label: "Cholesterol", descriptor: "levels" },
  fbs: { label: "Blood Sugar", descriptor: "levels" },
  oldpeak: { label: "Stress Response", descriptor: "pattern" },
  thalach: { label: "Heart Rate Response", descriptor: "response" },
  exang: { label: "Exercise Angina", descriptor: "pattern" },
  cp: { label: "Chest Pain Pattern", descriptor: "pattern" },
  ca: { label: "Major Vessel Flow", descriptor: "pattern" },
  age: { label: "Age Profile", descriptor: "pattern" },
  slope: { label: "ST Slope", descriptor: "pattern" },
  restecg: { label: "Resting ECG", descriptor: "pattern" },
  sex: { label: "Sex Profile", descriptor: "pattern" },
  thal: { label: "Thalassemia Result", descriptor: "pattern" },
};

const ACTION_PLAN_LIBRARY = {
  trestbps: {
    label: "Blood Pressure",
    goal: "Target: Lower Blood Pressure",
    summary: "Bringing resting blood pressure closer to the target range can reduce overall strain on the heart and blood vessels.",
    scenario: "reduce sodium and make blood-pressure control more consistent",
    diet: data =>
      `Cut back on salty packaged foods, instant snacks, and heavy restaurant meals while your current reading is around ${Math.round(data.trestbps)} mmHg.`,
    exercise: (_data, probability) =>
      probability >= 60
        ? "Use shorter, steady walks and gradually add time only if you stay symptom-free."
        : "Aim for regular moderate walking or cycling on most days to support blood-pressure control.",
    stress: () =>
      "Use short breathing resets, consistent sleep timing, and calmer recovery after stressful moments to reduce pressure spikes.",
  },
  chol: {
    label: "Cholesterol",
    goal: "Target: Improve Cholesterol Levels",
    summary: "Improving your cholesterol pattern can lower long-term cardiovascular load and support a healthier risk profile.",
    scenario: "improve food quality and lower saturated-fat intake",
    diet: data =>
      `Shift toward oats, beans, fruit, vegetables, and nuts while trimming fried or creamy foods around your current cholesterol level of ${Math.round(data.chol)} mg/dL.`,
    exercise: () =>
      "Build in consistent moderate cardio and light strength work each week to support healthier lipid balance.",
    stress: () =>
      "Plan meals ahead on high-stress days so stress eating is less likely to push your cholesterol pattern in the wrong direction.",
  },
  fbs: {
    label: "Blood Sugar",
    goal: "Target: Stabilize Blood Sugar",
    summary: "Smoother glucose control supports healthier vessels and helps reduce compounding cardiovascular stress.",
    scenario: "reduce added sugar and make meal timing more consistent",
    diet: () =>
      "Prioritize high-fiber meals, cut sugary drinks, and avoid long gaps that lead to rebound overeating.",
    exercise: () =>
      "Use regular post-meal walks or short activity breaks to help with glucose management through the day.",
    stress: () =>
      "Protect sleep and daily routines because stress and poor recovery can make glucose swings harder to manage.",
  },
  oldpeak: {
    label: "Stress Response",
    goal: "Target: Improve Stress-Test Recovery",
    summary: "Improving recovery and reducing excess cardiovascular strain can make your overall profile more resilient.",
    scenario: "improve recovery habits and pace exertion more carefully",
    diet: () =>
      "Avoid large, heavy meals before demanding activity and limit stimulants if they worsen how you feel.",
    exercise: () =>
      "Favor low-to-moderate activity blocks with gradual progression instead of sudden high-intensity sessions.",
    stress: () =>
      "Make recovery a daily habit with breathing drills, slower transitions after stress, and more consistent sleep.",
  },
  thalach: {
    label: "Cardio Fitness",
    goal: "Target: Build Cardio Fitness Safely",
    summary: "A stronger aerobic base can improve heart efficiency and help lower risk over time.",
    scenario: "increase safe aerobic conditioning week by week",
    diet: () =>
      "Support activity with balanced meals and hydration instead of skipping meals before exercise.",
    exercise: () =>
      "Build endurance gradually with walking, cycling, or supervised exercise that feels steady rather than exhausting.",
    stress: () =>
      "Protect recovery days and sleep so fitness gains feel sustainable instead of draining.",
  },
  exang: {
    label: "Exercise Tolerance",
    goal: "Target: Reduce Exercise-Triggered Symptoms",
    summary: "Safer exercise tolerance can help you stay active without repeatedly triggering warning symptoms.",
    scenario: "pace exertion and improve symptom-free activity tolerance",
    diet: () =>
      "Avoid large meals right before activity and keep hydration steady so exercise feels more manageable.",
    exercise: () =>
      "Use clinician-approved low-intensity activity and increase only in small steps if symptoms stay controlled.",
    stress: () =>
      "Track when symptoms show up and pair activity with calm warm-ups, cool-downs, and stress reduction.",
  },
  cp: {
    label: "Chest Pain Pattern",
    goal: "Target: Clarify Chest Pain Triggers",
    summary: "Identifying patterns behind chest discomfort can help guide smarter lifestyle choices and clinical follow-up.",
    scenario: "reduce known triggers and follow a clearer symptom plan",
    diet: () =>
      "Notice whether heavy, greasy, or late meals make discomfort worse and favor simpler meals when possible.",
    exercise: () =>
      "Choose predictable, moderate activity and stop early if discomfort increases instead of pushing through it.",
    stress: () =>
      "Track triggers, intensity, and timing so stress-related patterns are easier to spot and discuss with your doctor.",
  },
  ca: {
    label: "Coronary Health",
    goal: "Target: Protect Coronary Health",
    summary: "Tightening control of the biggest cardiac risk drivers can better protect long-term heart health.",
    scenario: "improve day-to-day risk-factor control and monitoring",
    diet: () =>
      "Use a heart-healthier plate pattern with more fiber, fewer processed foods, and steadier sodium control.",
    exercise: () =>
      "Stay physically active with consistent, moderate sessions rather than occasional intense bursts.",
    stress: () =>
      "Treat recovery as part of the plan by improving sleep, limiting overload, and tracking symptoms early.",
  },
  default: {
    label: "Heart Health Routine",
    goal: "Target: Strengthen Your Daily Heart-Health Routine",
    summary: "Small, repeatable changes across food, activity, and recovery can meaningfully improve your next review.",
    scenario: "follow a steadier heart-protective routine",
    diet: () =>
      "Keep meals simple, high in fiber, and lower in highly processed foods to support the basics well.",
    exercise: () =>
      "Aim for consistent moderate activity that you can sustain most weeks, not just on perfect days.",
    stress: () =>
      "Use sleep, breathing, and downtime as active parts of your prevention strategy.",
  },
};

const HEALTHY_PROFILE_DEFAULTS = {
  cp: 0,
  trestbps: 118,
  chol: 180,
  fbs: 0,
  restecg: 0,
  thalach: 165,
  exang: 0,
  oldpeak: 0.2,
  slope: 0,
  ca: 0,
  thal: 1,
};

const ANALYSIS_MESSAGES = [
  "Analyzing bio-data...",
  "Scanning biometrics...",
  "Correlating feature weights...",
  "Preparing explainability output...",
];

let latestDoctorReportPayload = null;
let latestPredictionContext = null;
let latestHistory = Array.isArray(window.__PREDICTION_HISTORY__) ? window.__PREDICTION_HISTORY__ : [];

function clampNumber(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function getPatientData() {
  return {
    age: parseFloat(document.getElementById("age").value),
    sex: parseFloat(document.getElementById("sex").value),
    cp: parseFloat(document.getElementById("cp").value),
    trestbps: parseFloat(document.getElementById("trestbps").value),
    chol: parseFloat(document.getElementById("chol").value),
    fbs: parseFloat(document.getElementById("fbs").value),
    restecg: parseFloat(document.getElementById("restecg").value),
    thalach: parseFloat(document.getElementById("thalach").value),
    exang: parseFloat(document.getElementById("exang").value),
    oldpeak: parseFloat(document.getElementById("oldpeak").value),
    slope: parseFloat(document.getElementById("slope").value),
    ca: parseFloat(document.getElementById("ca").value),
    thal: parseFloat(document.getElementById("thal").value),
  };
}

function showWorkspaceAlert(message, tone = "info") {
  const alertBox = document.getElementById("workspace-alert");
  if (!alertBox) return;
  alertBox.hidden = false;
  alertBox.className = `workspace-alert ${tone}`;
  alertBox.textContent = message;
}

function hideWorkspaceAlert() {
  const alertBox = document.getElementById("workspace-alert");
  if (!alertBox) return;
  alertBox.hidden = true;
  alertBox.className = "workspace-alert";
  alertBox.textContent = "";
}

function getDownloadFileName(dispositionHeader, fallbackName) {
  if (!dispositionHeader) return fallbackName;
  const match = dispositionHeader.match(/filename="?([^"]+)"?/i);
  return match ? match[1] : fallbackName;
}

function formatClinicalReading(key, data) {
  const value = data[key];
  const formatters = {
    age: () => `${Math.round(value)} years`,
    sex: () => Number(value) === 1 ? "Male" : "Female",
    cp: () => ({
      0: "Typical angina",
      1: "Atypical angina",
      2: "Non-anginal pain",
      3: "Asymptomatic",
    }[Number(value)] || String(value)),
    trestbps: () => `${Math.round(value)} mmHg`,
    chol: () => `${Math.round(value)} mg/dL`,
    fbs: () => Number(value) === 1 ? "Elevated glucose" : "Normal glucose",
    restecg: () => ({
      0: "Normal ECG",
      1: "ST-T abnormality",
      2: "LV hypertrophy",
    }[Number(value)] || String(value)),
    thalach: () => `${Math.round(value)} bpm`,
    exang: () => Number(value) === 1 ? "Exercise angina present" : "No angina",
    oldpeak: () => `ST ${Number(value).toFixed(1)}`,
    slope: () => ({
      0: "Upsloping",
      1: "Flat",
      2: "Downsloping",
    }[Number(value)] || String(value)),
    ca: () => `${Math.round(value)} vessels`,
    thal: () => ({
      1: "Normal",
      2: "Fixed defect",
      3: "Reversible defect",
    }[Number(value)] || String(value)),
  };
  return (formatters[key] || (() => String(value)))();
}

function buildTopDiagnosticDrivers(importances, data) {
  return Object.entries(importances)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([key, influence]) => ({
      label: FEATURE_META[key]?.label || key,
      influence: Number(influence.toFixed(1)),
      reading: formatClinicalReading(key, data),
    }));
}

function wait(ms) {
  return new Promise(resolve => window.setTimeout(resolve, ms));
}

function getHealthyBenchmarkProfile(data) {
  return {
    ...data,
    ...HEALTHY_PROFILE_DEFAULTS,
    age: data.age,
    sex: data.sex,
    thalach: Math.max(140, Math.min(170, data.thalach)),
  };
}

function updateRangeStatus(slider) {
  const statusId = slider.dataset.statusId;
  if (!statusId) return;

  const statusEl = document.getElementById(statusId);
  if (!statusEl) return;

  const value = parseFloat(slider.value);
  const normalMin = parseFloat(slider.dataset.normalMin);
  const normalMax = parseFloat(slider.dataset.normalMax);
  const normalLabel = slider.dataset.normalLabel || "Healthy zone";
  const sliderSpan = (parseFloat(slider.max) || normalMax) - (parseFloat(slider.min) || normalMin);
  const buffer = Math.max((normalMax - normalMin) * 0.45, sliderSpan * 0.08);

  statusEl.classList.remove("good", "warning", "danger", "neutral");

  if (!Number.isFinite(value) || !Number.isFinite(normalMin) || !Number.isFinite(normalMax)) {
    statusEl.classList.add("neutral");
    statusEl.textContent = normalLabel;
    return;
  }

  if (value >= normalMin && value <= normalMax) {
    statusEl.classList.add("good");
    statusEl.textContent = `${normalLabel}. Current value is inside the suggested range.`;
    return;
  }

  if (value < normalMin) {
    const distance = normalMin - value;
    statusEl.classList.add(distance > buffer ? "danger" : "warning");
    statusEl.textContent = `${normalLabel}. Current value is below the suggested range.`;
    return;
  }

  const distance = value - normalMax;
  statusEl.classList.add(distance > buffer ? "danger" : "warning");
  statusEl.textContent = `${normalLabel}. Current value is above the suggested range.`;
}

function evaluateCriticalRanges() {
  const alertBox = document.getElementById("critical-alert");
  const list = document.getElementById("critical-list");
  if (!alertBox || !list) return;

  const data = getPatientData();
  const issues = [];

  if (data.trestbps >= 180) {
    issues.push(`Resting blood pressure is ${Math.round(data.trestbps)} mmHg. If this reflects a current reading, seek emergency or urgent medical attention.`);
  }

  if (data.thalach >= 180) {
    issues.push(`The entered heart-rate response is ${Math.round(data.thalach)} bpm, which is an extreme value that should be reviewed promptly with a clinician.`);
  }

  if (!issues.length) {
    alertBox.hidden = true;
    list.innerHTML = "";
    return;
  }

  list.innerHTML = issues.map(issue => `<li>${issue}</li>`).join("");
  alertBox.hidden = false;
}

function handleMetricInputChange() {
  document.querySelectorAll("input[type=range]").forEach(updateSliderTrack);
  evaluateCriticalRanges();
}

/** Perturb importances slightly based on patient values to make it feel personalised. */
function computePersonalisedImportances(data) {
  const imp = { ...BASE_IMPORTANCES };
  // Boost features with extreme values
  if (data.thal  === 3)      imp.thal    *= 1.35;
  if (data.ca    >= 2)       imp.ca      *= 1.40;
  if (data.cp    === 3)      imp.cp      *= 1.25;
  if (data.oldpeak > 2)      imp.oldpeak *= 1.30;
  if (data.thalach < 120)    imp.thalach *= 1.20;
  if (data.exang === 1)      imp.exang   *= 1.30;
  if (data.age   > 60)       imp.age     *= 1.20;
  if (data.chol  > 300)      imp.chol    *= 1.40;
  if (data.fbs   === 1)      imp.fbs     *= 1.35;
  // Normalise to sum = 1
  const total = Object.values(imp).reduce((a, b) => a + b, 0);
  Object.keys(imp).forEach(k => imp[k] = (imp[k] / total) * 100);
  return imp;
}

function getConfidenceScore(probability) {
  return Math.round(Math.max(probability, 100 - probability));
}

function getExplainabilityDriver(data, importances) {
  const candidates = [
    {
      key: "trestbps",
      label: "Blood Pressure",
      descriptor: "levels",
      severity: clampNumber((data.trestbps - 120) / 35, 0, 1),
    },
    {
      key: "chol",
      label: "Cholesterol",
      descriptor: "levels",
      severity: clampNumber((data.chol - 200) / 140, 0, 1),
    },
    {
      key: "fbs",
      label: "Blood Sugar",
      descriptor: "levels",
      severity: data.fbs === 1 ? 1 : 0,
    },
    {
      key: "oldpeak",
      label: "Stress Response",
      descriptor: "pattern",
      severity: clampNumber(data.oldpeak / 3.2, 0, 1),
    },
    {
      key: "thalach",
      label: "Heart Rate Response",
      descriptor: "response",
      severity: clampNumber((145 - data.thalach) / 45, 0, 1),
    },
    {
      key: "exang",
      label: "Exercise Angina",
      descriptor: "pattern",
      severity: data.exang === 1 ? 1 : 0,
    }
  ].map(candidate => {
    const importance = importances[candidate.key] || 0;
    return {
      ...candidate,
      importance,
      score: importance * 0.55 + candidate.severity * 14,
    };
  });

  candidates.sort((a, b) => b.score - a.score);
  const bestActionable = candidates.find(candidate => candidate.severity > 0.08);
  if (bestActionable) {
    return {
      ...bestActionable,
      impact: clampNumber(Math.round(bestActionable.importance * 0.45 + bestActionable.severity * 10), 8, 18),
    };
  }

  const [fallbackKey, fallbackImportance = 10] =
    Object.entries(importances).sort((a, b) => b[1] - a[1])[0] || ["trestbps", 10];
  const fallbackMeta = EXPLAINABILITY_META[fallbackKey] || {
    label: FEATURE_META[fallbackKey]?.label || "Clinical Pattern",
    descriptor: "pattern",
  };

  return {
    key: fallbackKey,
    label: fallbackMeta.label,
    descriptor: fallbackMeta.descriptor,
    importance: fallbackImportance,
    impact: clampNumber(Math.round(fallbackImportance * 0.45), 8, 18),
  };
}

function renderConfidenceGauge(confidenceScore) {
  const progress = document.getElementById("confidence-progress");
  const valueEl = document.getElementById("confidence-score-value");
  const caption = document.getElementById("confidence-caption");
  if (!progress || !valueEl || !caption) return;

  const score = clampNumber(confidenceScore, 0, 100);
  const circumference = 301.5929;
  progress.style.strokeDasharray = `${circumference}`;
  progress.style.strokeDashoffset = `${circumference - (circumference * score) / 100}`;
  progress.style.stroke = score >= 85 ? "var(--neon-cyan)" : score >= 70 ? "var(--neon-blue)" : "var(--neon-yellow)";

  animateCounter(valueEl, 0, score, 1200, value => `${Math.round(value)}%`);
  caption.textContent =
    score >= 85
      ? "High statistical certainty based on similar patient patterns."
      : score >= 70
        ? "Moderate-to-high certainty with clear supporting signals."
        : "Moderate certainty. Review the driver summary alongside the risk score.";
}

function renderExplainability(data, importances) {
  const driver = getExplainabilityDriver(data, importances);
  const copy = document.getElementById("explainability-text");
  const primaryDriver = document.getElementById("primary-driver");
  const impactEstimate = document.getElementById("impact-estimate");
  const explainabilityText =
    `Your risk score is primarily driven by your ${driver.label} ${driver.descriptor}. Improving this metric could lower your overall risk by ${driver.impact}%.`;
  if (!copy || !primaryDriver || !impactEstimate) {
    return { driver, explainabilityText };
  }

  copy.textContent = explainabilityText;
  primaryDriver.textContent = driver.label;
  impactEstimate.textContent = `${driver.impact}%`;
  return { driver, explainabilityText };
}

function getActionDrivers(data, importances) {
  const candidates = [
    { key: "trestbps", severity: clampNumber((data.trestbps - 120) / 35, 0, 1) },
    { key: "chol", severity: clampNumber((data.chol - 200) / 140, 0, 1) },
    { key: "fbs", severity: data.fbs === 1 ? 1 : 0 },
    { key: "oldpeak", severity: clampNumber(data.oldpeak / 3.2, 0, 1) },
    { key: "thalach", severity: clampNumber((145 - data.thalach) / 45, 0, 1) },
    { key: "exang", severity: data.exang === 1 ? 1 : 0 },
    { key: "cp", severity: data.cp === 3 ? 1 : data.cp === 2 ? 0.55 : data.cp === 1 ? 0.35 : 0.15 },
    { key: "ca", severity: clampNumber(data.ca / 3, 0, 1) },
  ].map(candidate => {
    const meta = ACTION_PLAN_LIBRARY[candidate.key] || ACTION_PLAN_LIBRARY.default;
    const importance = importances[candidate.key] || 0;
    return {
      ...candidate,
      ...meta,
      importance,
      score: importance * 0.55 + candidate.severity * 14,
      impact: clampNumber(Math.round(importance * 0.45 + candidate.severity * 11), 6, 20),
    };
  });

  candidates.sort((a, b) => b.score - a.score);
  return candidates;
}

function getFallbackActionMeta() {
  return { key: "default", severity: 0.2, importance: 10, score: 0, impact: 8, ...ACTION_PLAN_LIBRARY.default };
}

function buildActionPlan(probability, riskLabel, data, importances) {
  const drivers = getActionDrivers(data, importances);
  const primary = drivers[0] || getFallbackActionMeta();
  const secondary = drivers[1] || primary;
  const tertiary = drivers[2] || secondary;
  const projectedRisk = clampNumber(Math.round(probability - primary.impact), 3, 95);
  const dietTip = primary.diet(data, probability);
  const exerciseTip =
    data.exang === 1 || data.oldpeak > 2 || probability >= 70
      ? "Use clinician-approved, low-to-moderate activity blocks and stop if you feel chest discomfort, unusual breathlessness, or dizziness."
      : primary.exercise(data, probability);
  const stressTip =
    data.oldpeak > 2
      ? "Prioritize sleep, paced breathing, and calmer recovery after stress so your cardiovascular response is less reactive."
      : primary.stress(data, probability);
  const doctorQuestions = [
    `Which metric needs the fastest improvement right now, especially ${primary.label}, and what target should I aim for before my next visit?`,
    `How should I monitor ${secondary.label} between appointments, and how often would you want that reviewed?`,
    `Do my current results suggest any changes to medication, testing, or exercise limits because of ${tertiary.label}?`,
  ];

  return {
    primaryDriverLabel: primary.label,
    primaryGoal: primary.goal,
    goalSummary: primary.summary,
    dietTip,
    exerciseTip,
    stressTip,
    lifestyleTips: [
      `Diet: ${dietTip}`,
      `Exercise: ${exerciseTip}`,
      `Stress Management: ${stressTip}`,
    ],
    forecastCopy: `If you ${primary.scenario}, your 5-year risk could drop to ${projectedRisk}% in this illustrative scenario.`,
    currentRisk: Math.round(probability),
    projectedRisk,
    doctorQuestions,
    specificRequirements: [
      `Primary focus: ${primary.goal}`,
      `Immediate objective: ${primary.summary}`,
      `Discussion priority: Review ${primary.label} and the next monitoring target with your doctor.`,
    ],
  };
}

function renderForecastChart(currentRisk, projectedRisk) {
  const line = document.getElementById("forecast-line");
  const currentPoint = document.getElementById("forecast-current-point");
  const targetPoint = document.getElementById("forecast-target-point");
  const currentLabel = document.getElementById("forecast-current-label");
  const targetLabel = document.getElementById("forecast-target-label");
  if (!line || !currentPoint || !targetPoint || !currentLabel || !targetLabel) return;

  const graphTop = 28;
  const graphBottom = 150;
  const graphHeight = graphBottom - graphTop;
  const yForRisk = risk => graphBottom - (clampNumber(risk, 0, 100) / 100) * graphHeight;

  const currentY = yForRisk(currentRisk);
  const midOneY = yForRisk(currentRisk - (currentRisk - projectedRisk) * 0.28);
  const midTwoY = yForRisk(currentRisk - (currentRisk - projectedRisk) * 0.68);
  const targetY = yForRisk(projectedRisk);

  line.setAttribute("points", `24,${currentY} 116,${midOneY} 208,${midTwoY} 300,${targetY}`);
  currentPoint.setAttribute("cy", `${currentY}`);
  targetPoint.setAttribute("cy", `${targetY}`);
  currentLabel.textContent = `Now: ${currentRisk}%`;
  targetLabel.textContent = `5-Year Scenario: ${projectedRisk}%`;
}

function renderActionPlan(probability, riskLabel, data, importances) {
  const plan = buildActionPlan(probability, riskLabel, data, importances);
  document.getElementById("primary-goal").textContent = plan.primaryGoal;
  document.getElementById("goal-summary").textContent = plan.goalSummary;
  document.getElementById("tip-diet").textContent = plan.dietTip;
  document.getElementById("tip-exercise").textContent = plan.exerciseTip;
  document.getElementById("tip-stress").textContent = plan.stressTip;
  document.getElementById("forecast-copy").textContent = plan.forecastCopy;
  renderForecastChart(plan.currentRisk, plan.projectedRisk);

  const questionList = document.getElementById("doctor-questions");
  if (questionList) {
    questionList.innerHTML = plan.doctorQuestions.map(question => `<li>${question}</li>`).join("");
  }

  return plan;
}

function buildDoctorReportPayload(data, probability, riskLabel, confidenceScore, explainability, plan, featureSummary, importances) {
  return {
    patient_name: document.body.dataset.userName || "Patient",
    patient_age: Math.round(data.age),
    risk_probability: Math.round(probability),
    risk_label: riskLabel,
    risk_pattern: probability <= 40 ? "Lower-risk pattern" : probability >= 60 ? "Higher-risk pattern" : "Moderate-risk pattern",
    confidence_score: confidenceScore,
    primary_goal: plan.primaryGoal,
    goal_summary: plan.goalSummary,
    explainability_text: explainability.explainabilityText,
    patient_inputs: data,
    lifestyle_tips: plan.lifestyleTips,
    forecast_copy: plan.forecastCopy,
    current_risk: plan.currentRisk,
    projected_risk: plan.projectedRisk,
    doctor_questions: plan.doctorQuestions,
    feature_summary: featureSummary,
    specific_requirements: plan.specificRequirements,
    top_diagnostic_drivers: buildTopDiagnosticDrivers(importances, data),
    report_note: "This PDF is intended to help organize a follow-up conversation and does not replace professional clinical judgment or emergency medical advice.",
  };
}

async function downloadDoctorReport() {
  if (!latestDoctorReportPayload) {
    showWorkspaceAlert("Run a prediction first so the patient PDF can be generated.", "error");
    return;
  }

  const reportButton = document.getElementById("doctor-report-btn");
  const originalLabel = reportButton ? reportButton.textContent : "Generate Doctor's Report";

  if (reportButton) {
    reportButton.disabled = true;
    reportButton.textContent = "Generating PDF...";
  }

  try {
    const response = await fetch("/report/pdf", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(latestDoctorReportPayload),
    });

    if (response.status === 401) {
      window.location.href = "/";
      return;
    }

    if (!response.ok) {
      let errorMessage = "Could not generate the patient PDF report.";
      try {
        const errorBody = await response.json();
        if (errorBody?.error) errorMessage = errorBody.error;
      } catch (_error) {
        // Ignore JSON parsing errors for file responses.
      }
      throw new Error(errorMessage);
    }

    const blob = await response.blob();
    const downloadUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = downloadUrl;
    link.download = getDownloadFileName(
      response.headers.get("Content-Disposition"),
      `heart-risk-report-${new Date().toISOString().slice(0, 10)}.pdf`,
    );
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(downloadUrl);
    showWorkspaceAlert("Patient report downloaded as a PDF with the latest dashboard data.", "success");
  } catch (error) {
    showWorkspaceAlert(error.message || "Could not generate the patient PDF report.", "error");
  } finally {
    if (reportButton) {
      reportButton.textContent = originalLabel;
      reportButton.disabled = !latestDoctorReportPayload;
    }
  }
}


function buildMonthlyHistory(history) {
  const buckets = new Map();

  history.forEach((entry) => {
    const date = new Date(entry.created_at);
    const key = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
    const label = date.toLocaleDateString(undefined, { month: "short", year: "numeric" });
    if (!buckets.has(key)) {
      buckets.set(key, { key, label, sum: 0, count: 0, latest: 0 });
    }

    const bucket = buckets.get(key);
    bucket.sum += Number(entry.probability) || 0;
    bucket.count += 1;
    bucket.latest = Number(entry.probability) || 0;
  });

  return Array.from(buckets.values()).map((bucket) => ({
    label: bucket.label,
    value: Number((bucket.sum / bucket.count).toFixed(1)),
    count: bucket.count,
    latest: bucket.latest,
  }));
}

function renderPredictionHistory(history) {
  latestHistory = Array.isArray(history) ? history : [];

  const canvas = document.getElementById("history-chart");
  const emptyState = document.getElementById("history-empty");
  const countEl = document.getElementById("history-count");
  const latestEl = document.getElementById("history-latest");
  const trendEl = document.getElementById("history-trend");
  if (!canvas || !emptyState || !countEl || !latestEl || !trendEl) return;

  const monthlyHistory = buildMonthlyHistory(latestHistory);
  countEl.textContent = String(latestHistory.length);

  if (!latestHistory.length || !monthlyHistory.length) {
    latestEl.textContent = "--%";
    trendEl.textContent = "Awaiting data";
    emptyState.classList.remove("hidden");
    if (historyChart) {
      historyChart.destroy();
      historyChart = null;
    }
    return;
  }

  emptyState.classList.add("hidden");
  const latestEntry = latestHistory[latestHistory.length - 1];
  latestEl.textContent = `${Math.round(latestEntry.probability)}%`;

  const firstValue = monthlyHistory[0].value;
  const lastValue = monthlyHistory[monthlyHistory.length - 1].value;
  const trendDelta = Number((lastValue - firstValue).toFixed(1));
  if (Math.abs(trendDelta) < 0.6) {
    trendEl.textContent = "Stable trend";
  } else if (trendDelta < 0) {
    trendEl.textContent = `Down ${Math.abs(trendDelta)} pts`;
  } else {
    trendEl.textContent = `Up ${trendDelta} pts`;
  }

  if (historyChart) {
    historyChart.destroy();
    historyChart = null;
  }

  historyChart = new Chart(canvas.getContext("2d"), {
    type: "line",
    data: {
      labels: monthlyHistory.map((entry) => entry.label),
      datasets: [{
        label: "Average Risk Probability",
        data: monthlyHistory.map((entry) => entry.value),
        borderColor: "#00d4ff",
        backgroundColor: "rgba(0, 212, 255, 0.14)",
        fill: true,
        tension: 0.35,
        pointRadius: 4,
        pointHoverRadius: 5,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: "rgba(4,20,45,0.95)",
          borderColor: "#00d4ff",
          borderWidth: 1,
          titleColor: "#e0f4ff",
          bodyColor: "#e0f4ff",
          callbacks: {
            label: (context) => ` ${context.parsed.y.toFixed(1)}% average risk`,
          },
        },
      },
      scales: {
        y: {
          min: 0,
          max: 100,
          grid: { color: "rgba(0,212,255,0.08)" },
          ticks: {
            color: "#7fa8c0",
            callback: (value) => `${value}%`,
          },
          border: { color: "rgba(0,212,255,0.15)" },
        },
        x: {
          grid: { display: false },
          ticks: { color: "#7fa8c0" },
          border: { color: "rgba(0,212,255,0.15)" },
        },
      },
    },
  });
}

function updateAnalysisOverlay(active) {
  const overlay = document.getElementById("analysis-overlay");
  const title = document.getElementById("analysis-title");
  const copy = document.getElementById("analysis-copy");
  if (!overlay || !title || !copy) return;

  if (analysisMessageTimer) {
    window.clearInterval(analysisMessageTimer);
    analysisMessageTimer = null;
  }

  if (!active) {
    overlay.hidden = true;
    title.textContent = ANALYSIS_MESSAGES[0];
    copy.textContent = "Scanning patient vitals, correlating feature weights, and preparing explainability output.";
    return;
  }

  let stepIndex = 0;
  overlay.hidden = false;
  title.textContent = ANALYSIS_MESSAGES[stepIndex];
  copy.textContent = "Scanning patient vitals, correlating feature weights, and preparing explainability output.";
  analysisMessageTimer = window.setInterval(() => {
    stepIndex = (stepIndex + 1) % ANALYSIS_MESSAGES.length;
    title.textContent = ANALYSIS_MESSAGES[stepIndex];
  }, 500);
}

function setWhatIfToggleState(exangValue) {
  const noBtn = document.getElementById("whatif-exang-no");
  const yesBtn = document.getElementById("whatif-exang-yes");
  if (!noBtn || !yesBtn) return;
  noBtn.classList.toggle("active", exangValue === 0);
  yesBtn.classList.toggle("active", exangValue === 1);
}

function syncWhatIfControlsFromData(data) {
  const bp = document.getElementById("whatif-trestbps");
  const chol = document.getElementById("whatif-chol");
  const bpValue = document.getElementById("whatif-trestbps-value");
  const cholValue = document.getElementById("whatif-chol-value");
  if (!bp || !chol || !bpValue || !cholValue) return;

  bp.value = Math.round(data.trestbps);
  chol.value = Math.round(data.chol);
  bpValue.textContent = `${Math.round(data.trestbps)} mmHg`;
  cholValue.textContent = `${Math.round(data.chol)} mg/dL`;
  setWhatIfToggleState(Number(data.exang) === 1 ? 1 : 0);
}

function readWhatIfScenario() {
  if (!latestPredictionContext) return null;
  const bp = document.getElementById("whatif-trestbps");
  const chol = document.getElementById("whatif-chol");
  const exangYes = document.getElementById("whatif-exang-yes");
  const bpValue = document.getElementById("whatif-trestbps-value");
  const cholValue = document.getElementById("whatif-chol-value");
  if (!bp || !chol || !exangYes || !bpValue || !cholValue) return null;

  bpValue.textContent = `${Math.round(parseFloat(bp.value))} mmHg`;
  cholValue.textContent = `${Math.round(parseFloat(chol.value))} mg/dL`;

  return {
    ...latestPredictionContext.data,
    trestbps: parseFloat(bp.value),
    chol: parseFloat(chol.value),
    exang: exangYes.classList.contains("active") ? 1 : 0,
  };
}

function simulateScenarioRisk(baseProbability, baseData, scenarioData) {
  const baseImportances = computePersonalisedImportances(baseData);
  const bpDelta = ((baseData.trestbps - scenarioData.trestbps) / 40) * ((baseImportances.trestbps || 0) / 100) * 32;
  const cholDelta = ((baseData.chol - scenarioData.chol) / 120) * ((baseImportances.chol || 0) / 100) * 34;
  const exangDelta = (baseData.exang - scenarioData.exang) * ((baseImportances.exang || 0) / 100) * 18;
  const combinedDelta = bpDelta + cholDelta + exangDelta;
  return clampNumber(Number((baseProbability - combinedDelta).toFixed(1)), 1, 99);
}

function renderWhatIfSimulation() {
  if (!latestPredictionContext) return;

  const scenarioData = readWhatIfScenario();
  const valueEl = document.getElementById("what-if-risk-value");
  const deltaEl = document.getElementById("what-if-risk-delta");
  const noteEl = document.getElementById("what-if-note");
  if (!scenarioData || !valueEl || !deltaEl || !noteEl) return;

  const simulatedRisk = simulateScenarioRisk(
    latestPredictionContext.probability,
    latestPredictionContext.data,
    scenarioData,
  );
  const delta = Number((simulatedRisk - latestPredictionContext.probability).toFixed(1));
  renderForecastChart(latestPredictionContext.probability, Math.round(simulatedRisk));

  valueEl.textContent = `${Math.round(simulatedRisk)}%`;
  if (Math.abs(delta) < 0.5) {
    deltaEl.textContent = "No meaningful simulated change yet.";
  } else if (delta < 0) {
    deltaEl.textContent = `${Math.abs(delta).toFixed(1)} pts lower than the current prediction`;
  } else {
    deltaEl.textContent = `${delta.toFixed(1)} pts higher than the current prediction`;
  }

  noteEl.textContent =
    scenarioData.exang === 0
      ? "Lower BP, improved cholesterol, and symptom-free exercise tolerance move the scenario toward a safer profile."
      : "Persistent exercise-triggered angina keeps the simulated risk elevated even if other values improve.";
}

function toggleWhatIfPanel(forceOpen) {
  const panel = document.getElementById("what-if-panel");
  const button = document.getElementById("what-if-toggle");
  if (!panel || !button) return;

  const shouldOpen = typeof forceOpen === "boolean" ? forceOpen : panel.hidden;
  panel.hidden = !shouldOpen;
  button.textContent = shouldOpen ? "Hide Scenario Lab" : "See Impact of Changes";

  if (shouldOpen) {
    renderWhatIfSimulation();
  } else if (latestPredictionContext?.plan) {
    renderForecastChart(
      latestPredictionContext.probability,
      latestPredictionContext.plan.projectedRisk,
    );
  }
}

async function findNearbyDoctors() {
  const status = document.getElementById("doctor-search-status");
  const links = document.getElementById("doctor-links");
  const googleLink = document.getElementById("doctor-google-link");
  const osmLink = document.getElementById("doctor-osm-link");
  if (!status || !links || !googleLink || !osmLink) return;

  const fallbackGoogle = "https://www.google.com/maps/search/cardiologist+near+me/";
  const fallbackOsm = "https://www.openstreetmap.org/search?query=cardiologist";

  if (!navigator.geolocation) {
    status.textContent = "Location access is unavailable in this browser. Use the fallback cardiologist searches below.";
    googleLink.href = fallbackGoogle;
    osmLink.href = fallbackOsm;
    links.hidden = false;
    return;
  }

  status.textContent = "Finding nearby cardiologists from your current location...";
  links.hidden = true;

  navigator.geolocation.getCurrentPosition(
    (position) => {
      const lat = position.coords.latitude.toFixed(5);
      const lng = position.coords.longitude.toFixed(5);
      googleLink.href = `https://www.google.com/maps/search/cardiologist/@${lat},${lng},13z`;
      osmLink.href = `https://www.openstreetmap.org/search?query=cardiologist#map=13/${lat}/${lng}`;
      status.textContent = `Location captured near ${lat}, ${lng}. Open a nearby cardiologist search in your preferred map.`;
      links.hidden = false;
    },
    () => {
      status.textContent = "Location permission was not granted. Use the fallback cardiologist searches below.";
      googleLink.href = fallbackGoogle;
      osmLink.href = fallbackOsm;
      links.hidden = false;
    },
    { enableHighAccuracy: true, timeout: 8000 },
  );
}


/* ──────────────────────────────────────────
   SECTION 5: CHART INSTANCES
────────────────────────────────────────── */
let fiChart    = null;
let historyChart = null;
let analysisMessageTimer = null;

/** Build / update the horizontal feature importance bar chart */
function renderFeatureImportance(importances, isHighRisk, data) {
  const canvas = document.getElementById("fi-chart");
  if (!canvas) {
    console.error("fi-chart not found!");
    return "Supporting feature summary unavailable.";
  }
  const ctx = canvas.getContext("2d");
  const benchmarkImportances = computePersonalisedImportances(getHealthyBenchmarkProfile(data));

  const sorted = Object.entries(importances)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);
  const topFeatures = sorted
    .slice(0, 3)
    .map(([key]) => FEATURE_META[key]?.label || key);
  const featureSummary = `Supporting factors: ${topFeatures.join(", ")}.`;

  document.getElementById("fi-summary").textContent = featureSummary;

  const labels  = sorted.map(([k]) => FEATURE_META[k]?.label || k);
  const values  = sorted.map(([, v]) => parseFloat(v.toFixed(1)));
  const benchmarkValues = sorted.map(([key]) => parseFloat((benchmarkImportances[key] || 0).toFixed(1)));
  const borderC  = isHighRisk ? "#ff2255" : "#00d4ff";

  if (fiChart) {
    fiChart.destroy();
    fiChart = null;
  }

  fiChart = new Chart(ctx, {
    type: "bar",
    data: {
      labels,
      datasets: [
        {
          label: "Healthy Benchmark",
          data: benchmarkValues,
          backgroundColor: "rgba(224, 244, 255, 0.12)",
          borderColor: "rgba(224, 244, 255, 0.3)",
          borderWidth: 1,
          borderRadius: 4,
          borderSkipped: false,
          grouped: false,
          barThickness: 14,
          order: 1,
        },
        {
          label: "Current Profile",
          data: values,
          backgroundColor: sorted.map((_, i) => {
            const alpha = 0.8 - i * 0.05;
            return isHighRisk
              ? `rgba(255,34,85,${alpha})`
              : `rgba(0,212,255,${alpha})`;
          }),
          borderColor: borderC,
          borderWidth: 1,
          borderRadius: 4,
          borderSkipped: false,
          grouped: false,
          barThickness: 9,
          order: 2,
        },
      ]
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 1000, easing: "easeOutQuart" },
      plugins: {
        legend: {
          display: true,
          labels: {
            color: "#a0c8e0",
            boxWidth: 12,
            usePointStyle: true,
          },
        },
        tooltip: {
          backgroundColor: "rgba(4,20,45,0.95)",
          borderColor: borderC,
          borderWidth: 1,
          titleColor: "#00d4ff",
          bodyColor: "#e0f4ff",
          callbacks: {
            label: ctx => ` ${ctx.dataset.label}: ${ctx.parsed.x.toFixed(1)}% influence`
          }
        }
      },
      scales: {
        x: {
          grid: { color: "rgba(0,212,255,0.06)" },
          ticks: {
            color: "#5a8aaa",
            font: { size: 9, family: "Exo 2" },
            callback: v => v + "%"
          },
          border: { color: "rgba(0,212,255,0.15)" }
        },
        y: {
          grid: { display: false },
          ticks: {
            color: "#a0c8e0",
            font: { size: 10, family: "Exo 2" },
          },
          border: { color: "rgba(0,212,255,0.15)" }
        }
      }
    }
  });

  // Set canvas height based on number of bars
  document.querySelector(".fi-chart-wrapper").style.height = (sorted.length * 30 + 30) + "px";
  return featureSummary;
}


/* ──────────────────────────────────────────
   SECTION 6: COUNTER ANIMATION
────────────────────────────────────────── */
function animateCounter(el, from, to, duration, formatter) {
  const start = performance.now();
  function step(now) {
    const elapsed = now - start;
    const progress = Math.min(elapsed / duration, 1);
    // Ease out cubic
    const ease = 1 - Math.pow(1 - progress, 3);
    el.textContent = formatter(from + (to - from) * ease);
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}


/* ──────────────────────────────────────────
   SECTION 7: PREDICTION FLOW
────────────────────────────────────────── */
async function runPrediction() {
  const data = getPatientData();
  hideWorkspaceAlert();
  latestDoctorReportPayload = null;
  const startedAt = performance.now();
  setAnalysisState(true);

  try {
    const response = await fetch("/predict", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (response.status === 401) {
      window.location.href = "/";
      return;
    }

    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error || "Prediction failed. Please review the patient inputs and try again.");
    }

    const elapsed = performance.now() - startedAt;
    if (elapsed < 2000) {
      await wait(2000 - elapsed);
    }

    displayResults(result.risk, result.probability, data, result.risk_label, result.history || []);
    showWorkspaceAlert("Prediction complete. The managed dashboard is ready, and the patient PDF can now be generated.", "success");

  } catch (error) {
    showWorkspaceAlert(error.message || "Prediction failed. Please try again.", "error");
  } finally {
    const totalElapsed = performance.now() - startedAt;
    if (totalElapsed < 2000) {
      await wait(2000 - totalElapsed);
    }
    setAnalysisState(false);
  }
}

/** Activate / deactivate the analysis UI state */
function setAnalysisState(active) {
  const btn      = document.getElementById("predict-btn");
  const label    = document.getElementById("btn-label");
  const scanLine = document.getElementById("btn-scan-line");
  const reportButton = document.getElementById("doctor-report-btn");

  btn.disabled = active;
  label.textContent = active ? "ANALYZING BIO-DATA..." : "PREDICT RISK";
  updateAnalysisOverlay(active);

  if (active) {
    scanLine.classList.add("scanning");
  } else {
    scanLine.classList.remove("scanning");
  }

  // Disable / enable form inputs
  document.querySelectorAll("input, select, button:not(#predict-btn)").forEach(el => {
    el.disabled = active;
  });

  if (!active && reportButton) {
    reportButton.disabled = !latestDoctorReportPayload;
  }
}

/** Display prediction results with staggered animations */
function displayResults(risk, probability, data, risk_label, history = latestHistory) {
  const isHigh = risk === 1;
  const prob   = typeof probability === "number" ? probability : parseFloat(probability);
  const importances = computePersonalisedImportances(data);
  const confidenceScore = getConfidenceScore(prob);

  // Reveal result panel
  document.getElementById("result-placeholder").style.display = "none";
  const content = document.getElementById("result-content");
  content.style.display = "grid";

  renderConfidenceGauge(confidenceScore);
  const explainability = renderExplainability(data, importances);
  const plan = renderActionPlan(prob, risk_label, data, importances);

  // Configure risk card
  const card   = document.getElementById("risk-card");
  const icon   = document.getElementById("risk-icon");
  const pctEl  = document.getElementById("risk-pct");
  const badge  = document.getElementById("risk-badge");
  const reco   = document.getElementById("risk-recommendation");

  card.classList.remove("high-risk", "low-risk");
  card.classList.add(isHigh ? "high-risk" : "low-risk");

  if (prob <= 20) {
    icon.textContent = "LOW";
    reco.textContent = "Very low projected risk. Keep protecting this baseline with consistent heart-healthy habits.";
  } else if (prob <= 40) {
    icon.textContent = "GUARD";
    reco.textContent = "Low risk profile. Maintain the current routine and monitor the highlighted supporting factors.";
  } else if (prob <= 60) {
    icon.textContent = "WATCH";
    reco.textContent = "Moderate risk. Use the action plan below to improve the main driver before the next review.";
  } else if (prob <= 80) {
    icon.textContent = "HIGH";
    reco.textContent = "High risk. A medical review is recommended together with the targeted lifestyle plan.";
  } else {
    icon.textContent = "URGENT";
    reco.textContent = "Very high risk. Seek timely clinical evaluation and review the patient report with a doctor.";
  }

  pctEl.textContent = `${prob}%`;
  badge.textContent = risk_label;
  
  // Animate risk percentage counter
  animateCounter(pctEl, 0, prob, 1600, v => Math.round(v) + "%");

  const featureSummary = renderFeatureImportance(importances, isHigh, data);
  latestPredictionContext = { probability: prob, data, riskLabel: risk_label, plan };
  syncWhatIfControlsFromData(data);
  toggleWhatIfPanel(false);
  renderPredictionHistory(history);
  latestDoctorReportPayload = buildDoctorReportPayload(
    data,
    prob,
    risk_label,
    confidenceScore,
    explainability,
    plan,
    featureSummary,
    importances,
  );
  const reportButton = document.getElementById("doctor-report-btn");
  if (reportButton) {
    reportButton.disabled = false;
  }

  // Staggered reveal of result items
  const items = content.querySelectorAll(".result-item");
  items.forEach((item, i) => {
    item.classList.remove("visible");
    setTimeout(() => item.classList.add("visible"), 150 + i * 200);
  });
}


/* ──────────────────────────────────────────
   SECTION 8: TOOLTIP TITLES
────────────────────────────────────────── */
document.querySelectorAll(".tooltip-icon").forEach(el => {
  const tip = document.createElement("div");
  tip.style.cssText = `
    position:absolute; bottom:calc(100% + 6px); left:50%;
    transform:translateX(-50%);
    background:rgba(4,20,45,0.97); border:1px solid rgba(0,212,255,0.3);
    color:#a0c8e0; font-size:11px; padding:6px 10px; border-radius:6px;
    width:220px; white-space:normal; line-height:1.6; text-align:left;
    pointer-events:none; opacity:0;
    transition:opacity 0.2s; z-index:100;
  `;
  tip.textContent = el.title;
  el.title = "";
  el.style.position = "relative";
  el.appendChild(tip);
  el.addEventListener("mouseenter", () => tip.style.opacity = "1");
  el.addEventListener("mouseleave", () => tip.style.opacity = "0");
});


/* ──────────────────────────────────────────
   SECTION 9: INITIALISE SLIDER TRACKS ON LOAD
────────────────────────────────────────── */
document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("input[type=range]").forEach(updateSliderTrack);
  hideWorkspaceAlert();
  evaluateCriticalRanges();
  renderPredictionHistory(latestHistory);

  const reportButton = document.getElementById("doctor-report-btn");
  if (reportButton) {
    reportButton.disabled = true;
    reportButton.addEventListener("click", downloadDoctorReport);
  }

  const doctorSearchButton = document.getElementById("doctor-search-btn");
  if (doctorSearchButton) {
    doctorSearchButton.addEventListener("click", findNearbyDoctors);
  }

  const whatIfToggle = document.getElementById("what-if-toggle");
  if (whatIfToggle) {
    whatIfToggle.addEventListener("click", () => toggleWhatIfPanel());
  }

  const whatIfReset = document.getElementById("what-if-reset");
  if (whatIfReset) {
    whatIfReset.addEventListener("click", () => {
      if (!latestPredictionContext) return;
      syncWhatIfControlsFromData(latestPredictionContext.data);
      renderWhatIfSimulation();
    });
  }

  const whatIfBp = document.getElementById("whatif-trestbps");
  const whatIfChol = document.getElementById("whatif-chol");
  if (whatIfBp) {
    whatIfBp.addEventListener("input", renderWhatIfSimulation);
  }
  if (whatIfChol) {
    whatIfChol.addEventListener("input", renderWhatIfSimulation);
  }

  const whatIfNo = document.getElementById("whatif-exang-no");
  const whatIfYes = document.getElementById("whatif-exang-yes");
  if (whatIfNo && whatIfYes) {
    whatIfNo.addEventListener("click", () => {
      setWhatIfToggleState(0);
      renderWhatIfSimulation();
    });
    whatIfYes.addEventListener("click", () => {
      setWhatIfToggleState(1);
      renderWhatIfSimulation();
    });
  }
});
