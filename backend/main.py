import os
import sys
import ctypes
import json
from collections import defaultdict, Counter
from typing import List, Dict, Any, Optional

# Resilient macOS OpenMP preloader: if libomp.dylib isn't found by XGBoost natively,
# we preload the copy shipped with scikit-learn.
try:
    sklearn_libomp = os.path.abspath(os.path.join(os.path.dirname(__file__), ".venv/lib/python3.9/site-packages/sklearn/.dylibs/libomp.dylib"))
    if os.path.exists(sklearn_libomp):
        ctypes.CDLL(sklearn_libomp)
except Exception:
    pass

import joblib
import pandas as pd
import numpy as np
import scipy.sparse as sp
from scipy.sparse import csr_matrix

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator

# --- APPLICATION SETUP ---
app = FastAPI(
    title="Aegis - Job Market Trend Analysis API",
    description="Backend API for predicting salaries, generating skill recommendations, and computing market insights.",
    version="2.0.0"
)

# Enable CORS for frontend development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- BACKEND NEUTRAL DEFAULTS ---
DEFAULT_COMPANY_RATING = 4.0
DEFAULT_REVIEWS_COUNT = 100

# --- USER-FRIENDLY CATEGORY MAPPING ---
CATEGORY_MAPPING = {
    "Data Science & Machine Learning": "Data, Cloud & Technology",
    "Artificial Intelligence & Generative AI": "Data, Cloud & Technology",
    "Data Engineering & Big Data": "Data, Cloud & Technology",
    "Cloud Computing & DevOps": "Data, Cloud & Technology",
    "Software Development": "Technology & Product Development",
    "Product & Technology Management": "Technology & Product Development",
    "Web & Full Stack Development": "Software & Specialized Technical Roles",
    "Cybersecurity & Information Security": "Software & Specialized Technical Roles",
    "Quality Assurance & Software Testing": "Software & Specialized Technical Roles",
    "Enterprise Applications & SAP": "Enterprise Applications & SAP",
    "Engineering & Project Management": "Engineering & Project Management",
    "Operations & Logistics": "Engineering & Project Management",
    "Supply Chain & Procurement": "Engineering & Project Management",
    "Healthcare & Medical": "Engineering & Project Management",
    "Sales & Business Development": "Sales & Customer Management",
    "Finance, Banking & Accounting": "Sales & Customer Management",
    "Consulting & Strategy": "Sales & Customer Management",
    "Marketing & Digital Marketing": "Marketing & Digital Business",
    "Human Resources & Recruitment": "Recruitment & Customer Operations",
    "Customer Service & Support": "Recruitment & Customer Operations"
}

# --- LOAD DATA ASSETS ---
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DEPLOYMENT_DIR = os.path.join(BASE_DIR, "deployment")

categories_path = os.path.join(DEPLOYMENT_DIR, "job_categories.json")
model_info_path = os.path.join(DEPLOYMENT_DIR, "model_info.json")
bundle_path = os.path.join(DEPLOYMENT_DIR, "salary_model_bundle.pkl")
rec_path = os.path.join(DEPLOYMENT_DIR, "recommendation_data.pkl")
demand_path = os.path.join(DEPLOYMENT_DIR, "skill_demand_data.pkl")
model_json_path = os.path.join(DEPLOYMENT_DIR, "salary_model.json")

# Verify all files exist
for path in [categories_path, model_info_path, bundle_path, rec_path, demand_path, model_json_path]:
    if not os.path.exists(path):
        raise FileNotFoundError(f"Required model asset not found: {path}")

# Load JSON configurations
with open(categories_path, "r") as f:
    job_categories = json.load(f)

# Startup validation: Make sure all JSON categories have a mapping
for cat in job_categories:
    if cat not in CATEGORY_MAPPING:
        raise ValueError(f"Startup validation failed: Job category '{cat}' from categories JSON has no backend mapping.")

with open(model_info_path, "r") as f:
    model_info = json.load(f)

# Load machine learning models
print("Loading salary model bundle...")
bundle = joblib.load(bundle_path)
title_tfidf = bundle["title_tfidf"]
top_100_skills = bundle["top_100_skills"]
category_columns = bundle["category_columns"]
numeric_features = bundle["numeric_features"]

from xgboost import XGBRegressor
model = XGBRegressor()
model.load_model(model_json_path)
print("Salary model loaded successfully from JSON.")

print("Loading recommendation and skill demand datasets...")
df_rec = joblib.load(rec_path)
df_demand = joblib.load(demand_path)
print("Datasets loaded successfully.")

