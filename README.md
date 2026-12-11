# AI Heart Disease Prediction System - Project Report

Project Report PDF: [Download the PDF version](./docs/AI_Heart_Disease_Project_Report.pdf)

Project Snapshot:
- Project Name: AI Heart Disease Prediction System
- Technology Stack: Flask, Python, SQLite, HTML, CSS, JavaScript, Chart.js, pandas, scikit-learn
- Machine Learning Model: RandomForestClassifier
- Dataset Used: UCI Heart Disease dataset with 303 records and 13 predictive attributes plus 1 target field
- Reported Test Accuracy: 83.61% using an 80:20 train-test split from `train_model.py`

This report is based on the current implemented system in `app.py`, `train_model.py`, `templates/`, and `static/`.

# Chapter 1. Introduction

## 1.1 Project Overview

The AI Heart Disease Prediction System is a full-stack web application designed to support early cardiovascular risk screening through machine learning and guided digital reporting. The system combines a predictive model, secure authentication, patient data entry, historical trend visualization, what-if analysis, and downloadable PDF reporting inside one integrated interface.

The project accepts clinically relevant patient parameters such as age, chest pain type, resting blood pressure, cholesterol, fasting blood sugar, ECG result, maximum heart rate, exercise angina, ST depression, slope, major vessels, and thalassemia. After the patient data is submitted, the system predicts the risk probability of heart disease, classifies the level of risk, stores the prediction history, displays explainability insights, and generates a doctor-ready report.

The project was developed as a decision-support system rather than a replacement for professional diagnosis. Its role is to assist patients, students, and healthcare-oriented users by presenting risk information in a clear, interactive, and organized format.

## 1.2 Purpose/Objective of Project

The main purpose of this project is to provide a secure, intelligent, and user-friendly platform for heart disease risk prediction. The specific objectives are:

- To build a web-based heart disease prediction system using machine learning.
- To provide secure user authentication through login, signup, and password reset workflow.
- To collect patient clinical parameters through an organized intake form.
- To generate risk probability and risk category in real time.
- To display explainability, feature importance, and benchmark comparison so users can understand the output.
- To maintain historical prediction records for trend tracking.
- To provide a simulated "what-if" analysis so users can observe how healthier choices may influence risk.
- To generate a downloadable PDF report for patient discussion and clinical handoff.

## 1.3 Problems in Existing System

Many traditional and semi-digital approaches to heart disease screening suffer from the following problems:

- Manual assessment is time-consuming and depends heavily on individual interpretation.
- Basic calculators often give only a one-time score and do not preserve user history.
- Many existing tools are not secure and do not include user-based authentication.
- Users often do not understand why a prediction is high or low because explainability is missing.
- Standard systems rarely provide personalized follow-up suggestions, comparative benchmarks, or trend charts.
- Existing academic prediction systems often ignore UI/UX quality and provide poor report presentation.
- Most simple predictors do not help users communicate results clearly with doctors through structured reports.

## 1.4 Solution of these Problems

This project addresses the above limitations through a combined software and machine learning solution:

- A Random Forest machine learning model predicts the probability of heart disease using structured clinical features.
- A secure authentication layer protects user data and prediction history.
- A guided patient intake form improves usability and reduces incorrect data entry.
- Input validation, healthy-range indicators, and red-flag alerts improve safety and reliability.
- Historical tracking stores risk results over time and visualizes them using charts.
- Explainability cards and feature-importance graphs show the major drivers behind each result.
- Interactive scenario simulation helps users understand how modified values may affect projected risk.
- A structured PDF report summarizes patient details, risk status, recommendations, and doctor discussion points.

## 1.5 Socio-Economic Benefits

The socio-economic benefits of this project are significant, especially in preventive healthcare and digital accessibility:

- Early screening support can improve awareness of cardiovascular risk before severe disease progression.
- The system reduces the time required to organize patient information into a readable summary.
- It provides a relatively low-cost software-based support tool compared to expensive diagnostic workflows.
- Patients can better understand their own risk and participate more actively in follow-up care.
- Students and researchers can use the system as a learning tool for data science, medical informatics, and full-stack development.
- Rural or resource-constrained environments may benefit from lightweight, local, or semi-offline deployment.
- Structured reports can improve communication between patients and medical professionals.

# Chapter 2. System Analysis

## 2.1 Introduction

System analysis is the process of understanding the current problem, identifying user needs, studying data requirements, and defining the structure of the proposed solution. In this project, system analysis covered the medical data inputs, user workflow, security needs, machine learning requirements, reporting requirements, and dashboard usability requirements.

