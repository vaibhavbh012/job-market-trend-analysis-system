from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

def test_get_categories():
    print("Testing GET /categories...")
    response = client.get("/categories")
    assert response.status_code == 200
    categories = response.json()
    print(f"Categories count: {len(categories)}")
    assert "Data Science & Machine Learning" in categories
    assert len(categories) == 20

def test_get_model_info():
    print("\nTesting GET /model-info...")
    response = client.get("/model-info")
    assert response.status_code == 200
    info = response.json()
    assert info["target"] == "Annual Salary"

def test_get_market_overview():
    print("\nTesting GET /market-overview...")
    response = client.get("/market-overview")
    assert response.status_code == 200
    data = response.json()
    assert data["total_postings"] > 0

def test_get_job_trends():
    print("\nTesting GET /job-trends...")
    response = client.get("/job-trends")
    assert response.status_code == 200
    data = response.json()
    assert "top_roles" in data
    cat_names = [c["name"] for c in data["categories"]]
    assert "Data Science & Machine Learning" in cat_names

def test_get_skill_trends():
    print("\nTesting GET /skill-trends...")
    response = client.get("/skill-trends")
    assert response.status_code == 200

def test_get_salary_trends():
    print("\nTesting GET /salary-trends...")
    response = client.get("/salary-trends")
    assert response.status_code == 200
    data = response.json()
    cat_names = [c["category"] for c in data["category_salary"]]
    assert "Data Science & Machine Learning" in cat_names

def test_get_hiring_demand():
    print("\nTesting GET /hiring-demand...")
    response = client.get("/hiring-demand")
    assert response.status_code == 200
    data = response.json()
    cat_names = [c["category"] for c in data["demand_by_category"]]
    assert "Artificial Intelligence & Generative AI" in cat_names

def test_get_market_patterns():
    print("\nTesting GET /market-patterns...")
    response = client.get("/market-patterns")
    assert response.status_code == 200
    data = response.json()
    desc = data["insights"][0]["description"]
    print(f"Dominant Sector description: {desc}")
    assert "Recruitment & Customer Operations" not in desc
    assert "Human Resources & Recruitment" in desc or "Customer Service & Support" in desc

def test_post_analyze_categories():
    print("\nTesting POST /analyze with user-friendly categories...")
    
    categories_to_test = [
        "Data Science & Machine Learning",
        "Artificial Intelligence & Generative AI",
        "Cybersecurity & Information Security",
        "Human Resources & Recruitment",
        "Marketing & Digital Marketing"
    ]
    
    for category in categories_to_test:
        print(f"  Evaluating profile in: '{category}'")
        payload = {
            "job_title": "Data Engineer" if "Data" in category else "Specialist",
            "current_skills": ["Python", "SQL"] if "Data" in category else ["Management"],
            "experience": 4.5,
            "job_category": category
        }
        response = client.post("/analyze", json=payload)
        assert response.status_code == 200
        data = response.json()
        print(f"    Estimated Salary: {data['estimated_salary_lpa']:.2f} LPA")
        print(f"    Mapped Exp Group Avg: {data['experience_group_average_lpa']:.2f} LPA")
        assert "estimated_salary" in data

    # Test validation check for unmapped category
    print("\nTesting validation with invalid unmapped category...")
    bad_payload = {
        "job_title": "Engineer",
        "current_skills": ["C++"],
        "experience": 2.0,
        "job_category": "Astronomy & Outer Space"
    }
    response = client.post("/analyze", json=bad_payload)
    assert response.status_code == 422
    print("Validation successfully blocked unmapped category.")

if __name__ == "__main__":
    test_get_categories()
    test_get_model_info()
    test_get_market_overview()
    test_get_job_trends()
    test_get_skill_trends()
    test_get_salary_trends()
    test_get_hiring_demand()
    test_get_market_patterns()
    test_post_analyze_categories()
    print("\nAll category mapping backend tests passed successfully! 🎉")