# --- PREPROCESS DATASETS FOR PERFORMANCE ---
# Standardize category labels and parse comma-separated skills in recommendation data
df_rec['jobCategory_clean'] = df_rec['jobCategory'].fillna('').str.strip()
df_rec['tagsAndSkills_clean'] = df_rec['tagsAndSkills'].fillna('').apply(
    lambda x: [s.strip().lower() for s in x.split(',') if s.strip()]
)

# Group postings by category for speed
category_postings = defaultdict(list)
for _, row in df_rec.iterrows():
    cat = row['jobCategory_clean']
    category_postings[cat].append({
        'title': str(row['title']),
        'skills': row['tagsAndSkills_clean'],
        'averageSalary': row['averageSalary'],
        'averageExperience': row['averageExperience']
    })

# Compute overall posting sizes for hiring score calculation
all_category_counts = [len(v) for v in category_postings.values()]
max_postings = max(all_category_counts) if all_category_counts else 1

# Map skills to their demand index metrics
demand_dict = {}
for _, row in df_demand.iterrows():
    skill_lower = str(row['skill']).lower().strip()
    demand_dict[skill_lower] = {
        "skill": str(row['skill']),
        "frequency": int(row['skillFrequency']),
        "frequency_score": float(row['skillFrequencyScore']),
        "average_salary": float(row['averageSalary']) if not pd.isna(row['averageSalary']) else 0.0,
        "salary_score": float(row['salaryScore']),
        "demand_index": float(row['demandIndex'])
    }


# --- PYDANTIC SCHEMAS ---
class AnalyzeRequest(BaseModel):
    job_title: str = Field(..., description="Job Title, e.g. Data Engineer")
    current_skills: List[str] = Field(..., description="List of current skills")
    experience: float = Field(..., description="Experience in years (non-negative)")
    job_category: str = Field(..., description="Job category classification")
    company_rating: Optional[float] = Field(None, description="Company rating (0.0 to 5.0) - Optional")
    reviews_count: Optional[int] = Field(None, description="Number of company reviews (non-negative) - Optional")

    @field_validator('job_title')
    @classmethod
    def title_not_empty(cls, v):
        if not v or not v.strip():
            raise ValueError("Job title must not be empty.")
        return v.strip()

    @field_validator('job_category')
    @classmethod
    def validate_category_mapping(cls, v):
        if not v or not v.strip():
            raise ValueError("Job category must not be empty.")
        val = v.strip()
        if val not in CATEGORY_MAPPING:
            raise ValueError(f"Job category '{val}' has no valid backend mapping.")
        return val

    @field_validator('current_skills')
    @classmethod
    def skills_not_empty(cls, v):
        cleaned = [s.strip() for s in v if s and s.strip()]
        if not cleaned:
            raise ValueError("Skills list must not be empty.")
        return cleaned

    @field_validator('experience')
    @classmethod
    def validate_experience(cls, v):
        if v < 0:
            raise ValueError("Experience must be non-negative.")
        return v

    @field_validator('company_rating')
    @classmethod
    def validate_rating(cls, v):
        if v is not None and (v < 0 or v > 5):
            raise ValueError("Company rating must be between 0 and 5.")
        return v

    @field_validator('reviews_count')
    @classmethod
    def validate_reviews(cls, v):
        if v is not None and v < 0:
            raise ValueError("Reviews count must be non-negative.")
        return v


class SkillDemandInfo(BaseModel):
    skill: str
    frequency: int
    frequency_score: float
    average_salary: float
    salary_score: float
    demand_index: float


class ExperienceInsight(BaseModel):
    group: str
    average_salary: float
    average_salary_lpa: float
    count: int


class RecommendedSkillInfo(BaseModel):
    skill: str
    related_postings: int
    demand_index: float


class AnalyzeResponse(BaseModel):
    predicted_salary: float
    predicted_salary_lpa: float
    estimated_salary: float
    estimated_salary_lpa: float
    recommended_skills: List[str]
    recommended_skills_detailed: List[RecommendedSkillInfo]
    skill_demand: List[SkillDemandInfo]
    category_job_postings: int
    category_hiring_score: int
    matching_jobs: int
    experience_group: str
    average_market_salary: float
    average_market_salary_lpa: float
    experience_group_average: float
    experience_group_average_lpa: float
    experience_group_comparison_message: str
    career_recommendation: str
    experience_insights: List[ExperienceInsight]


class MarketOverviewResponse(BaseModel):
    total_postings: int
    unique_roles: int
    total_companies: int
    total_locations: int
    salary_disclosed_jobs: int
    skills_analyzed: int
    has_company_location: bool