The analysis stage helped define the system as a patient-oriented decision-support platform with the following major modules:

- Authentication module
- Patient data intake module
- Prediction engine
- History and analytics module
- Report generation module

## 2.2 Study of the System/Data Gathering Techniques

The system study and data gathering for this project relied on both software analysis and dataset analysis.

The main techniques used were:

- Literature review of heart disease risk prediction concepts and digital health-support systems.
- Study of the UCI Heart Disease dataset to understand the attributes, target classes, and feature meaning.
- Requirement analysis of a complete patient workflow including registration, prediction, dashboard review, and report generation.
- Observation of the shortcomings of static calculators that lack authentication, explainability, and downloadable reports.
- Functional decomposition of user needs into secure access, guided input, prediction, analytics, and PDF output.

Data used for model training:

- Source: `dataset.csv`
- Total records: 303
- Predictive fields: 13
- Target field: 1 binary class column

Fields used in the model:

- age
- sex
- cp
- trestbps
- chol
- fbs
- restecg
- thalach
- exang
- oldpeak
- slope
- ca
- thal

## 2.3 Process Models with Justification

The development of this system is best described by an Incremental and Prototyping-based process model.

Justification:

- The project began with the machine learning prediction goal and then expanded incrementally into authentication, dashboard management, and PDF reporting.
- The user interface evolved through iterative improvement, especially for login/signup flow, guided forms, trend tracking, and dashboard arrangement.
- The dashboard features such as history chart, benchmark comparison, interactive simulation, and report export fit well with an incremental delivery model.
- A prototyping approach was useful because the project required repeated refinement of the user experience and interface layout.
- This process model is suitable for academic projects where requirements become clearer as implementation progresses.

Therefore, the selected process approach can be summarized as:

- Requirement study
- Dataset analysis and model building
- Backend module development
- Frontend dashboard prototyping
- Integration and validation
- Refinement and reporting

## 2.4 Feasibility Study

Feasibility study determines whether the project is practical, usable, affordable, and beneficial.

### 2.4.1 Technical Feasibility

The project is technically feasible because:

- The application uses a lightweight Python Flask backend that is easy to build and deploy.
- The machine learning model is based on scikit-learn, which is stable and well-supported.
- SQLite provides a simple and sufficient local database for academic and small-scale deployment.
- The frontend uses standard web technologies and does not require a heavy build pipeline.
- Chart.js enables history visualization without complex analytics infrastructure.
- PDF generation is handled directly in Python, so no separate reporting server is required.
- The trained model artifact is stored locally in `heart_disease_model.pkl`, which simplifies inference.

### 2.4.2 Operational Feasibility

The project is operationally feasible because:

- The user workflow is clear: login, enter patient data, generate prediction, view dashboard, and download report.
- Form labels, tooltips, alerts, and range guidance improve user understanding.
- Password reset and session management support real-world style system use.
- The dashboard presents outputs in a structured order, making it practical for both learning and demonstration.
- The system can be operated by students, project evaluators, or general users with basic digital literacy.

### 2.4.3 Socio-Economic Feasibility

The project is socio-economically feasible because:

- It uses open-source frameworks and libraries, lowering software cost.
- The hardware requirements are modest, so it can run on common student laptops or desktops.
- It improves awareness and digital engagement in preventive healthcare.
- It can be adapted for demonstrations, academic exhibitions, and training without requiring expensive infrastructure.

## 2.5 Checks & Validations

The system includes several checks and validations at both client side and server side.

Authentication validations:

- Mobile number must contain exactly 10 digits.
- Password must have at least 8 characters.
- Password must include uppercase, lowercase, numeric, and special characters.
- Terms and Conditions must be accepted during signup.
- Reset OTP must contain exactly 6 digits.
- Reset codes expire after the configured validity period.

Prediction validations:

- Dashboard and prediction routes are accessible only after authentication.
- Missing JSON payloads return proper error responses.
- Invalid numeric inputs are detected and reported.
- Only known clinical features are converted into the feature array for prediction.

User-interface validations:

- Sliders show normal range guidance.
- Dangerous values trigger emergency warning alerts.
- Historical data is updated only after successful prediction.
- PDF generation is enabled only after a valid prediction has been completed.

# Chapter 3. Software & Hardware Requirement Specifications

## 3.1 Introduction

