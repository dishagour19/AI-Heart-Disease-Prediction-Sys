import hashlib
import hmac
import os
import pickle
import re
import secrets
import sqlite3
import textwrap
import unicodedata
from datetime import datetime, timedelta
from functools import wraps
from pathlib import Path

import pandas as pd
from flask import (
    Flask,
    Response,
    flash,
    jsonify,
    redirect,
    render_template,
    request,
    session,
    url_for,
)

app = Flask(__name__)
app.config["SECRET_KEY"] = os.environ.get("SECRET_KEY", "ai-heart-auth-demo-secret")
app.config["PERMANENT_SESSION_LIFETIME"] = timedelta(days=30)

DATABASE_PATH = Path("auth.db")
PASSWORD_ITERATIONS = 260000
RESET_CODE_TTL_MINUTES = 10
PREDICTION_HISTORY_LIMIT = 60

FEATURE_ORDER = [
    "age",
    "sex",
    "cp",
    "trestbps",
    "chol",
    "fbs",
    "restecg",
    "thalach",
    "exang",
    "oldpeak",
    "slope",
    "ca",
    "thal",
]

FEATURE_LABELS = {
    "age": "Age",
    "sex": "Sex",
    "cp": "Chest Pain Type",
    "trestbps": "Resting Blood Pressure",
    "chol": "Cholesterol",
    "fbs": "Fasting Blood Sugar",
    "restecg": "Resting ECG",
    "thalach": "Max Heart Rate",
    "exang": "Exercise Angina",
    "oldpeak": "ST Depression",
    "slope": "ST Slope",
    "ca": "Major Vessels",
    "thal": "Thalassemia",
}

# This project dataset uses target=0 for disease/high-risk and target=1 for lower-risk.
DISEASE_CLASS = 0


def now_utc():
    return datetime.utcnow()


def get_db_connection():
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row
    return connection


def init_database():
    connection = get_db_connection()
    connection.executescript(
        """
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            full_name TEXT NOT NULL,
            mobile TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS password_resets (
            mobile TEXT PRIMARY KEY,
            code TEXT NOT NULL,
            expires_at TEXT NOT NULL,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS predictions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            probability REAL NOT NULL,
            risk_label TEXT NOT NULL,
            age REAL NOT NULL,
            trestbps REAL NOT NULL,
            chol REAL NOT NULL,
            thalach REAL NOT NULL,
            created_at TEXT NOT NULL,
            FOREIGN KEY(user_id) REFERENCES users(id)
        );

        CREATE INDEX IF NOT EXISTS idx_predictions_user_created_at
        ON predictions(user_id, created_at);
        """
    )
    connection.commit()
    connection.close()


def load_artifacts():
    with open("heart_disease_model.pkl", "rb") as model_file:
        saved = pickle.load(model_file)

    if isinstance(saved, dict):
        model = saved["model"]
        scaler = saved.get("scaler")
        feature_order = saved.get("feature_order", FEATURE_ORDER)
        disease_class = saved.get("disease_class", DISEASE_CLASS)
    else:
        model, scaler = saved
        feature_order = FEATURE_ORDER
        disease_class = DISEASE_CLASS

    return model, scaler, feature_order, disease_class


def normalize_mobile(raw_mobile):
    return re.sub(r"\D", "", raw_mobile or "")


def validate_mobile(mobile):
    return bool(re.fullmatch(r"\d{10}", mobile))


def validate_password(password):
    password = password or ""
    errors = []
    if len(password) < 8:
        errors.append("Password must be at least 8 characters long.")
    if not re.search(r"[A-Z]", password):
        errors.append("Password must include at least one uppercase letter.")
    if not re.search(r"[a-z]", password):
        errors.append("Password must include at least one lowercase letter.")
    if not re.search(r"\d", password):
        errors.append("Password must include at least one number.")
    if not re.search(r"[^A-Za-z0-9]", password):
        errors.append("Password must include at least one special character.")
    return errors


def hash_password(password, salt=None):
    salt_bytes = salt or secrets.token_bytes(16)
    derived_key = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt_bytes,
        PASSWORD_ITERATIONS,
    )
    return f"{PASSWORD_ITERATIONS}${salt_bytes.hex()}${derived_key.hex()}"