class JobTrendItem(BaseModel):
    name: str
    postings: int


class JobTrendsResponse(BaseModel):
    top_roles: List[JobTrendItem]
    categories: List[JobTrendItem]
    top_companies: List[JobTrendItem]
    top_locations: List[JobTrendItem]
    has_company_location: bool


class SkillTrendItem(BaseModel):
    skill: str
    frequency: int
    demand_index: float
    average_salary: float
    average_salary_lpa: float


class SkillTrendsResponse(BaseModel):
    top_frequency: List[SkillTrendItem]
    top_demand_index: List[SkillTrendItem]
    top_paying: List[SkillTrendItem]


class SalaryExpTrendItem(BaseModel):
    experience_group: str
    average_salary: float
    average_salary_lpa: float
    postings_count: int


class SalaryCatTrendItem(BaseModel):
    category: str
    average_salary: float
    average_salary_lpa: float
    postings_count: int


class SalaryTrendsResponse(BaseModel):
    experience_salary: List[SalaryExpTrendItem]
    category_salary: List[SalaryCatTrendItem]
    skills_salary: List[SkillTrendItem]


class HiringDemandItem(BaseModel):
    category: str
    postings: int
    percentage: float
    hiring_score: int


class HiringDemandResponse(BaseModel):
    demand_by_category: List[HiringDemandItem]
    highest_demand_category: str


class MarketPatternInsight(BaseModel):
    title: str
    description: str
    stat: str


class MarketPatternsResponse(BaseModel):
    insights: List[MarketPatternInsight]


# --- API ENDPOINTS ---

@app.get("/categories", response_model=List[str])
def get_categories():
    """Retrieve all available job categories."""
    return job_categories


@app.get("/model-info", response_model=Dict[str, Any])
def get_model_info():
    """Retrieve the salary machine learning model metadata."""
    return model_info


@app.get("/market-overview", response_model=MarketOverviewResponse)
def get_market_overview():
    """Returns general statistics computed directly from the active dataset."""
    has_comp_loc = 'companyName' in df_rec.columns and 'location' in df_rec.columns
    total_companies = int(df_rec['companyName'].nunique()) if 'companyName' in df_rec.columns else 0
    total_locations = int(df_rec['location'].nunique()) if 'location' in df_rec.columns else 0
    
    return MarketOverviewResponse(
        total_postings=len(df_rec),
        unique_roles=int(df_rec['title'].nunique()),
        total_companies=total_companies,
        total_locations=total_locations,
        salary_disclosed_jobs=int(df_rec['salaryAvailable'].sum()),
        skills_analyzed=len(df_demand),
        has_company_location=has_comp_loc
    )


@app.get("/job-trends", response_model=JobTrendsResponse)
def get_job_trends():
    """Computes trends based on job titles, categories, and company/location metadata if available."""
    # Roles
    roles_counts = df_rec['title'].value_counts().head(10)
    top_roles = [JobTrendItem(name=str(name), postings=int(count)) for name, count in roles_counts.items()]
    
    # Categories
    cat_counts = df_rec['jobCategory_clean'].value_counts()
    categories = []
    for cat in job_categories:
        db_cat = CATEGORY_MAPPING.get(cat, cat)
        count = int(cat_counts.get(db_cat, 0))
        categories.append(JobTrendItem(name=cat, postings=count))
    categories = sorted(categories, key=lambda x: x.postings, reverse=True)
    
    # Companies
    top_companies = []
    if 'companyName' in df_rec.columns:
        comp_counts = df_rec['companyName'].dropna().value_counts().head(10)
        top_companies = [JobTrendItem(name=str(name), postings=int(count)) for name, count in comp_counts.items()]
        
    # Locations
    top_locations = []
    if 'location' in df_rec.columns:
        loc_counts = df_rec['location'].dropna().value_counts().head(10)
        top_locations = [JobTrendItem(name=str(name), postings=int(count)) for name, count in loc_counts.items()]
        
    return JobTrendsResponse(
        top_roles=top_roles,
        categories=categories,
        top_companies=top_companies,
        top_locations=top_locations,
        has_company_location=('companyName' in df_rec.columns and 'location' in df_rec.columns)
    )