This chapter defines the software and hardware environment required to develop, run, test, and maintain the AI Heart Disease Prediction System. The project has been built using a Python-based backend, browser-based frontend, local SQLite storage, and a scikit-learn machine learning model.

## 3.2 Software Requirements

Primary software used in this project:

- Operating System: Windows 10/11 or any OS capable of running Python and Flask
- Programming Language: Python 3.x
- Web Framework: Flask 3.1.2
- Data Handling Library: pandas 3.0.0
- Machine Learning Library: scikit-learn 1.8.0
- Database: SQLite
- Frontend Technologies: HTML5, CSS3, JavaScript (ES6)
- Chart Library: Chart.js
- Browser: Microsoft Edge, Google Chrome, or any modern browser

### 3.2.1 Introduction of Front-End (used to develop project)

The front-end of the system is the visible part through which the user interacts with the project. It was developed using standard web technologies: HTML for structure, CSS for visual styling, and JavaScript for interactivity and dynamic data handling.

The frontend was designed as a modern dark-mode medical dashboard. It includes:

- Authentication pages
- Clinical intake forms
- Historical trend chart
- Risk insight cards
- What-if simulation panel
- PDF report trigger

### 3.2.2 Front-End Features (used in developing the project)

Important front-end features in this system are:

- Responsive web layout
- Cyber-medical themed dashboard styling
- Login, signup, and forgot-password views
- Real-time slider-value synchronization
- Input range highlighting and healthy-zone indication
- Tooltips for clinical parameter explanation
- Trend chart using Chart.js
- Visual feature-importance chart
- Animated analysis overlay
- Interactive what-if simulation
- PDF download trigger from the dashboard
- Browser geolocation integration for nearby cardiologist search

### 3.2.3 Introduction of Back-End (used to develop project)

The backend is responsible for authentication, data processing, prediction handling, history storage, and PDF generation. It was developed in Python using the Flask framework.

The backend loads the trained Random Forest model from `heart_disease_model.pkl`, accepts patient input from the frontend, converts the input into model-ready features, predicts the heart disease probability, stores the result in SQLite, and returns data for dashboard rendering.

### 3.2.4 Back-End Features (used in developing the project)

Important backend features are:

- Route-based request handling using Flask
- Session-based login protection
- Secure password hashing using PBKDF2-HMAC-SHA256
- OTP-style password reset simulation
- SQLite-based persistence for users, password resets, and predictions
- Model loading through pickle
- Prediction probability calculation using `predict_proba()`
- Risk label generation based on probability ranges
- Historical prediction retrieval and serialization
- PDF report generation through Python
- Backend validation and JSON error responses

### 3.2.5 Justification for Choosing the Front-End & Back-End

Justification for front-end selection:

- HTML, CSS, and JavaScript are lightweight, widely supported, and easy to deploy.
- The project does not need a complex frontend framework for the given scope.
- Native JavaScript is sufficient for charts, simulation logic, and fetch-based API calls.
- The chosen technologies give full design control and are suitable for academic demonstration.

Justification for backend selection:

- Flask integrates naturally with Python machine learning workflows.
- Python is appropriate because model training and prediction are already implemented in Python.
- SQLite is ideal for low-cost local persistence in a student project.
- The backend remains simple, readable, and easy to maintain.

## 3.3 Hardware Requirements

Recommended hardware requirements for development and execution:

- Processor: Intel Core i3/i5 or equivalent AMD processor
- RAM: Minimum 4 GB, recommended 8 GB
- Storage: Minimum 2 GB free space for project files, virtual environment, and artifacts
- Display: 1366 x 768 resolution or higher
- Network: Internet connection recommended for package installation, Google Fonts, CDN-based Chart.js loading, and map search links

# Chapter 4. System Design

## 4.1 Introduction

System design converts the analyzed requirements into structured components, workflows, database entities, and implementation modules. In this project, system design includes data flow, database design, module design, interface design, and implementation mapping.

The system architecture consists of:

- Presentation layer: HTML/CSS/JavaScript user interface
- Application layer: Flask routes, authentication logic, validation, history, and PDF generation
- Data layer: SQLite database for user and prediction storage
- Intelligence layer: Random Forest classification model for risk prediction

## 4.2 Data Flow Diagram

The logical data flow of the system is shown below.