def verify_password(password, stored_hash):
    try:
        iterations_raw, salt_hex, digest_hex = stored_hash.split("$", 2)
        iterations = int(iterations_raw)
        salt = bytes.fromhex(salt_hex)
    except (ValueError, TypeError):
        return False

    recalculated = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt,
        iterations,
    ).hex()
    return hmac.compare_digest(recalculated, digest_hex)


def fetch_user_by_mobile(mobile):
    connection = get_db_connection()
    user = connection.execute(
        "SELECT id, full_name, mobile, password_hash FROM users WHERE mobile = ?",
        (mobile,),
    ).fetchone()
    connection.close()
    return user


def fetch_user_by_id(user_id):
    connection = get_db_connection()
    user = connection.execute(
        "SELECT id, full_name, mobile, password_hash FROM users WHERE id = ?",
        (user_id,),
    ).fetchone()
    connection.close()
    return user


def create_prediction(user_id, payload, probability, risk_label):
    timestamp = now_utc().isoformat()
    connection = get_db_connection()
    connection.execute(
        """
        INSERT INTO predictions (user_id, probability, risk_label, age, trestbps, chol, thalach, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            user_id,
            float(probability),
            risk_label,
            float(payload.get("age", 0)),
            float(payload.get("trestbps", 0)),
            float(payload.get("chol", 0)),
            float(payload.get("thalach", 0)),
            timestamp,
        ),
    )
    connection.commit()
    connection.close()


def fetch_prediction_history(user_id, limit=PREDICTION_HISTORY_LIMIT):
    connection = get_db_connection()
    rows = connection.execute(
        """
        SELECT probability, risk_label, age, trestbps, chol, thalach, created_at
        FROM predictions
        WHERE user_id = ?
        ORDER BY created_at DESC
        LIMIT ?
        """,
        (user_id, limit),
    ).fetchall()
    connection.close()
    return list(reversed(rows))


def serialize_prediction_history(rows):
    history = []
    for row in rows:
        history.append(
            {
                "probability": round(float(row["probability"]), 1),
                "risk_label": row["risk_label"],
                "age": round(float(row["age"]), 1),
                "trestbps": round(float(row["trestbps"]), 1),
                "chol": round(float(row["chol"]), 1),
                "thalach": round(float(row["thalach"]), 1),
                "created_at": row["created_at"],
            }
        )
    return history


def create_user(full_name, mobile, password):
    timestamp = now_utc().isoformat()
    connection = get_db_connection()
    connection.execute(
        """
        INSERT INTO users (full_name, mobile, password_hash, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?)
        """,
        (full_name, mobile, hash_password(password), timestamp, timestamp),
    )
    connection.commit()
    connection.close()
    return fetch_user_by_mobile(mobile)


def update_user_password(mobile, password):
    timestamp = now_utc().isoformat()
    connection = get_db_connection()
    connection.execute(
        "UPDATE users SET password_hash = ?, updated_at = ? WHERE mobile = ?",
        (hash_password(password), timestamp, mobile),
    )
    connection.execute("DELETE FROM password_resets WHERE mobile = ?", (mobile,))
    connection.commit()
    connection.close()


def upsert_reset_code(mobile, code):
    timestamp = now_utc()
    expires_at = timestamp + timedelta(minutes=RESET_CODE_TTL_MINUTES)
    connection = get_db_connection()
    connection.execute(
        """
        INSERT INTO password_resets (mobile, code, expires_at, created_at)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(mobile) DO UPDATE SET
            code = excluded.code,
            expires_at = excluded.expires_at,
            created_at = excluded.created_at
        """,
        (mobile, code, expires_at.isoformat(), timestamp.isoformat()),
    )
    connection.commit()
    connection.close()
    return expires_at


def fetch_reset_code(mobile):
    connection = get_db_connection()
    record = connection.execute(
        "SELECT mobile, code, expires_at FROM password_resets WHERE mobile = ?",
        (mobile,),
    ).fetchone()
    connection.close()
    return record


def login_user(user, remember=False):
    session.clear()
    session["user_id"] = user["id"]
    session.permanent = bool(remember)


def current_user():
    user_id = session.get("user_id")
    if not user_id:
        return None
    user = fetch_user_by_id(user_id)
    if not user:
        session.clear()
        return None
    return user


def render_auth_page(active_view="login", form_data=None, reset_mobile=""):
    return render_template(
        "auth.html",
        active_view=active_view,
        form_data=form_data or {},
        reset_mobile=reset_mobile,
    )


def login_required(view):
    @wraps(view)
    def wrapped_view(*args, **kwargs):
        user = current_user()
        if not user:
            if request.method == "POST" or request.path.startswith("/predict") or request.path.startswith("/report"):
                return jsonify({"error": "Authentication required"}), 401
            return redirect(url_for("home"))
        return view(*args, **kwargs)

    return wrapped_view


def build_feature_array(payload):
    values = [float(payload[key]) for key in feature_order]
    features = pd.DataFrame([values], columns=feature_order, dtype=float)
    if scaler is not None:
        features = scaler.transform(features)
    return features


def compute_risk_label(probability):
    if probability <= 20:
        return "Very Low Risk"
    if probability <= 40:
        return "Low Risk"
    if probability <= 60:
        return "Moderate Risk"
    if probability <= 80:
        return "High Risk"
    return "Very High Risk"


def sanitize_pdf_text(value):
    normalized = unicodedata.normalize("NFKD", str(value or ""))
    return normalized.encode("ascii", "ignore").decode("ascii")


def escape_pdf_text(value):
    sanitized = sanitize_pdf_text(value)
    return sanitized.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")


def wrap_pdf_text(value, width=82):
    text = sanitize_pdf_text(value)
    if not text:
        return [""]
    return textwrap.wrap(text, width=width) or [text]


PDF_PAGE_WIDTH = 595.28
PDF_PAGE_HEIGHT = 841.89
PDF_DARK_BG = (0.03, 0.10, 0.19)
PDF_CARD_FILL = (0.96, 0.985, 1.0)
PDF_CARD_STROKE = (0.0, 0.83, 1.0)
PDF_ACCENT = (0.0, 0.831, 1.0)
PDF_ACCENT_DARK = (0.0, 0.455, 0.643)
PDF_HEADER_TEXT = (0.91, 0.969, 1.0)
PDF_LABEL = (0.024, 0.122, 0.216)
PDF_VALUE = (0.275, 0.345, 0.424)
PDF_BODY = (0.227, 0.302, 0.38)
PDF_DIVIDER = (0.82, 0.92, 0.98)


def create_pdf_document(page_streams, page_width=612, page_height=792):
    objects = []

    def add_object(value):
        objects.append(value)
        return len(objects)

    catalog_id = add_object(None)
    pages_id = add_object(None)
    page_ids = []
    content_ids = []

    for stream in page_streams:
        page_ids.append(add_object(None))
        content_ids.append(add_object(None))

    font_regular_id = add_object(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>")
    font_bold_id = add_object(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>")

    for index, stream in enumerate(page_streams):
        content_ids_index = content_ids[index]
        objects[content_ids_index - 1] = (
            f"<< /Length {len(stream)} >>\nstream\n".encode("latin-1")
            + stream
            + b"\nendstream"
        )
        objects[page_ids[index] - 1] = (
            f"<< /Type /Page /Parent {pages_id} 0 R /MediaBox [0 0 {page_width} {page_height}] "
            f"/Contents {content_ids_index} 0 R /Resources << /Font << /F1 {font_regular_id} 0 R /F2 {font_bold_id} 0 R >> >> >>"
        ).encode("latin-1")

    kid_refs = " ".join(f"{page_id} 0 R" for page_id in page_ids)
    objects[pages_id - 1] = f"<< /Type /Pages /Kids [{kid_refs}] /Count {len(page_ids)} >>".encode("latin-1")
    objects[catalog_id - 1] = f"<< /Type /Catalog /Pages {pages_id} 0 R >>".encode("latin-1")

    output = bytearray(b"%PDF-1.4\n%\xe2\xe3\xcf\xd3\n")
    offsets = [0]

    for object_index, value in enumerate(objects, start=1):
        offsets.append(len(output))
        output.extend(f"{object_index} 0 obj\n".encode("latin-1"))
        output.extend(value)
        output.extend(b"\nendobj\n")

    xref_start = len(output)
    output.extend(f"xref\n0 {len(objects) + 1}\n".encode("latin-1"))
    output.extend(b"0000000000 65535 f \n")
    for offset in offsets[1:]:
        output.extend(f"{offset:010d} 00000 n \n".encode("latin-1"))
    output.extend(
        (
            f"trailer\n<< /Size {len(objects) + 1} /Root {catalog_id} 0 R >>\n"
            f"startxref\n{xref_start}\n%%EOF"
        ).encode("latin-1")
    )
    return bytes(output)


def create_text_pdf(lines):
    top_margin = 748
    bottom_margin = 60
    current_y = top_margin
    pages = [[]]

    for font_name, font_size, indent, text, line_height in lines:
        wrapped_lines = wrap_pdf_text(text, width=max(28, 96 - indent // 4))
        for line in wrapped_lines:
            if current_y < bottom_margin:
                pages.append([])
                current_y = top_margin
            pages[-1].append((font_name, font_size, indent, current_y, line))
            current_y -= line_height

    page_streams = []
    for page_lines in pages:
        commands = []
        for font_name, font_size, indent, y_position, text in page_lines:
            commands.append(
                f"BT /{font_name} {font_size} Tf 1 0 0 1 {indent} {y_position} Tm ({escape_pdf_text(text)}) Tj ET"
            )
        page_streams.append("\n".join(commands).encode("latin-1"))

    return create_pdf_document(page_streams, page_width=612, page_height=792)


def rgb_fill(color):
    return f"{color[0]:.3f} {color[1]:.3f} {color[2]:.3f} rg"


def rgb_stroke(color):
    return f"{color[0]:.3f} {color[1]:.3f} {color[2]:.3f} RG"


def estimate_pdf_wrap_width(width, font_size):
    return max(16, int(width / max(font_size * 0.52, 1)))


def format_pdf_timestamp(value=None):
    dt = value or datetime.now()
    hour = dt.hour % 12 or 12
    suffix = "am" if dt.hour < 12 else "pm"
    return f"{dt.month}/{dt.day}/{dt.year}, {hour}:{dt.minute:02d}:{dt.second:02d} {suffix}"


def format_pdf_reading(key, value):
    try:
        numeric = float(value)
    except (TypeError, ValueError):
        return sanitize_pdf_text(value or "N/A")

    if key == "age":
        return f"{round(numeric)} years"
    if key == "sex":
        return "Male" if int(numeric) == 1 else "Female"
    if key == "cp":
        return {
            0: "Typical angina",
            1: "Atypical angina",
            2: "Non-anginal pain",
            3: "Asymptomatic",
        }.get(int(numeric), str(value))
    if key == "trestbps":
        return f"{round(numeric)} mmHg"
    if key == "chol":
        return f"{round(numeric)} mg/dL"
    if key == "fbs":
        return "Elevated glucose" if int(numeric) == 1 else "Normal glucose"
    if key == "restecg":
        return {
            0: "Normal ECG",
            1: "ST-T abnormality",
            2: "LV hypertrophy",
        }.get(int(numeric), str(value))
    if key == "thalach":
        return f"{round(numeric)} bpm"
    if key == "exang":
        return "Exercise angina present" if int(numeric) == 1 else "No angina"
    if key == "oldpeak":
        return f"ST {numeric:.1f}"
    if key == "slope":
        return {
            0: "Upsloping",
            1: "Flat",
            2: "Downsloping",
        }.get(int(numeric), str(value))
    if key == "ca":
        return f"{round(numeric)} vessels"
    if key == "thal":
        return {
            1: "Normal",
            2: "Fixed defect",
            3: "Reversible defect",
        }.get(int(numeric), str(value))
    return sanitize_pdf_text(value)


class PdfCanvas:
    def __init__(self, page_width=PDF_PAGE_WIDTH, page_height=PDF_PAGE_HEIGHT):
        self.page_width = page_width
        self.page_height = page_height
        self.commands = []

    def _y(self, top):
        return self.page_height - top

    def rect(self, x, top, width, height, fill=None, stroke=None, line_width=1):
        y = self.page_height - top - height
        if line_width:
            self.commands.append(f"{line_width:.3f} w")
        if fill and stroke:
            self.commands.append(rgb_fill(fill))
            self.commands.append(rgb_stroke(stroke))
            self.commands.append(f"{x:.2f} {y:.2f} {width:.2f} {height:.2f} re B")
        elif fill:
            self.commands.append(rgb_fill(fill))
            self.commands.append(f"{x:.2f} {y:.2f} {width:.2f} {height:.2f} re f")
        elif stroke:
            self.commands.append(rgb_stroke(stroke))
            self.commands.append(f"{x:.2f} {y:.2f} {width:.2f} {height:.2f} re S")

    def line(self, x1, top, x2, color=None, line_width=1):
        y = self._y(top)
        self.commands.append(f"{line_width:.3f} w")
        if color:
            self.commands.append(rgb_stroke(color))
        self.commands.append(f"{x1:.2f} {y:.2f} m {x2:.2f} {y:.2f} l S")

    def text(self, x, top, text, font="F1", size=10, color=None):
        if color:
            self.commands.append(rgb_fill(color))
        self.commands.append(
            f"BT /{font} {size} Tf 1 0 0 1 {x:.2f} {self._y(top):.2f} Tm ({escape_pdf_text(text)}) Tj ET"
        )

    def paragraph(self, x, top, width, text, font="F1", size=10, color=None, line_height=14):
        current_top = top
        for line in wrap_pdf_text(text, width=estimate_pdf_wrap_width(width, size)):
            self.text(x, current_top, line, font=font, size=size, color=color)
            current_top += line_height
        return current_top


def draw_section_box(page, x, top, width, height, title):
    page.rect(x, top, width, height, fill=PDF_CARD_FILL, stroke=PDF_CARD_STROKE, line_width=1)
    page.text(x + 16, top + 24, title, font="F2", size=13, color=PDF_ACCENT_DARK)
    page.line(x + 16, top + 34, x + width - 16, color=PDF_CARD_STROKE, line_width=0.8)


def draw_footer(page, patient_name, page_number, total_pages):
    page.line(46, 804, 549, color=PDF_DIVIDER, line_width=0.7)
    footer = f"AI Heart Disease Prediction Report  |  {sanitize_pdf_text(patient_name)}  |  Page {page_number} of {total_pages}"
    page.text(46, 820, footer, font="F1", size=9, color=PDF_BODY)


def draw_label_value_pairs(page, x, top, rows, value_x=None, value_width=130, row_gap=18):
    current_top = top
    resolved_value_x = value_x if value_x is not None else x + 92
    for label, value in rows:
        page.text(x, current_top, label, font="F2", size=10, color=PDF_LABEL)
        paragraph_end = page.paragraph(
            resolved_value_x,
            current_top,
            value_width,
            value,
            font="F1",
            size=10,
            color=PDF_VALUE,
            line_height=12,
        )
        current_top = paragraph_end + row_gap - 12
    return current_top


def build_report_pdf(user, payload):
    patient_inputs = payload.get("patient_inputs") or {}
    patient_name = payload.get("patient_name") or user["full_name"]
    patient_age = payload.get("patient_age", patient_inputs.get("age", "N/A"))
    risk_probability = payload.get("risk_probability", "N/A")
    risk_label = payload.get("risk_label", "N/A")
    confidence_score = payload.get("confidence_score", "N/A")
    primary_goal = payload.get("primary_goal", "N/A")
    goal_summary = payload.get("goal_summary", "Goal summary unavailable.")
    explainability_text = payload.get("explainability_text", "Explainability summary unavailable.")
    risk_pattern = payload.get("risk_pattern") or ("Higher-risk pattern" if str(risk_label).lower().startswith("high") else "Lower-risk pattern")
    top_drivers = payload.get("top_diagnostic_drivers") or []
    lifestyle_tips = payload.get("lifestyle_tips") or []
    doctor_questions = payload.get("doctor_questions") or []
    specific_requirements = payload.get("specific_requirements") or []
    forecast_copy = payload.get("forecast_copy", "Forecast unavailable.")
    current_risk = payload.get("current_risk", risk_probability)
    projected_risk = payload.get("projected_risk", "N/A")
    report_note = payload.get(
        "report_note",
        "This PDF is intended to help organize a follow-up conversation and does not replace professional clinical judgment or emergency medical advice.",
    )
    note_copy = f"{explainability_text} {report_note}".strip()

    header_meta = f"Age {patient_age} | {risk_pattern} | Generated {format_pdf_timestamp()}"
    overview_rows = [
        ("Patient Name:", sanitize_pdf_text(patient_name)),
        ("Age:", sanitize_pdf_text(format_pdf_reading("age", patient_age))),
        ("Sex:", format_pdf_reading("sex", patient_inputs.get("sex", 1))),
        ("Chest Pain Type:", format_pdf_reading("cp", patient_inputs.get("cp", 0))),
        ("Resting BP:", format_pdf_reading("trestbps", patient_inputs.get("trestbps", 0))),
        ("Cholesterol:", format_pdf_reading("chol", patient_inputs.get("chol", 0))),
    ]
    summary_rows = [
        ("Risk Label:", sanitize_pdf_text(risk_label)),
        ("Risk Probability:", f"{risk_probability}%"),
        ("Model Confidence:", f"{confidence_score}%"),
        ("Primary Goal:", sanitize_pdf_text(primary_goal)),
    ]
    snapshot_rows = [
        (f"{FEATURE_LABELS.get(key, key)}:", format_pdf_reading(key, patient_inputs[key]))
        for key in FEATURE_ORDER
        if key in patient_inputs
    ]

    page_one = PdfCanvas()
    page_one.rect(0, 0, PDF_PAGE_WIDTH, PDF_PAGE_HEIGHT, fill=(1, 1, 1))
    page_one.rect(46, 40, 503, 88, fill=PDF_DARK_BG)
    page_one.text(62, 74, "AI Heart Disease Prediction Report", font="F2", size=20, color=PDF_ACCENT)
    page_one.text(62, 96, sanitize_pdf_text(patient_name), font="F2", size=14, color=PDF_HEADER_TEXT)
    page_one.text(62, 114, header_meta, font="F1", size=10, color=(0.576, 0.741, 0.843))

    draw_section_box(page_one, 46, 150, 236, 178, "Patient Overview")
    draw_label_value_pairs(page_one, 62, 206, overview_rows, value_x=160, value_width=102, row_gap=18)

    draw_section_box(page_one, 300, 150, 249, 178, "Prediction Summary")
    summary_end = draw_label_value_pairs(page_one, 316, 206, summary_rows[:3], value_x=418, value_width=110, row_gap=18)
    summary_end = draw_label_value_pairs(page_one, 316, summary_end + 4, summary_rows[3:], value_x=418, value_width=110, row_gap=18)
    page_one.paragraph(316, summary_end + 8, 213, goal_summary, font="F1", size=11, color=PDF_BODY, line_height=14)

    draw_section_box(page_one, 46, 350, 503, 144, "Top Diagnostic Drivers")
    current_top = 404
    if top_drivers:
        for driver in top_drivers[:5]:
            if isinstance(driver, dict):
                line = f"- {driver.get('label', 'Driver')}: {driver.get('influence', '0')}% influence | Reading: {driver.get('reading', 'N/A')}"
            else:
                line = f"- {driver}"
            current_top = page_one.paragraph(62, current_top, 472, line, font="F1", size=11, color=PDF_BODY, line_height=15) + 5
    else:
        page_one.paragraph(62, current_top, 472, "Supporting driver details were not available for this report.", font="F1", size=11, color=PDF_BODY, line_height=15)

    draw_section_box(page_one, 46, 510, 503, 146, "Lifestyle Recommendations")
    current_top = 564
    if lifestyle_tips:
        for tip in lifestyle_tips[:3]:
            current_top = page_one.paragraph(62, current_top, 472, f"- {tip}", font="F1", size=11, color=PDF_BODY, line_height=15) + 6
    else:
        page_one.paragraph(62, current_top, 472, "Lifestyle recommendations were not available for this report.", font="F1", size=11, color=PDF_BODY, line_height=15)

    draw_section_box(page_one, 46, 672, 503, 108, "Trend Forecast")
    page_one.text(62, 724, "Current Risk:", font="F2", size=10, color=PDF_LABEL)
    page_one.text(62, 752, f"{current_risk}%", font="F2", size=22, color=PDF_ACCENT_DARK)
    page_one.text(262, 724, "Projected Risk:", font="F2", size=10, color=PDF_LABEL)
    page_one.text(262, 752, f"{projected_risk}%", font="F2", size=22, color=PDF_ACCENT_DARK)
    page_one.paragraph(62, 770, 472, forecast_copy, font="F1", size=10, color=PDF_BODY, line_height=13)
    draw_footer(page_one, patient_name, 1, 2)

    page_two = PdfCanvas()
    page_two.rect(0, 0, PDF_PAGE_WIDTH, PDF_PAGE_HEIGHT, fill=(1, 1, 1))
    page_two.rect(46, 40, 503, 88, fill=PDF_DARK_BG)
    page_two.text(62, 74, "AI Heart Disease Prediction Report", font="F2", size=20, color=PDF_ACCENT)
    page_two.text(62, 96, sanitize_pdf_text(patient_name), font="F2", size=14, color=PDF_HEADER_TEXT)
    page_two.text(62, 114, header_meta, font="F1", size=10, color=(0.576, 0.741, 0.843))

    draw_section_box(page_two, 46, 150, 503, 166, "Questions For Cardiologist")
    current_top = 204
    if doctor_questions:
        for question in doctor_questions[:3]:
            current_top = page_two.paragraph(62, current_top, 472, f"- {question}", font="F1", size=11, color=PDF_BODY, line_height=15) + 6
    else:
        page_two.paragraph(62, current_top, 472, "No follow-up questions were attached to this report.", font="F1", size=11, color=PDF_BODY, line_height=15)

    draw_section_box(page_two, 46, 332, 503, 110, "Specific Requirements")
    current_top = 386
    if specific_requirements:
        for item in specific_requirements[:3]:
            current_top = page_two.paragraph(62, current_top, 472, f"- {item}", font="F1", size=10, color=PDF_BODY, line_height=13) + 5
    else:
        page_two.paragraph(62, current_top, 472, "No specific follow-up requirements were attached to this report.", font="F1", size=10, color=PDF_BODY, line_height=13)

    draw_section_box(page_two, 46, 458, 503, 242, "Clinical Input Snapshot")
    draw_label_value_pairs(page_two, 62, 512, snapshot_rows, value_x=200, value_width=318, row_gap=14)

    draw_section_box(page_two, 46, 716, 503, 60, "Report Note")
    page_two.paragraph(62, 762, 472, note_copy, font="F1", size=9, color=PDF_BODY, line_height=11)
    draw_footer(page_two, patient_name, 2, 2)

    page_streams = [
        "\n".join(page_one.commands).encode("latin-1"),
        "\n".join(page_two.commands).encode("latin-1"),
    ]
    return create_pdf_document(page_streams, page_width=PDF_PAGE_WIDTH, page_height=PDF_PAGE_HEIGHT)


model, scaler, feature_order, disease_class = load_artifacts()
init_database()


@app.route("/")
def home():
    if current_user():
        return redirect(url_for("dashboard"))
    return render_auth_page(active_view="login")


@app.post("/signup")
def signup():
    full_name = " ".join((request.form.get("full_name") or "").split())
    mobile = normalize_mobile(request.form.get("mobile"))
    password = request.form.get("password") or ""
    form_data = {"full_name": full_name, "mobile": mobile}

    errors = []
    if not full_name:
        errors.append("Full name is required.")
    if not validate_mobile(mobile):
        errors.append("Mobile number must contain exactly 10 digits.")
    if request.form.get("terms") != "on":
        errors.append("You must accept the Terms and Conditions.")
    errors.extend(validate_password(password))

    if fetch_user_by_mobile(mobile):
        errors.append("An account with this mobile number already exists.")

    if errors:
        for message in errors:
            flash(message, "error")
        return render_auth_page(active_view="signup", form_data=form_data)

    user = create_user(full_name, mobile, password)
    login_user(user, remember=True)
    flash("Signup complete. Your patient workspace is ready.", "success")
    return redirect(url_for("dashboard"))


@app.post("/login")
def login():
    mobile = normalize_mobile(request.form.get("mobile"))
    password = request.form.get("password") or ""
    remember_me = request.form.get("remember_me") == "on"
    form_data = {"mobile": mobile}

    user = fetch_user_by_mobile(mobile)
    if not validate_mobile(mobile) or not user or not verify_password(password, user["password_hash"]):
        flash("Invalid mobile number or password.", "error")
        return render_auth_page(active_view="login", form_data=form_data)

    login_user(user, remember=remember_me)
    flash("Login successful. Welcome back.", "success")
    return redirect(url_for("dashboard"))


@app.post("/forgot-password/send-code")
def send_reset_code():
    mobile = normalize_mobile(request.form.get("mobile"))
    form_data = {"mobile": mobile}

    if not validate_mobile(mobile):
        flash("Enter a valid 10-digit mobile number to continue.", "error")
        return render_auth_page(active_view="reset_request", form_data=form_data)

    user = fetch_user_by_mobile(mobile)
    if not user:
        flash("No account was found for that mobile number.", "error")
        return render_auth_page(active_view="reset_request", form_data=form_data)

    reset_code = f"{secrets.randbelow(1000000):06d}"
    expires_at = upsert_reset_code(mobile, reset_code)
    flash(
        f"Demo reset code sent. Use OTP {reset_code} before {expires_at.strftime('%I:%M %p')} UTC.",
        "info",
    )
    return render_auth_page(
        active_view="reset_confirm",
        form_data={"mobile": mobile},
        reset_mobile=mobile,
    )


@app.post("/forgot-password/reset")
def reset_password():
    mobile = normalize_mobile(request.form.get("mobile"))
    code = normalize_mobile(request.form.get("code"))[:6]
    new_password = request.form.get("new_password") or ""
    form_data = {"mobile": mobile}

    errors = []
    if not validate_mobile(mobile):
        errors.append("Mobile number must contain exactly 10 digits.")
    if not re.fullmatch(r"\d{6}", code):
        errors.append("Reset code must contain exactly 6 digits.")
    errors.extend(validate_password(new_password))

    user = fetch_user_by_mobile(mobile)
    reset_record = fetch_reset_code(mobile)
    if not user or not reset_record:
        errors.append("No active reset workflow was found for that mobile number.")
    elif now_utc() > datetime.fromisoformat(reset_record["expires_at"]):
        errors.append("That reset code has expired. Please request a new code.")
    elif reset_record["code"] != code:
        errors.append("The reset code does not match.")

    if errors:
        for message in errors:
            flash(message, "error")
        return render_auth_page(
            active_view="reset_confirm",
            form_data=form_data,
            reset_mobile=mobile,
        )

    update_user_password(mobile, new_password)
    flash("Password updated successfully. You can now log in with your new password.", "success")
    return render_auth_page(active_view="login", form_data={"mobile": mobile})


@app.route("/logout")
def logout():
    session.clear()
    flash("You have been signed out.", "info")
    return redirect(url_for("home"))


@app.route("/dashboard")
@login_required
def dashboard():
    user = current_user()
    prediction_history = serialize_prediction_history(fetch_prediction_history(user["id"]))
    return render_template("index.html", user=user, prediction_history=prediction_history)


@app.route("/predict", methods=["POST"])
@login_required
def predict():
    try:
        data = request.get_json()
        if not data:
            return jsonify({"error": "Missing JSON payload"}), 400

        user = current_user()
        features = build_feature_array(data)
        class_probabilities = model.predict_proba(features)[0]
        disease_index = list(model.classes_).index(disease_class)
        disease_probability = round(float(class_probabilities[disease_index]) * 100, 1)
        risk = int(disease_probability >= 50)
        risk_label = compute_risk_label(disease_probability)
        create_prediction(user["id"], data, disease_probability, risk_label)
        history = serialize_prediction_history(fetch_prediction_history(user["id"]))

        return jsonify(
            {
                "risk": risk,
                "probability": disease_probability,
                "risk_label": risk_label,
                "history": history,
            }
        )

    except KeyError as error:
        return jsonify({"error": f"Missing field: {error.args[0]}"}), 400
    except ValueError as error:
        return jsonify({"error": f"Invalid numeric input: {error}"}), 400
    except Exception as error:
        print("Prediction error:", error)
        return jsonify({"error": str(error)}), 500


@app.post("/report/pdf")
@login_required
def download_report_pdf():
    payload = request.get_json() or {}
    user = current_user()
    pdf_bytes = build_report_pdf(user, payload)
    file_name = f"heart-risk-report-{user['mobile']}-{now_utc().strftime('%Y%m%d-%H%M%S')}.pdf"
    return Response(
        pdf_bytes,
        mimetype="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{file_name}"'},
    )


if __name__ == "__main__":
    app.run(debug=True, port=5000)
