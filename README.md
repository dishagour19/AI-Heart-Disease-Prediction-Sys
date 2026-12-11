# AI Heart Disease Prediction System

A web-based heart disease risk prediction system that uses clinical parameters and machine learning to support early cardiovascular screening. The system collects 13 patient attributes and applies a Random Forest model built with Python and scikit-learn to estimate risk, with a reported test accuracy of 83.61%.

## 📖 Overview

Manual heart risk assessment takes time, and basic calculators usually give a one-time score with no history or explanation. This project combines prediction, explanation, trend tracking and reporting in one secure web application.

### Objectives

- Predict heart disease risk from clinical parameters in real time
- Help users understand what drives each result
- Keep a history of predictions for trend tracking
- Show how changed values may affect projected risk
- Produce a report patients can take to a doctor

## 📑 Table of Contents

- [Overview](#-overview)
- [Features](#-features)
- [Architecture](#️-architecture)
- [System Workflow](#-system-workflow)
- [Installation](#-installation)
- [Project Structure](#-project-structure)
- [Database Design](#️-database-design)
- [ML Prediction Model](#-ml-prediction-model)
- [Testing](#-testing)
- [Troubleshooting](#-troubleshooting)
- [Future Scope](#-future-scope)

## 📖 Overview

This full-stack application combines a predictive model, secure login, patient data entry, trend visualization, what-if analysis and PDF reporting in one interface. It is intended for patients, students and healthcare-oriented users who want risk information in a clear form.

### Problem

- Manual assessment is slow and depends on individual interpretation
- Basic calculators give a one-time score with no history
- Many tools do not explain why a risk is high or low
- Results are hard to share with doctors in a structured form

### Solution

- Machine learning risk estimate from 13 clinical attributes
- Saved history for every user, with charts
- Explainability cards and feature importance
- Structured PDF report with questions for the cardiologist

### Objectives

- Provide secure and user-friendly heart disease risk screening
- Generate risk probability and category in real time
- Help users understand how changed values may affect projected risk

## 🌐 Demo

Run it on your own machine: http://127.0.0.1:5000 (see [Installation](#-installation))

**How to Use the Demo:**

1. **Sign up or log in** - Use your mobile number and password
2. **Enter patient data** - Fill in the clinical intake form
3. **Run the prediction** - Submit the form to analyse the data
4. **View results** - See a detailed risk analysis including:
   - Risk probability and risk label
   - Confidence score
   - Main factors behind the result
   - Lifestyle recommendations
5. **Download the report** - Save a PDF to discuss with your doctor

## 🚀 Features

### Core Capabilities

- **Risk Prediction:** Real-time estimate from clinical parameters
- **Machine Learning:** scikit-learn RandomForestClassifier
- **83.61% Accuracy:** Measured on an 80:20 train-test split
- **Secure Authentication:** Signup, login and password reset (OTP simulation)
- **History Tracking:** Past predictions shown as trend charts
- **PDF Reports:** Downloadable summary for clinical discussion

### Analysis Tools

- ✅ Explainability cards and feature importance chart
- ✅ What-if simulation
- ✅ Healthy range indicators
- ✅ Emergency alerts for dangerous values
- ✅ Nearby cardiologist search

## 🏗️ Architecture

### Frontend

- **HTML/CSS/JavaScript:** Responsive dark-mode medical dashboard
- **Chart.js:** History and feature importance charts
- **Interactive Dashboard:** Risk insights and what-if analysis

### Backend

- **Python/Flask:** Routes, sessions and validation
- **ML Engine:** Random Forest inference using `predict_proba()`
- **PDF Generator:** Patient report creation

### Data Storage

- **SQLite:** Users, password resets and prediction history
- **Pickle:** Trained model stored in `heart_disease_model.pkl`

### Data Flow

```text
User -> Login / Signup -> Intake Form -> Validation -> /predict (Flask)
     -> Random Forest Model -> SQLite History -> Dashboard -> PDF Report
```

## 📂 Project Structure

```text
├── app.py                  # Flask app, authentication, database, PDF reports
├── train_model.py          # Model training
├── dataset.csv             # Training data
├── heart_disease_model.pkl # Saved model
├── templates/
│   ├── auth.html           # Login and signup
│   └── index.html          # Dashboard
├── static/
│   ├── auth.css, auth.js
│   └── styles.css, script.js
├── docs/                   # Project report PDF
├── LICENSE
└── README.md
```

## 💻 System Requirements

- **Processor:** Intel Core i3/i5 or AMD equivalent
- **RAM:** 4 GB minimum, 8 GB recommended
- **Storage:** 2 GB free space
- **Display:** 1366 x 768 or higher
- **Browser:** Chrome, Edge or another modern browser
- **Internet:** Needed for installation, fonts, Chart.js and map links

## 🔄 System Workflow

```text
User
  |
  v
Login / Signup / Password Reset
  |
  v
Clinical Intake Form
  |
  v
Validation (range + format)
  |
  v
Flask /predict  <-->  Random Forest Model
  |
  v
SQLite (prediction history)
  |
  v
Dashboard (risk, charts, what-if)
  |
  v
PDF Report
```

## 📦 Installation

### Prerequisites

- Python 3.11+
- pip

### Setup

1. Clone the repository:

```bash
git clone https://github.com/dishagour19/YOUR-REPO-NAME.git
cd YOUR-REPO-NAME
```

2. Install dependencies:

```bash
pip install flask==3.1.2 pandas==3.0.0 scikit-learn==1.8.0
```

3. Train the model (optional, requires `dataset.csv`):

```bash
python train_model.py
```

4. Start the server:

```bash
python app.py
```

5. Access the application: open http://127.0.0.1:5000

## 📁 Project Structure

```text
├── app.py              # Flask app, auth, database, routes, PDF report
├── train_model.py      # Model training
├── dataset.csv         # Training data
├── heart_disease_model.pkl
├── generate_project_report_pdf.py
├── templates/
│   ├── auth.html
│   └── index.html
├── static/
│   ├── auth.css
│   ├── auth.js
│   ├── styles.css
│   └── script.js
└── docs/
    └── AI_Heart_Disease_Project_Report.pdf
```

## 💻 System Requirements

| Component | Requirement |
|---|---|
| Processor | Intel Core i3/i5 or AMD equivalent |
| RAM | 4 GB minimum, 8 GB recommended |
| Storage | 2 GB free |
| Display | 1366 x 768 or higher |
| Browser | Chrome, Edge or any modern browser |

## 🎯 Usage

### Patient Prediction

1. Fill in the patient intake form
2. Submit it for prediction
3. Review the risk analysis
4. Download the PDF report

### Dashboard

- Track risk history over time
- Try different values in the what-if panel
- Check which features matter most

### Report Contents

- Patient name and age
- Risk label, probability and model confidence
- Diagnostic drivers and follow-up requirements
- Lifestyle recommendations and trend forecast
- Questions for the cardiologist
- Clinical input snapshot

## 🔧 API Endpoints

Both require a logged-in user.

### Predict Risk

```
POST /predict
Content-Type: application/json
```

Returns the heart disease risk for the submitted clinical data

### PDF Report

```
/report/pdf
```

Generates the downloadable patient report

## 🗄️ Database Design

| Table | Fields |
|---|---|
| `users` | id, full_name, mobile (unique), password_hash, created_at, updated_at |
| `password_resets` | mobile, code, expires_at, created_at |
| `predictions` | id, user_id, probability, risk_label, age, trestbps, chol, thalach, created_at |

One user can have many predictions. Each mobile number has at most one active reset code. The design follows Third Normal Form (3NF).

## 🧠 ML Prediction Model

### 1. Input Features

| Feature | Meaning |
|---|---|
| `age` | Age |
| `sex` | Sex |
| `cp` | Chest pain type |
| `trestbps` | Resting blood pressure |
| `chol` | Cholesterol |
| `fbs` | Fasting blood sugar |
| `restecg` | Resting ECG result |
| `thalach` | Maximum heart rate |
| `exang` | Exercise-induced angina |
| `oldpeak` | ST depression |
| `slope` | ST slope |
| `ca` | Number of major vessels |
| `thal` | Thalassemia |

### 2. Model Configuration

- Trees: 300
- Maximum depth: 8
- Minimum samples to split: 4
- Minimum samples per leaf: 2
- Random state: 42

### Training Process

1. Load `dataset.csv` (303 records)
2. Select the 13 features and the `target` column
3. Split 80:20, stratified by target
4. Train the Random Forest (no feature scaling needed)
5. Measure accuracy on the test set
6. Save the model, feature order and disease class (`0`) to `heart_disease_model.pkl`

### 3. Risk Output

- Probability of heart disease
- Risk label based on probability ranges

### 4. Training Process

- Load `dataset.csv` and select the 13 features in a fixed order
- Split 80:20, stratified by target, so both sets keep the class balance
- Train without feature scaling, which Random Forest does not need
- Save the model, feature order and disease class (`0`) with pickle

## 🗄️ Database Design

| Table | Stores | Key Fields |
|---|---|---|
| `users` | Accounts | `id`, `full_name`, `mobile`, `password_hash` |
| `password_resets` | Active reset codes | `mobile`, `code`, `expires_at` |
| `predictions` | Risk history | `id`, `user_id`, `probability`, `risk_label` |

One user can have many predictions. The design follows Third Normal Form (3NF).

## 🔐 Security Features

- PBKDF2-HMAC-SHA256 password hashing
- Session-based route protection
- Mobile number must be exactly 10 digits
- Password needs 8+ characters with uppercase, lowercase, number and special character
- Terms and Conditions must be accepted at signup
- 6-digit reset code
- Expiring password reset codes
- Server-side input validation

### Password Rules

- At least 8 characters
- Uppercase, lowercase, number and special character
- Mobile number of exactly 10 digits, reset code of 6 digits

## 🧪 Testing

- Manual functional testing of signup, login, reset, prediction and PDF download
- Route and input validation checks
- Syntax checks:

```bash
python -m py_compile app.py
node --check static/script.js
node --check static/auth.js
```

## 📊 Performance Metrics

- **Test Accuracy:** 83.61%
- **Dataset:** UCI Heart Disease, 303 records
- **Train-Test Split:** 80:20, stratified

Accuracy is from a single test split. Precision, recall and clinical validation have not been reported.

## 🧪 Testing

Testing combined manual functional testing, route validation and syntax checks.

| Test Area | Expected Result |
|---|---|
| Invalid mobile or weak password | Signup rejected |
| Wrong credentials | Login rejected |
| No session | Protected routes return an error |
| Missing or invalid data | Prediction rejected |
| Successful prediction | Results shown and history updated |
| Report request | PDF downloads |

```bash
python -m py_compile app.py
node --check static/script.js
node --check static/auth.js
```

## 🛠️ Technologies

- **Frontend:** HTML5, CSS3, JavaScript, Chart.js
- **Backend:** Python, Flask
- **ML:** scikit-learn, pandas
- **Database:** SQLite

## 🔮 Future Enhancements

- Automated unit, API and browser tests
- Precision, recall and other evaluation metrics
- Production deployment

## 🚀 Deployment

The application currently runs locally. It can be hosted on any platform that supports Python and Flask. For public hosting, use a production server and review the security settings first.

## 🩺 Troubleshooting

- **`ModuleNotFoundError`:** install the dependencies again in the active environment
- **Model fails to load:** use scikit-learn 1.8.0, or retrain with `python train_model.py`
- **`dataset.csv` not found:** run the training script from the project folder
- **Charts not showing:** check your internet connection, as Chart.js loads from a CDN

## 🔮 Future Scope

- Automated unit and API tests
- Precision, recall and other evaluation metrics
- Browser automation tests

## 📝 Documentation

- [Project Report (PDF)](./docs/AI_Heart_Disease_Project_Report.pdf)

## 📝 License

This project is licensed under the **MIT License**. You may use, copy, modify and distribute it, as long as the copyright and license notice are kept. It comes with no warranty. See [LICENSE](./LICENSE) for the full text.

## 🤝 Contributing

Contributions are welcome! If you would like to improve the AI Heart Disease Prediction System, fix bugs, enhance the user interface, or add new features, feel free to contribute.

### How to Contribute

1. **Fork** this repository.
2. **Clone** your fork:
   ```bash
   git clone https://github.com/your-username/AI-Heart-Disease-Prediction.git
   ```
3. **Create a new branch:**
   ```bash
   git checkout -b feature/your-feature-name
   ```
4. Make your changes and test them properly.
5. **Commit your changes:**
   ```bash
   git commit -m "Add: describe your changes"
   ```
6. **Push your branch:**
   ```bash
   git push origin feature/your-feature-name
   ```
7. Open a **Pull Request** with a clear description of your changes.

### Contribution Guidelines

- Write clean, readable, and maintainable code.
- Follow the existing project structure and coding style.
- Test your changes before submitting a pull request.
- Clearly describe bug fixes and new features.
- Do not include sensitive information, credentials, or personal data.
- Avoid making unsupported medical or diagnostic claims.

For major changes, please open an issue first to discuss what you would like to change.

Thank you for helping improve this project! ❤️

## 📧 Support

For issues and questions:

- 🐛 Report Issues: use the GitHub Issues tab of this repository
- 👤 GitHub: [dishagour19](https://github.com/dishagour19)

## 🎓 Learn More

- [UCI Heart Disease Dataset](https://archive.ics.uci.edu/dataset/45/heart+disease)
- [Flask Documentation](https://flask.palletsprojects.com/)
- [RandomForestClassifier](https://scikit-learn.org/stable/modules/generated/sklearn.ensemble.RandomForestClassifier.html)

## ⭐ Star History

If you find this project useful, please consider giving it a star! ⭐

---

> ⚠️ This is an academic decision-support project, not a substitute for professional medical diagnosis.

**Built with ❤️ for preventive healthcare**

**Author:** [Disha Gour](https://github.com/dishagour19)

**License:**

This project is licensed under the MIT License.
See the [LICENSE](LICENSE) file for details.