```text
                    +----------------------+
                    |      User/Patient    |
                    +----------+-----------+
                               |
                               v
                    +----------------------+
                    | Authentication Layer |
                    | Login / Signup / OTP |
                    +----------+-----------+
                               |
                               v
                    +----------------------+
                    | Clinical Intake Form |
                    +----------+-----------+
                               |
                               v
                    +----------------------+
                    | Validation Engine    |
                    | Range + Format Check |
                    +----------+-----------+
                               |
                               v
                    +----------------------+
                    | Prediction API       |
                    | Flask /predict Route |
                    +-----+-----------+----+
                          |           |
                          |           v
                          |   +------------------+
                          |   | Random Forest ML |
                          |   | Model Inference  |
                          |   +------------------+
                          |
                          v
              +------------------------+
              | SQLite Prediction Data |
              +-----------+------------+
                          |
                          v
              +------------------------+
              | Dashboard Insights     |
              | Risk, History, Charts, |
              | Explainability, What-If|
              +-----------+------------+
                          |
                          v
              +------------------------+
              | PDF Report Generator   |
              +-----------+------------+
                          |
                          v
              +------------------------+
              | Downloaded Patient PDF |
              +------------------------+
```

## 4.3 E-R Diagram

The database design contains three major entities.

```text
+-------------------+         +--------------------+
|       USERS       |         |   PASSWORD_RESETS  |
+-------------------+         +--------------------+
| id (PK)           |         | mobile (PK)        |
| full_name         |         | code               |
| mobile (UNIQUE)   |<------->| expires_at         |
| password_hash     |         | created_at         |
| created_at        |         +--------------------+
| updated_at        |
+---------+---------+
          |
          | 1 : M
          v
+--------------------+
|    PREDICTIONS     |
+--------------------+
| id (PK)            |
| user_id (FK)       |
| probability        |
| risk_label         |
| age                |
| trestbps           |
| chol               |
| thalach            |
| created_at         |
+--------------------+
```

Relationship summary:

- One user can have many predictions.
- One mobile number can have at most one active password reset record at a time.
- Prediction history is linked to the authenticated user.

## 4.4 Database Description (Normalized)

The project uses a normalized SQLite database with three tables.

### `users`

Purpose:
- Stores registered user identity and credentials.

Fields:
- `id` - Primary key
- `full_name` - User name
- `mobile` - Unique 10-digit user identifier
- `password_hash` - Securely hashed password
- `created_at` - Account creation timestamp
- `updated_at` - Last update timestamp

### `password_resets`

Purpose:
- Stores one active OTP-style reset record per mobile number.

Fields:
- `mobile` - Primary key
- `code` - Reset code
- `expires_at` - Expiration time
- `created_at` - Record creation timestamp

### `predictions`

Purpose:
- Stores the user-wise prediction history for trend tracking.

Fields:
- `id` - Primary key
- `user_id` - Foreign key to `users.id`
- `probability` - Predicted risk percentage
- `risk_label` - Label such as Low Risk or High Risk
- `age` - Entered age at the time of prediction
- `trestbps` - Resting blood pressure
- `chol` - Cholesterol
- `thalach` - Maximum heart rate
- `created_at` - Prediction timestamp

Normalization view:

- First Normal Form (1NF): All fields are atomic and there are no repeating groups.
- Second Normal Form (2NF): Each table has a simple primary key, so no partial dependency exists.
- Third Normal Form (3NF): Non-key attributes depend only on the key and not on other non-key attributes.

## 4.5 Implementation (Coding)

The implementation has been organized across backend, frontend, templates, and model-training files.

Main implementation files:

- `app.py` - Main Flask application, authentication logic, database logic, prediction routes, and PDF generation
- `train_model.py` - Trains the Random Forest model and saves the artifact
- `dataset.csv` - Training dataset
- `templates/auth.html` - Authentication interface
- `templates/index.html` - Dashboard interface
- `static/auth.css`, `static/auth.js` - Authentication styling and behavior
- `static/styles.css`, `static/script.js` - Dashboard styling and interactivity

Important implementation highlights:

- User sessions are managed after successful login.
- The dashboard route is protected using a login-required decorator.
- Predictions are performed through the `/predict` API route.
- History is fetched from SQLite and sent to the frontend for chart rendering.
- The report is generated through `/report/pdf`.
- The machine learning model is trained using a Random Forest classifier with 300 trees and tuned parameters.
- The training script currently reports approximately 83.61% accuracy on the chosen test split.

# Chapter 5. Graphical User Interface Design

## 5.1 Introduction

Graphical User Interface design plays a major role in the usability of this system. Since the project is a medical decision-support tool, the interface must be informative, clean, modern, and trustworthy. The implemented design follows a dark-mode cyber-medical aesthetic using neon cyan highlights, glassmorphism panels, guided controls, and dashboard-style result presentation.

