# Job Market Trend Analysis & Career Intelligence System

[![Python 3.9+](https://img.shields.io/badge/Python-3.9+-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![React 18](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![FastAPI 0.110+](https://img.shields.io/badge/FastAPI-0.110+-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![XGBoost 2.0+](https://img.shields.io/badge/XGBoost-2.0+-FF6F00?style=for-the-badge&logo=xgboost&logoColor=white)](https://xgboost.readthedocs.io/)
[![Scikit-Learn 1.3+](https://img.shields.io/badge/Scikit--Learn-1.3+-F7931E?style=for-the-badge&logo=scikit-learn&logoColor=white)](https://scikit-learn.org/)
[![Vite](https://img.shields.io/badge/Vite-5.0-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](https://opensource.org/licenses/MIT)

An end-to-end data science and machine learning system that ingests, cleans, and analyzes a large corpus of tech job listings to extract market intelligence. The platform tracks hiring trends, identifies high-demand skills, and visualizes salary patterns across different experience levels and job sectors. It integrates a machine learning pipeline featuring a pre-trained **XGBoost Regressor** to predict competitive compensation (LPA) based on professional credentials. It also features a frequency-based NLP recommendation engine to provide upskilling roadmaps and matching job counts based on the analyzed corpus of over 97K Indian job postings.

---

## 🔗 Live Deployments

* 🔗 **Live Front-End Dashboard:** [job-market-trend-analysis-system-theta.vercel.app](https://job-market-trend-analysis-system-theta.vercel.app/)
* 🔗 **Live Back-End API:** [job-market-trend-analysis-system.onrender.com](https://job-market-trend-analysis-system.onrender.com)
* 🔗 **GitHub Repository:** [github.com/vaibhavbh012/job-market-trend-analysis-system](https://github.com/vaibhavbh012/job-market-trend-analysis-system)

---

## 🚀 Key Features

### 📊 Job Market Analytics
* **Market-Wide KPIs:** Computes real-time KPI metrics showing total listings, unique roles, companies, locations, salary disclosed postings, and analyzed skills.
* **Hiring Distributions:** Tracks job postings by company, location, and role categories.
* **Sector Demand Rankings:** Ranks job sectors using dynamic category hiring scores.

### 🧠 Machine Learning Salary Forecasting
* **Salary Prediction:** Estimates annual salary (LPA) based on job title, current skills, experience, and category.
* **XGBoost Regressor:** Utilizes a highly optimized XGBoost regression model trained on log-transformed salary targets to account for skewness.
* **Cross-Platform Compatibility:** Loads the ML model dynamically from a native JSON format (`salary_model.json`) to bypass cross-platform `joblib` loading corruption.

### 💡 NLP & Skill Recommendation Engine
* **Skill Demand Indexing:** Tracks frequency and average payscales for tech skills.
* **UPSkilling Roadmap:** Compares user-entered skills against category-specific skill co-occurrence matrices to identify skill gaps and recommend top-demand skills.
* **Career Path Feedback:** Compares estimated salary to actual dataset averages for the user's specific experience bracket.

### 🎨 Premium React Dashboard
* **Clean Dark Theme:** Premium, responsive dashboard built with a custom glassmorphism design.
* **Custom Charts:** Custom responsive HTML5/CSS-based bar and column charts for clean visualization.
* **Interactive Profile Form:** Dynamic form featuring collapsible advanced company context (ratings, review counts).

---

## 🛠️ System Architecture

```mermaid
graph TD
    Dataset[Indian Job Market Dataset <br> 97.6K+ Postings] --> Preprocessing[Data Preprocessing & Cleaning <br> pandas / numpy]
    Preprocessing --> FeatureEng[Feature Engineering <br> TF-IDF, Encoding, Scale]
    Preprocessing --> NLP[NLP & Skill Analysis <br> Frequency, Co-occurrence]
    FeatureEng --> MLModel[XGBoost Regressor Model]
    MLModel --> NativeJSON[salary_model.json <br> Native Model Artifact]
    NLP --> RecEngine[Recommendation Engine]
    
    subgraph Backend [FastAPI Backend Service]
        NativeJSON --> API[FastAPI Endpoints]
        RecEngine --> API
    end
    
    subgraph Frontend [React Frontend Dashboard]
        API --> ReactUI[React / Vite UI]
        ReactUI --> Charts[Custom HTML5/CSS Charts]
    end
    
    User[End User] <--> ReactUI
```

### Components:
1. **Data Layer:** Ingests the job market corpus (97,679 postings), pre-extracting salary-disclosed subsets for model training.
2. **Feature Pipeline:** Sanitizes text inputs, normalizes tags, applies one-hot encoding on category parameters, and converts job titles into a sparse vector representation using a TF-IDF Vectorizer.
3. **Inference & Recommendation Engine:** Runs prediction through XGBoost, evaluates statistical metrics in the active category, and computes co-occurrence weights to recommend missing skills.
4. **FastAPI Back-End:** A high-performance Python API serving analytics metrics, model metadata, and running profile analysis.
5. **React Dashboard:** Vite-powered Single Page Application providing a tabbed layout, custom charts, and the career profile analysis form.

---

## 📊 Data Pipeline & Preprocessing

### 1. Data Source
The dataset consists of **97,679 job postings** targeting the Indian IT and tech sector across major hubs (Bangalore, Hyderabad, Noida, Pune, Mumbai, etc.):
* **Total Postings:** `97,679` rows
* **Salary Disclosed subset:** `33,136` rows (used for training the regression model)
* **Features:** `title`, `tagsAndSkills`, `jobCategory`, `averageExperience`, `averageSalary`, `salaryAvailable`.

### 2. Preprocessing & Feature Engineering
* **Missing Value Imputation:** Optional variables `company_rating` and `reviews_count` default to dataset-neutral values (`4.0` rating and `100` reviews) if omitted.
* **Skill Normalization:** Current skills are lowercased, stripped of whitespace, and mapped against the top 100 most frequent skills across the entire dataset.
* **Target Transformation:** The target variable (`averageSalary`) is skewed; it is normalized during training using a `log1p` transformation.

### 3. NLP Text Analysis
* **Title Vectorization:** Utilizes a scikit-learn `TfidfVectorizer` to extract lexical features from raw job titles.
* **Skill Co-occurrence:** Analyzes the co-occurrence of skills within the same categories to construct frequency lists of related technologies.

---

## 🤖 Machine Learning Model

The primary objective of the machine learning model is to predict the expected annual salary of a job based on its characteristics.

### Model Performance Metrics (XGBoost Regressor)
The final model was selected by comparing Linear Regression, Random Forest, and XGBoost models. The pre-trained XGBoost model achieves the following metrics:

| Metric | Value | Detail |
| :--- | :---: | :--- |
| **R² Score** | `0.6046` | Explains ~60.5% of salary variance |
| **MAE (Mean Absolute Error)** | `₹2,33,693.93` | Average prediction error is ~2.3 Lakhs |
| **RMSE (Root Mean Squared Error)** | `₹4,52,817.58` | Quantifies large error deviations |
| **MAPE (Mean Absolute Percentage Error)** | `50.42%` | Average percentage error across scales |
| **30% Tolerance Accuracy** | `61.73%` | % of predictions within 30% of actual salary |
| **50% Tolerance Accuracy** | `81.90%` | % of predictions within 50% of actual salary |

### Feature Engineering Details
The input to the model is a combined sparse matrix consisting of **311 columns**:
1. **Numerical Features (4 columns):** `averageExperience`, `skillCount`, `AggregateRating`, `ReviewsCount`.
2. **Skill Features (100 columns):** Binary indicators representing the presence of the top 100 benchmark skills.
3. **Categorical Features (7 columns):** One-hot encoded model-supported job categories.
4. **Text Features (200 columns):** Sparse TF-IDF representation of the job title.

---

## 📂 Project Structure

```text
job-market-trend-analysis/
├── backend/
│   ├── main.py                      # FastAPI app with endpoints & analysis logic
│   ├── test_api.py                  # API endpoint test suite
│   ├── requirements.txt             # Backend requirements
│   ├── .venv/                       # Python virtual environment (ignored)
│   └── deployment/                  # Model & data artifacts
│       ├── salary_model.json        # Pre-trained XGBoost model (cross-platform JSON)
│       ├── salary_model_bundle.pkl  # Metadata bundle (TF-IDF vectorizer, skill columns)
│       ├── recommendation_data.pkl  # Processed job listings (97.6K records)
│       ├── skill_demand_data.pkl    # Pre-compiled skill demand statistics
│       ├── job_categories.json      # List of user-friendly job categories
│       └── model_info.json          # Model metadata (R², MAE, RMSE)
│
├── frontend/
│   ├── package.json                 # Node.js dependencies & scripts
│   ├── vite.config.js               # Vite configurations
│   ├── index.html                   # HTML entry point
│   ├── public/                      # Static svg assets
│   └── src/
│       ├── App.jsx                  # Main app navigation & state router
│       ├── index.css                # Custom dashboard styling & scrollbars
│       ├── components/
│       │   ├── CareerForm.jsx       # Profile evaluation input form
│       │   ├── Dashboard.jsx        # Benchmark visualizations & career roadmaps
│       │   └── AnalyticsCharts.jsx  # Reusable custom HTML5/CSS chart components
│       └── assets/
│           └── hero.png             # Visual assets
│
├── start.sh                         # Unix shell script to start both backend & frontend
└── README.md                        # Project documentation
```

---

## 🔌 API Documentation

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| **GET** | `/categories` | Retrieve list of available job categories. |
| **GET** | `/model-info` | Retrieve pre-trained model evaluation metrics. |
| **GET** | `/market-overview` | Retrieve overall KPI stats (listings, unique roles, companies, etc.). |
| **GET** | `/job-trends` | Retrieve hiring distributions across roles, categories, and companies. |
| **GET** | `/skill-trends` | Retrieve skills ranked by frequency, demand score, and average salary. |
| **GET** | `/salary-trends` | Retrieve average salary grouped by experience level and job category. |
| **GET** | `/hiring-demand` | Retrieve sector-wise hiring volume and demand scores. |
| **GET** | `/market-patterns` | Retrieve dataset-derived observations. |
| **POST** | `/analyze` | Analyze professional profile, returns salary estimates, comparison metrics, and upskilling roadmaps. |

### Sample POST `/analyze` Payload
```json
{
  "job_title": "Data Scientist",
  "current_skills": ["python", "sql"],
  "experience": 2.0,
  "job_category": "Data Engineering & Big Data",
  "company_rating": 4.2,
  "reviews_count": 250
}
```

---

## ⚙️ Installation & Setup

### Prerequisites
Ensure you have the following installed locally:
* **Python** (version 3.9 or higher)
* **Node.js** (version 18 or higher)
* **Git**

### Step 1: Clone the Repository
```bash
git clone https://github.com/vaibhavbh012/job-market-trend-analysis-system.git
cd job-market-trend-analysis-system
```

### Step 2: Setup the Backend
```bash
cd job-market-trend-analysis/backend

# 1. Create a virtual environment
python -m venv .venv

# 2. Activate the virtual environment
# On macOS/Linux:
source .venv/bin/activate
# On Windows:
.venv\Scripts\activate

# 3. Install backend dependencies
pip install -r requirements.txt

# 4. Start the FastAPI server
python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```
*The API docs will be live at [http://localhost:8000/docs](http://localhost:8000/docs).*

### Step 3: Setup the Frontend
Open a new terminal window:
```bash
cd job-market-trend-analysis/frontend

# 1. Install frontend dependencies
npm install

# 2. Start the Vite development server
npm run dev
```
*The React Dashboard will be live at [http://localhost:5173](http://localhost:5173).*

---

## 🔮 Future Enhancements

* **Real-Time Job Scraping:** Integrate web scrapers or external job board APIs (LinkedIn, Indeed) to update the underlying dataset dynamically.
* **Resume Parsing:** Add support for uploading a resume (PDF/DOCX) to parse job titles, skills, and experience automatically.
* **LLM-Powered Career Advisor:** Implement a local or cloud-hosted LLM (e.g. Gemini, Llama) to offer interactive career counseling based on the analyzed skill gaps.
* **RAG Integration:** Apply Retrieval-Augmented Generation (RAG) to query matching job postings and descriptions directly through a chat interface.

---

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.

---

## 👨‍💻 Author

**Vaibhav Bhardwaj**
* **LinkedIn:** [linkedin.com/in/vaibhav014](https://linkedin.com/in/vaibhav014)
* **GitHub:** [github.com/vaibhavbh012](https://github.com/vaibhavbh012)
* **Email:** [vaibhavbhardwaj012@gmail.com](mailto:vaibhavbhardwaj012@gmail.com)
* **Live Portfolio:** [portfoliovbc.vercel.app](https://portfoliovbc.vercel.app/)