@app.get("/skill-trends", response_model=SkillTrendsResponse)
def get_skill_trends():
    """Retrieves skill demand details, frequency analysis, and payment levels."""
    def to_item(row):
        avg_sal = float(row['averageSalary']) if not pd.isna(row['averageSalary']) else 0.0
        return SkillTrendItem(
            skill=str(row['skill']),
            frequency=int(row['skillFrequency']),
            demand_index=float(row['demandIndex']),
            average_salary=avg_sal,
            average_salary_lpa=avg_sal / 100000.0
        )
        
    # Top 20 by Frequency
    df_freq = df_demand.sort_values(by='skillFrequency', ascending=False).head(20)
    top_frequency = [to_item(row) for _, row in df_freq.iterrows()]
    
    # Top 20 by Demand Index
    df_idx = df_demand.sort_values(by='demandIndex', ascending=False).head(20)
    top_demand_index = [to_item(row) for _, row in df_idx.iterrows()]
    
    # Top 20 by Paying (filter frequency < 5 to keep it statistically reliable)
    df_pay = df_demand[df_demand['skillFrequency'] >= 5].sort_values(by='averageSalary', ascending=False).head(20)
    top_paying = [to_item(row) for _, row in df_pay.iterrows()]
    
    return SkillTrendsResponse(
        top_frequency=top_frequency,
        top_demand_index=top_demand_index,
        top_paying=top_paying
    )


@app.get("/salary-trends", response_model=SalaryTrendsResponse)
def get_salary_trends():
    """Returns salary breakdown by experience level and category."""
    df_sal = df_rec[df_rec['salaryAvailable'] == 1].copy()
    
    def get_exp_group(exp):
        if exp <= 2:
            return "0-2 Years"
        elif exp <= 5:
            return "2-5 Years"
        elif exp <= 10:
            return "5-10 Years"
        elif exp <= 15:
            return "10-15 Years"
        else:
            return "15+ Years"
            
    df_sal['exp_group'] = df_sal['averageExperience'].apply(get_exp_group)
    
    exp_groups = ["0-2 Years", "2-5 Years", "5-10 Years", "10-15 Years", "15+ Years"]
    experience_salary = []
    for group in exp_groups:
        sub_df = df_sal[df_sal['exp_group'] == group]
        count = len(sub_df)
        avg = float(sub_df['averageSalary'].mean()) if count > 0 else 0.0
        if np.isnan(avg):
            avg = 0.0
        experience_salary.append(
            SalaryExpTrendItem(
                experience_group=group,
                average_salary=avg,
                average_salary_lpa=avg / 100000.0,
                postings_count=count
            )
        )
        
    # Category average
    category_salary = []
    for cat in job_categories:
        db_cat = CATEGORY_MAPPING.get(cat, cat)
        sub_df = df_sal[df_sal['jobCategory_clean'] == db_cat]
        count = len(sub_df)
        avg = float(sub_df['averageSalary'].mean()) if count > 0 else 0.0
        if np.isnan(avg):
            avg = 0.0
        category_salary.append(
            SalaryCatTrendItem(
                category=cat,
                average_salary=avg,
                average_salary_lpa=avg / 100000.0,
                postings_count=count
            )
        )
        
    # Top paying skills
    df_pay = df_demand[df_demand['skillFrequency'] >= 5].sort_values(by='averageSalary', ascending=False).head(20)
    skills_salary = []
    for _, row in df_pay.iterrows():
        avg_sal = float(row['averageSalary']) if not pd.isna(row['averageSalary']) else 0.0
        skills_salary.append(
            SkillTrendItem(
                skill=str(row['skill']),
                frequency=int(row['skillFrequency']),
                demand_index=float(row['demandIndex']),
                average_salary=avg_sal,
                average_salary_lpa=avg_sal / 100000.0
            )
        )
        
    return SalaryTrendsResponse(
        experience_salary=experience_salary,
        category_salary=category_salary,
        skills_salary=skills_salary
    )


@app.get("/hiring-demand", response_model=HiringDemandResponse)
def get_hiring_demand():
    """Computes category metrics and scoring details for the user-friendly categories."""
    total_posts = len(df_rec)
    db_cat_counts = df_rec['jobCategory_clean'].value_counts()
    
    demand_by_category = []
    for frontend_cat, db_cat in CATEGORY_MAPPING.items():
        count = int(db_cat_counts.get(db_cat, 0))
        score = int((count / max_postings) * 40 + 60) if max_postings else 75
        if score > 100:
            score = 100
        pct = float((count / total_posts) * 100) if total_posts else 0.0
        demand_by_category.append(
            HiringDemandItem(
                category=frontend_cat,
                postings=count,
                percentage=pct,
                hiring_score=score
            )
        )
        
    sorted_demand = sorted(demand_by_category, key=lambda x: x.postings, reverse=True)
    highest_demand_cat = sorted_demand[0].category if sorted_demand else "N/A"
    
    return HiringDemandResponse(
        demand_by_category=demand_by_category,
        highest_demand_category=highest_demand_cat
    )