The GUI is divided into two broad parts:

- Authentication interface
- Prediction dashboard interface

## 5.2 Input Forms

The system contains the following input forms:

### Authentication Input Forms

- Login Form
  - Mobile number
  - Password
  - Remember Me option
- Signup Form
  - Full name
  - Mobile number
  - Password
  - Terms and Conditions checkbox
- Forgot Password Form
  - Mobile number
  - Reset code
  - New password

### Patient Data Input Form

The patient intake form includes:

- Age
- Sex
- Chest pain type
- Resting blood pressure
- Cholesterol
- Fasting blood sugar
- Resting ECG
- Maximum heart rate
- Exercise angina
- ST depression
- ST slope
- Number of major vessels
- Thalassemia

Input-form design characteristics:

- Slider and numeric pairing for selected continuous values
- Toggle groups for binary choices
- Drop-down lists for categorical variables
- Tooltips for clinical explanation
- Healthy range indicators
- Emergency alert display when dangerous values are entered

## 5.3 Output Forms

The output side of the dashboard includes:

- Risk probability card
- Risk label badge
- Confidence score card
- Explainability card
- Feature importance chart
- Historical trend chart
- Action plan and lifestyle recommendation section
- What-if simulation result
- Nearby cardiologist support panel

These outputs are designed to transform raw prediction data into understandable and actionable information for the user.

## 5.4 Reports

The system generates a downloadable PDF report after successful prediction. The report includes:

- Patient name and age
- Prediction summary
- Risk label and probability
- Model confidence
- Diagnostic drivers
- Specific follow-up requirements
- Lifestyle recommendations
- Trend forecast
- Questions for cardiologist
- Clinical input snapshot
- Report note

The PDF report improves project usefulness by converting the dashboard output into a structured document suitable for review, printing, or discussion.

# Chapter 6. System Testing

## 6.1 Introduction

System testing ensures that the software works correctly, handles incorrect inputs, preserves data consistency, and produces reliable outputs. Since this project combines authentication, database operations, machine learning inference, UI interaction, and PDF generation, testing was required at multiple levels.

## 6.2 Testing Strategies

The following strategies are relevant to this system:

- Unit testing for validation and helper functions
- Functional testing for login, signup, reset, prediction, history, and PDF workflow
- Integration testing between frontend, Flask routes, SQLite, and model inference
- UI testing for forms, charts, overlays, and responsive layout
- Validation testing for wrong or incomplete inputs
- Security-oriented testing for authentication protection and password rules

Representative test areas:

- Signup rejects invalid mobile numbers and weak passwords
- Login rejects incorrect credentials
- Protected routes return authentication errors when the session is absent
- Prediction endpoint rejects missing or invalid payloads
- Dashboard displays result cards only after successful prediction
- History chart updates after prediction storage
- PDF downloads correctly after report generation request

## 6.3 Testing Approach Adopted

The adopted testing approach for this project is a combination of manual functional testing, route validation, and syntax verification.

Approach used:

- Backend route testing through Flask request flow
- Form validation testing on login, signup, reset, and patient intake
- Browser-based testing of dashboard workflow and output updates
- Database verification of stored users and predictions
- Syntax checks for Python and JavaScript files
- Model training validation through `train_model.py`

Observed implementation-level checks used during development:

- `python -m py_compile app.py`
- `node --check static/script.js`
- `node --check static/auth.js`
- model retraining and evaluation through `train_model.py`

The chosen approach is appropriate for an academic project of this scale. For future expansion, the system can be strengthened with automated unit tests, API tests, model-evaluation metrics such as precision and recall, and browser automation tests.

# Bibliography

1. UCI Machine Learning Repository. Heart Disease Dataset. Available at: https://archive.ics.uci.edu/dataset/45/heart+disease
2. Flask Documentation. Available at: https://flask.palletsprojects.com/
3. scikit-learn Documentation. RandomForestClassifier. Available at: https://scikit-learn.org/stable/modules/generated/sklearn.ensemble.RandomForestClassifier.html
4. pandas Documentation. Available at: https://pandas.pydata.org/
5. SQLite Documentation. Available at: https://www.sqlite.org/docs.html
6. Chart.js Documentation. Available at: https://www.chartjs.org/docs/latest/
 
         

author - https://github.com/dishagour19
## License
This project is licensed under the MIT License.
See the [LICENSE](LICENSE) file for details.
