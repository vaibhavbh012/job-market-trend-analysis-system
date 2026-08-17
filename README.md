# Welcome - Job Market Trend Analysis System

Welcome is a full-stack, data-driven Indian Job Market Trend Analysis and Career Intelligence platform built with a **React (Vite)** frontend and a **Python FastAPI** backend. It integrates pre-trained XGBoost salary regression models, job posting datasets, and skill metrics to analyze trends and provide strategic career roadmaps.

---

## Redesigned Dashboard Features

1. **Job Market Overview**: Real-time KPI statistics showing total listings, unique roles, companies, locations, salary disclosed postings, and analyzed skills.
2. **Job Posting Trends**: Visual analysis tracking roles, categories, and top hiring firms. If company/location fields are missing, clear warning alerts are displayed dynamically.
3. **High-Demand Skills**: Analyzes skill frequencies, average salary averages, and dataset-derived demand index ranking indexes.
4. **Salary Trend Analysis**: Plots compensation distributions across career experience levels and job sectors.
5. **Hiring Demand**: Ranks sectors by dynamic category hiring scores.
6. **Career Analysis Form**: Evaluates credentials (title, experience, category, skills) while hiding company reviews behind a collapsed optional advanced context panel. It matches actual experience-group salary averages to provide dynamic compensation feedback.
7. **User Authentication System**: Supports login, signup with email OTP verification, forgot password, session security, and logout.

---

## Project Structure

```
job-market-trend-analysis/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── CareerForm.jsx       # Inputs: Title, Skills, Exp, Category + Optional Advanced Context
│   │   │   ├── Dashboard.jsx        # Estimated salary benchmark comparisons & personalized advice
│   │   │   ├── AnalyticsCharts.jsx  # Reusable custom responsive HTML5/CSS bar & column charts
│   │   │   ├── Login.jsx            # Sign In layout page
│   │   │   ├── Signup.jsx           # Sign Up registration + OTP entry panel
│   │   │   └── ForgotPassword.jsx   # Reset password verify OTP panel
│   │   ├── App.jsx                  # Tabbed sidebar navigation & dynamic lazy-loaded state machine
│   │   ├── index.css                # Premium dark mode visual design layout classes
│   │   └── main.jsx
│   ├── package.json
│   ├── vite.config.js
│   └── .env                         # Vite environment variables (API Base URL)
│
└── backend/
    ├── main.py                      # FastAPI server with SQLite DB integration & SMTP mailer
    ├── requirements.txt             # Backend python requirements
    ├── test_api.py                  # API endpoint test suite
    ├── .env                         # SMTP environment variables credentials
    └── deployment/
        ├── salary_model_bundle.pkl  # Trained XGBoost model & vectorizers
        ├── recommendation_data.pkl  # Jobs dataset (97k postings)
        ├── skill_demand_data.pkl    # Market-wide skill metrics
        ├── job_categories.json      # Categorization mapping
        └── model_info.json          # Model metadata info
```

---

## Backend API Endpoints

- `POST /signup` - Register user account and trigger registration OTP.
- `POST /verify-otp` - Verify email signup/reset OTP code.
- `POST /login` - Login user using email & password.
- `POST /forgot-password` - Request password reset verification code.
- `POST /reset-password` - Reset account password.
- `POST /logout` - Invalidate active session.
- `GET /me` - Get profile metadata details.
- `GET /categories` - Retrieve available job category mappings.
- `GET /model-info` - Retrieve salary prediction model evaluation stats.
- `GET /market-overview` - Retrieve KPI aggregates (postings, roles, companies, locations, skills).
- `GET /job-trends` - Retrieve distributions for roles, categories, companies, and locations.
- `GET /skill-trends` - Retrieve top frequency skills, demand indexes, and payscales.
- `GET /salary-trends` - Retrieve average disclosed salary by experience and category.
- `GET /hiring-demand` - Retrieve current hiring demand breakdown and score.
- `GET /market-patterns` - Retrieve dataset-derived, cautious market observations.
- `POST /analyze` - Analyzes user credentials, outputs estimates, benchmarks, recommendations, and roadmap.

---

## Getting Started

### 1. Running the FastAPI Backend

Navigate to the `backend` directory, activate the preconfigured virtual environment, and launch the server.

```bash
# 1. Navigate to backend directory
cd backend

# 2. Activate virtual environment
source .venv/bin/activate

# 3. Start the FastAPI server using Uvicorn
python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

The backend server will run on [http://localhost:8000](http://localhost:8000). Swagger docs can be viewed at [http://localhost:8000/docs](http://localhost:8000/docs).

---

### 2. Running the React Frontend

Navigate to the `frontend` directory and start the Vite development server.

```bash
# 1. Navigate to frontend directory
cd ../frontend

# 2. Start the development server
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser to interact with the dashboard.

---

## SMTP Email Configuration (Gmail App Password Setup)

The verification system supports actual email OTP deliveries using Gmail SMTP. Follow these steps to configure actual delivery:

### 1. Generate Google App Password
Since standard account passwords are blocked by Google for direct SMTP relays, you must generate a secure **App Password**:
1. Go to your [Google Account Settings](https://myaccount.google.com/).
2. Select **Security** from the left-hand navigation pane.
3. Enable **2-Step Verification** under *How you sign in to Google* (if not already enabled).
4. Click on **2-Step Verification**, scroll to the bottom, and click on **App passwords**.
5. Enter a custom name (e.g., `"Welcome Dashboard"`) and click **Create**.
6. Google will display a 16-character passcode (e.g., `abcd efgh ijkl mnop`). **Copy this code** (without spaces) to use as your SMTP password.

### 2. Configure Backend Environment
Create or edit the `.env` file in the `backend/` directory:

```bash
# SMTP Email Configuration Settings
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_gmail_address@gmail.com
SMTP_PASSWORD=your_16_character_app_password
SMTP_FROM=your_gmail_address@gmail.com
```

If the `.env` file is missing or variables are empty, the backend prints a warning and automatically falls back to logging codes in `backend/otp_debug.log` for local development.

---

## Testing & Verification

A script is provided to test all FastAPI routes and validation rules under the hood:

```bash
cd backend
source .venv/bin/activate
python test_api.py
```