@app.get("/market-patterns", response_model=MarketPatternsResponse)
def get_market_patterns():
    """Generates dataset-derived, cautious data patterns."""
    insights = []
    
    # 1. Sector volume
    cat_counts = df_rec['jobCategory_clean'].value_counts()
    if len(cat_counts) > 0:
        top_cat = cat_counts.index[0]
        top_cat_pct = (cat_counts.iloc[0] / len(df_rec)) * 100
        frontend_cats = [f for f, d in CATEGORY_MAPPING.items() if d == top_cat]
        display_cat = frontend_cats[0] if frontend_cats else str(top_cat)
        insights.append(
            MarketPatternInsight(
                title="Dominant Job Sector",
                description=f"The '{display_cat}' segment represents the largest portion of analyzed job listings.",
                stat=f"{top_cat_pct:.2f}% of postings"
            )
        )
        
    # 2. Skill Frequency
    top_skill = df_demand.sort_values(by='skillFrequency', ascending=False).iloc[0]
    insights.append(
        MarketPatternInsight(
            title="Widespread Core Skill",
            description=f"'{top_skill['skill']}' appears most frequently across all processed postings, reflecting broad developer requirements.",
            stat=f"{int(top_skill['skillFrequency']):,} postings"
        )
    )
    
    # 3. Premium paying skill
    top_paying_skill = df_demand[df_demand['skillFrequency'] >= 10].sort_values(by='averageSalary', ascending=False).iloc[0]
    insights.append(
        MarketPatternInsight(
            title="Premium Compensation Skill",
            description=f"Postings containing '{top_paying_skill['skill']}' are associated with a high average disclosed salary in this dataset, indicating premium demand.",
            stat=f"₹{top_paying_skill['averageSalary']/100000.0:.2f} LPA average"
        )
    )
    
    # 4. Salary Growth
    df_sal = df_rec[df_rec['salaryAvailable'] == 1].copy()
    def get_exp_group(exp):
        if exp <= 2: return "0-2 Years"
        elif exp <= 5: return "2-5 Years"
        else: return "Other"
    df_sal['exp_group'] = df_sal['averageExperience'].apply(get_exp_group)
    exp_sal_means = df_sal.groupby('exp_group')['averageSalary'].mean()
    
    if "0-2 Years" in exp_sal_means and "2-5 Years" in exp_sal_means:
        entry_avg = exp_sal_means["0-2 Years"]
        mid_avg = exp_sal_means["2-5 Years"]
        growth = ((mid_avg - entry_avg) / entry_avg) * 100
        insights.append(
            MarketPatternInsight(
                title="Early Career Salary Growth",
                description="Salary average scales significantly when moving from Entry-Level (0-2 years) to Mid-Level (2-5 years) roles.",
                stat=f"+{growth:.1f}% growth"
            )
        )
        
    # 5. Co-occurrence Overlap
    co_occur_count = 0
    for tags in df_rec['tagsAndSkills_clean']:
        if 'python' in tags and 'sql' in tags:
            co_occur_count += 1
            
    insights.append(
        MarketPatternInsight(
            title="Popular Skill Synergy",
            description="Python and SQL frequently appear together in job postings, highlighting a strong industry combination for analytics and database roles.",
            stat=f"{co_occur_count:,} postings overlap"
        )
    )
    
    return MarketPatternsResponse(insights=insights)


@app.post("/analyze", response_model=AnalyzeResponse)
def analyze_career(request: AnalyzeRequest):
    """
    Analyzes a user's professional profile:
    - Preprocesses inputs using XGBoost feature pipeline
    - Predicts annual salary using dynamic default values if rating/reviews are omitted
    - Recommends new skills based on co-occurrence, including postings and demand metrics
    - Compares estimated salary to the actual experience group average in the category
    """
    # Map the user-friendly frontend category to the model-supported category
    model_category = CATEGORY_MAPPING.get(request.job_category)
    if model_category is None:
        raise HTTPException(
            status_code=422,
            detail=f"Validation failed: Selected job category '{request.job_category}' has no valid backend mapping."
        )

    # Fallback to backend-defined neutral defaults for optional ratings/reviews
    rating = request.company_rating if request.company_rating is not None else DEFAULT_COMPANY_RATING
    reviews = request.reviews_count if request.reviews_count is not None else DEFAULT_REVIEWS_COUNT

    # 1. Feature Preprocessing matching XGBoost model requirements (exact 311 columns)
    try:
        # Numeric Features: averageExperience, skillCount, AggregateRating, ReviewsCount
        num_features = np.array([[
            request.experience,
            len(request.current_skills),
            rating,
            reviews
        ]], dtype=float)
        csr_num = csr_matrix(num_features)

        # Top 100 binary skill features
        user_skills_lower = {s.strip().lower() for s in request.current_skills}
        skill_features = np.array([[
            1 if skill.lower() in user_skills_lower else 0 for skill in top_100_skills
        ]], dtype=float)
        csr_skills = csr_matrix(skill_features)

        # One-hot encoded job category features (in the saved category_columns order)
        category_features = np.array([[
            1 if col == model_category else 0 for col in category_columns
        ]], dtype=float)
        csr_categories = csr_matrix(category_features)

        # TF-IDF job title features
        tfidf_features = title_tfidf.transform([request.job_title])

        # Combine all features horizontally
        final_input = sp.hstack([
            csr_num,
            csr_skills,
            csr_categories,
            tfidf_features
        ], format='csr')

        # Verify dimension matches XGBoost expected features before prediction
        expected_features = model.n_features_in_
        if final_input.shape[1] != expected_features:
            raise HTTPException(
                status_code=500,
                detail=f"Dimension mismatch error. Model expects {expected_features} features, but preprocessed shape was {final_input.shape[1]}."
            )

        # Run Prediction (Target is log-transformed annual salary in millions of INR)
        log_salary = float(model.predict(final_input)[0])
        # Convert prediction back using expm1 (gives salary in Millions)
        predicted_salary_millions = np.expm1(log_salary)
        
        # Guard against negative predictions
        if predicted_salary_millions < 0.05:
            predicted_salary_millions = 0.05
            
        predicted_salary = float(predicted_salary_millions * 1000000.0)
        predicted_salary_lpa = float(predicted_salary / 100000.0)

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Error during feature engineering and model prediction: {str(e)}"
        )

    # 2. Market Statistics from recommendation_data
    # Filter by job category using its mapped database category
    postings = category_postings.get(model_category, [])
    if not postings:
        # Fallback case-insensitive match
        for cat, v in category_postings.items():
            if cat.lower() == model_category.lower():
                postings = v
                break

    category_job_postings = len(postings)

    # Hiring score calculation (0 to 100) based on category size
    category_hiring_score = int((category_job_postings / max_postings) * 40 + 60) if max_postings else 75
    if category_hiring_score > 100:
        category_hiring_score = 100

    # Matching jobs count: match category and title substring (case-insensitive)
    matching_postings = []
    user_title_lower = request.job_title.lower()
    for p in postings:
        if user_title_lower in p['title'].lower():
            matching_postings.append(p)
    matching_jobs = len(matching_postings)

    # Average market salary calculation (fallback benchmark)
    salaries = []
    if matching_postings:
        salaries = [p['averageSalary'] for p in matching_postings if p['averageSalary'] is not None and not pd.isna(p['averageSalary'])]
    if not salaries and postings:
        salaries = [p['averageSalary'] for p in postings if p['averageSalary'] is not None and not pd.isna(p['averageSalary'])]

    if salaries:
        average_market_salary = float(np.mean(salaries))
    else:
        average_market_salary = 600000.0
    
    average_market_salary_lpa = float(average_market_salary / 100000.0)

    # 3. Experience Group Calculations (0-2 Years, 2-5 Years, 5-10 Years, 10-15 Years, 15+ Years)
    if request.experience <= 2:
        experience_group = "0-2 Years"
    elif request.experience <= 5:
        experience_group = "2-5 Years"
    elif request.experience <= 10:
        experience_group = "5-10 Years"
    elif request.experience <= 15:
        experience_group = "10-15 Years"
    else:
        experience_group = "15+ Years"

    # Calculate average salary for user's experience group in the category
    group_salaries = []
    for p in postings:
        exp_val = p.get('averageExperience')
        sal_val = p.get('averageSalary')
        if exp_val is not None and sal_val is not None and not pd.isna(exp_val) and not pd.isna(sal_val):
            if exp_val <= 2:
                p_group = "0-2 Years"
            elif exp_val <= 5:
                p_group = "2-5 Years"
            elif exp_val <= 10:
                p_group = "5-10 Years"
            elif exp_val <= 15:
                p_group = "10-15 Years"
            else:
                p_group = "15+ Years"
                
            if p_group == experience_group:
                group_salaries.append(sal_val)

    if group_salaries:
        experience_group_average = float(np.mean(group_salaries))
    else:
        # Fallback to experience group average across the entire dataset
        df_sal_exp = df_rec[df_rec['salaryAvailable'] == 1].copy()
        def get_group_tmp(e):
            if e <= 2: return "0-2 Years"
            elif e <= 5: return "2-5 Years"
            elif e <= 10: return "5-10 Years"
            elif e <= 15: return "10-15 Years"
            else: return "15+ Years"
        df_sal_exp['exp_group'] = df_sal_exp['averageExperience'].apply(get_group_tmp)
        sub_sal = df_sal_exp[df_sal_exp['exp_group'] == experience_group]['averageSalary'].dropna()
        if len(sub_sal) > 0:
            experience_group_average = float(sub_sal.mean())
        else:
            experience_group_average = 400000.0
            
    experience_group_average_lpa = float(experience_group_average / 100000.0)

    # Dynamic comparison message
    comp_diff_pct = ((predicted_salary - experience_group_average) / experience_group_average) * 100 if experience_group_average else 0.0
    if comp_diff_pct >= 0:
        experience_group_comparison_message = f"Your estimated salary is {comp_diff_pct:.1f}% above the average salary for the {experience_group} experience group."
    else:
        experience_group_comparison_message = f"Your estimated salary is {abs(comp_diff_pct):.1f}% below the average salary for the {experience_group} experience group."

    # 4. Experience Insights for 4 standard groups (retained for visualization purposes)
    exp_groups = {
        "Entry-Level (0-2 yrs)": [],
        "Mid-Level (3-5 yrs)": [],
        "Senior-Level (6-10 yrs)": [],
        "Lead/Executive (10+ yrs)": []
    }
    for p in postings:
        exp_val = p.get('averageExperience')
        sal_val = p.get('averageSalary')
        if exp_val is not None and sal_val is not None and not pd.isna(exp_val) and not pd.isna(sal_val):
            if exp_val <= 2:
                exp_groups["Entry-Level (0-2 yrs)"].append(sal_val)
            elif exp_val <= 5:
                exp_groups["Mid-Level (3-5 yrs)"].append(sal_val)
            elif exp_val <= 10:
                exp_groups["Senior-Level (6-10 yrs)"].append(sal_val)
            else:
                exp_groups["Lead/Executive (10+ yrs)"].append(sal_val)

    experience_insights = []
    for gname, sals in exp_groups.items():
        avg = float(np.mean(sals)) if sals else 0.0
        experience_insights.append(
            ExperienceInsight(
                group=gname,
                average_salary=avg,
                average_salary_lpa=avg / 100000.0,
                count=len(sals)
            )
        )

    # 5. Skill Recommendation Engine (Co-occurrence)
    user_skills_set = {s.strip().lower() for s in request.current_skills}
    matching_skill_postings = []
    for p in postings:
        if any(s in user_skills_set for s in p['skills']):
            matching_skill_postings.append(p)

    source_postings = matching_skill_postings if matching_skill_postings else postings

    skill_counter = Counter()
    for p in source_postings:
        for s in p['skills']:
            if s not in user_skills_set:
                skill_counter[s] += 1

    top_recommended = [skill for skill, count in skill_counter.most_common(10)]

    if len(top_recommended) < 5:
        cat_skills = Counter()
        for p in postings:
            for s in p['skills']:
                if s not in user_skills_set and s not in top_recommended:
                    cat_skills[s] += 1
        top_recommended.extend([skill for skill, count in cat_skills.most_common(10 - len(top_recommended))])

    recommended_skills = [
        demand_dict[s]["skill"] if s in demand_dict else s.title()
        for s in top_recommended[:10]
    ]

    # Detailed recommendations format
    recommended_skills_detailed = []
    for rsk in recommended_skills:
        rsk_lower = rsk.lower()
        related_count = skill_counter.get(rsk_lower, 0)
        if related_count == 0:
            related_count = sum(1 for p in postings if rsk_lower in p['skills'])
            
        demand_idx = 0.0
        if rsk_lower in demand_dict:
            demand_idx = demand_dict[rsk_lower]["demand_index"]
            
        recommended_skills_detailed.append(
            RecommendedSkillInfo(
                skill=rsk,
                related_postings=related_count,
                demand_index=demand_idx
            )
        )

    # 6. Extract Demand Metrics
    unique_skills_lower = list(dict.fromkeys(list(user_skills_set) + [s.lower() for s in recommended_skills]))
    skill_demand = []
    for s in unique_skills_lower:
        if s in demand_dict:
            metrics = demand_dict[s]
            skill_demand.append(
                SkillDemandInfo(
                    skill=metrics["skill"],
                    frequency=metrics["frequency"],
                    frequency_score=metrics["frequency_score"],
                    average_salary=metrics["average_salary"],
                    salary_score=metrics["salary_score"],
                    demand_index=metrics["demand_index"]
                )
            )
        else:
            skill_demand.append(
                SkillDemandInfo(
                    skill=s.title(),
                    frequency=1,
                    frequency_score=0.00001,
                    average_salary=0.0,
                    salary_score=0.0,
                    demand_index=0.0
                )
            )

    # 7. Generate Personalized Recommendation text
    high_demand_missing = []
    for rs in recommended_skills:
        rs_lower = rs.lower()
        if rs_lower in demand_dict:
            high_demand_missing.append(demand_dict[rs_lower])
    
    high_demand_missing.sort(key=lambda x: x['demand_index'], reverse=True)
    top_missing_skills = [x['skill'] for x in high_demand_missing[:3]]

    rec_text = f"### Career Analysis for **{request.job_title}**\n\n"

    if comp_diff_pct > 15:
        rec_text += (
            f"🎯 **Market Standing: Outperforming**\n"
            f"Your estimated salary of **{predicted_salary_lpa:.2f} LPA** is **{abs(comp_diff_pct):.1f}% above** the average salary (**{experience_group_average_lpa:.2f} LPA**) for the {experience_group} experience group in the '{request.job_category}' sector.\n\n"
        )
    elif comp_diff_pct < -15:
        rec_text += (
            f"⚠️ **Market Standing: Opportunity to Negotiate**\n"
            f"Your estimated salary of **{predicted_salary_lpa:.2f} LPA** is **{abs(comp_diff_pct):.1f}% below** the average salary (**{experience_group_average_lpa:.2f} LPA**) for the {experience_group} experience group in the '{request.job_category}' sector. "
            f"There is substantial room for compensation negotiation. Master key missing technical skills to align your income with the top market tier.\n\n"
        )
    else:
        rec_text += (
            f"⚖️ **Market Standing: Fair Value**\n"
            f"Your estimated salary of **{predicted_salary_lpa:.2f} LPA** is closely aligned with the experience group average of **{experience_group_average_lpa:.2f} LPA**.\n\n"
        )

    if top_missing_skills:
        rec_text += (
            f"💡 **Upskilling Roadmap**\n"
            f"To accelerate your advancement and increase your bargaining power, consider learning these top-demand skills:\n\n"
        )
        for skill in top_missing_skills[:3]:
            info = demand_dict[skill.lower()]
            rec_text += (
                f"### • {skill.upper()}\n"
                f"- **Demand Index**: {info['demand_index']*100:.3f}%\n"
                f"- **Average Disclosed Salary**: {info['average_salary']/100000.0:.2f} LPA\n"
                f"- **Market Standing**: Highly sought-after qualification for {request.job_category}\n\n"
            )

    rec_text += "🚀 **Strategic Career Advice**\n"
    if request.experience <= 2:
        rec_text += (
            "Focus on establishing robust technical foundations. Master core languages and tools "
            "to make yourself self-sufficient and move into the next salary bracket."
        )
    elif request.experience <= 5:
        rec_text += (
            f"With {request.experience:.1f} years of experience, you are in a key growth phase. "
            "Transition from implementing specs to designing components. Mastering systems design and cloud scaling "
            "will help you command compensation above the experience group average."
        )
    elif request.experience <= 10:
        rec_text += (
            f"As a Senior professional with {request.experience:.1f} years of experience, focus on technical leadership, architecture, and mentoring. "
            "Help shape organizational engineering goals to step into lead/principal roles."
        )
    else:
        rec_text += (
            "Focus on technical strategy, organizational architectures, and engineering culture. "
            "Command premium compensation by aligning tech roadmaps directly with high-impact business outcomes."
        )

    return AnalyzeResponse(
        predicted_salary=predicted_salary,
        predicted_salary_lpa=predicted_salary_lpa,
        estimated_salary=predicted_salary,
        estimated_salary_lpa=predicted_salary_lpa,
        recommended_skills=recommended_skills,
        recommended_skills_detailed=recommended_skills_detailed,
        skill_demand=skill_demand,
        category_job_postings=category_job_postings,
        category_hiring_score=category_hiring_score,
        matching_jobs=matching_jobs,
        experience_group=experience_group,
        average_market_salary=average_market_salary,
        average_market_salary_lpa=average_market_salary_lpa,
        experience_group_average=experience_group_average,
        experience_group_average_lpa=experience_group_average_lpa,
        experience_group_comparison_message=experience_group_comparison_message,
        career_recommendation=rec_text,
        experience_insights=experience_insights
    )
