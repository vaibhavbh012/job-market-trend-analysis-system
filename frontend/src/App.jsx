import React, { useState, useEffect } from 'react';
import { 
  Layers, 
  TrendingUp, 
  Key, 
  BarChart3, 
  Activity, 
  Compass, 
  AlertTriangle,
  Building,
  MapPin,
  FileText,
  Database,
  ArrowUpRight,
  ShieldCheck,
  CheckSquare,
  Info
} from 'lucide-react';
import CareerForm from './components/CareerForm';
import Dashboard from './components/Dashboard';
import { HorizontalBarChart, VerticalColumnChart } from './components/AnalyticsCharts';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

export default function App() {
  const [tab, setTab] = useState('overview');

  // Datasets
  const [marketOverview, setMarketOverview] = useState(null);
  const [marketPatterns, setMarketPatterns] = useState(null);
  const [jobTrends, setJobTrends] = useState(null);
  const [skillTrends, setSkillTrends] = useState(null);
  const [salaryTrends, setSalaryTrends] = useState(null);
  const [hiringDemand, setHiringDemand] = useState(null);

  // Analysis result
  const [analysisResult, setAnalysisResult] = useState(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState(null);

  // Lazy loading and error states for each tab
  const [loadingStates, setLoadingStates] = useState({
    overview: false,
    'job-trends': false,
    'skill-trends': false,
    'salary-trends': false,
    'hiring-demand': false,
  });

  const [errorStates, setErrorStates] = useState({
    overview: null,
    'job-trends': null,
    'skill-trends': null,
    'salary-trends': null,
    'hiring-demand': null,
  });

  // Dynamic fetcher based on active tab
  const fetchTabData = (tabName) => {
    if (tabName === 'career-analysis') return;
    
    // Check if cache already loaded
    if (tabName === 'overview' && marketOverview && marketPatterns) return;
    if (tabName === 'job-trends' && jobTrends) return;
    if (tabName === 'skill-trends' && skillTrends) return;
    if (tabName === 'salary-trends' && salaryTrends) return;
    if (tabName === 'hiring-demand' && hiringDemand) return;

    setLoadingStates(prev => ({ ...prev, [tabName]: true }));
    setErrorStates(prev => ({ ...prev, [tabName]: null }));

    const requests = [];
    if (tabName === 'overview') {
      requests.push(
        fetch(`${API_BASE_URL}/market-overview`).then(res => {
          if (!res.ok) throw new Error('Overview fetch failed');
          return res.json();
        }),
        fetch(`${API_BASE_URL}/market-patterns`).then(res => {
          if (!res.ok) throw new Error('Patterns fetch failed');
          return res.json();
        })
      );
    } else {
      requests.push(
        fetch(`${API_BASE_URL}/${tabName}`).then(res => {
          if (!res.ok) throw new Error(`${tabName} fetch failed`);
          return res.json();
        })
      );
    }

    Promise.all(requests)
      .then(results => {
        if (tabName === 'overview') {
          setMarketOverview(results[0]);
          setMarketPatterns(results[1]);
        } else if (tabName === 'job-trends') {
          setJobTrends(results[0]);
        } else if (tabName === 'skill-trends') {
          setSkillTrends(results[0]);
        } else if (tabName === 'salary-trends') {
          setSalaryTrends(results[0]);
        } else if (tabName === 'hiring-demand') {
          setHiringDemand(results[0]);
        }
        setLoadingStates(prev => ({ ...prev, [tabName]: false }));
      })
      .catch(err => {
        console.error(err);
        setErrorStates(prev => ({
          ...prev,
          [tabName]: 'Failed to connect to the Welcome analysis backend. Make sure the FastAPI server is running.'
        }));
        setLoadingStates(prev => ({ ...prev, [tabName]: false }));
      });
  };

  useEffect(() => {
    fetchTabData(tab);
  }, [tab]);

  // Handle Submit Analysis
  const handleAnalyze = (formData) => {
    setAnalysisLoading(true);
    setAnalysisError(null);
    setAnalysisResult(null);

    fetch(`${API_BASE_URL}/analyze`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(formData),
    })
      .then(res => {
        if (!res.ok) {
          return res.json().then(errData => {
            throw new Error(errData.detail || 'Analysis execution failed. Please verify credentials.');
          });
        }
        return res.json();
      })
      .then(data => {
        setAnalysisResult(data);
        setAnalysisLoading(false);
      })
      .catch(err => {
        console.error(err);
        setAnalysisError(err.message || 'Unable to connect to the backend analysis server.');
        setAnalysisLoading(false);
      });
  };

  // Render Functions for Views
  const renderOverviewContent = () => {
    const error = errorStates.overview;
    const loading = loadingStates.overview;
    const overview = marketOverview;
    const patterns = marketPatterns;

    if (loading) {
      return (
        <div className="chart-wrapper loading" style={{ minHeight: '300px' }}>
          <div className="spinner" />
          <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Compiling market stats...</span>
        </div>
      );
    }

    if (error) {
      return (
        <div className="chart-wrapper error">
          <AlertTriangle size={32} style={{ color: '#EF4444', marginBottom: '0.5rem' }} />
          <span>{error}</span>
        </div>
      );
    }

    if (!overview || !patterns) return null;

    return (
      <div className="tab-content">
        {/* Overview KPIs */}
        <div className="kpi-grid">
          <div className="kpi-card">
            <span className="kpi-lbl">Total Job Postings</span>
            <span className="kpi-val">{overview.total_postings.toLocaleString()}</span>
          </div>
          <div className="kpi-card">
            <span className="kpi-lbl">Unique Job Roles</span>
            <span className="kpi-val">{overview.unique_roles.toLocaleString()}</span>
          </div>
          {overview.has_company_location && (
            <>
              <div className="kpi-card">
                <span className="kpi-lbl">Total Hiring Companies</span>
                <span className="kpi-val">{overview.total_companies.toLocaleString()}</span>
              </div>
              <div className="kpi-card">
                <span className="kpi-lbl">Hiring Locations</span>
                <span className="kpi-val">{overview.total_locations.toLocaleString()}</span>
              </div>
            </>
          )}
          <div className="kpi-card">
            <span className="kpi-lbl">Salary Disclosed Postings</span>
            <span className="kpi-val">{overview.salary_disclosed_jobs.toLocaleString()}</span>
          </div>
          <div className="kpi-card">
            <span className="kpi-lbl">Unique Skills Analyzed</span>
            <span className="kpi-val">{overview.skills_analyzed.toLocaleString()}</span>
          </div>
        </div>

        {/* Emerging Job-Market Patterns */}
        <div className="glass-card" style={{ marginTop: '1rem' }}>
          <div className="card-title">
            <TrendingUp size={18} style={{ color: '#818CF8' }} />
            <span>Emerging Job-Market Patterns</span>
          </div>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
            Dataset-derived, cautious data patterns computed directly from active database logs.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {patterns.insights.map((ins, idx) => (
              <div key={idx} style={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'center', 
                padding: '0.75rem 1rem', 
                background: 'rgba(255,255,255,0.01)', 
                border: '1px solid rgba(255,255,255,0.03)', 
                borderRadius: '8px' 
              }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', maxWidth: '75%' }}>
                  <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'white' }}>{ins.title}</span>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{ins.description}</span>
                </div>
                <div style={{ 
                  fontSize: '0.9rem', 
                  fontWeight: 700, 
                  color: '#A5B4FC', 
                  background: 'rgba(99, 102, 241, 0.1)', 
                  padding: '0.35rem 0.75rem', 
                  borderRadius: '4px',
                  whiteSpace: 'nowrap'
                }}>
                  {ins.stat}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderJobTrendsContent = () => {
    const error = errorStates['job-trends'];
    const loading = loadingStates['job-trends'];
    const trends = jobTrends;

    if (loading) {
      return (
        <div className="chart-wrapper loading" style={{ minHeight: '300px' }}>
          <div className="spinner" />
          <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Loading job trend charts...</span>
        </div>
      );
    }

    if (error) {
      return (
        <div className="chart-wrapper error">
          <AlertTriangle size={32} style={{ color: '#EF4444', marginBottom: '0.5rem' }} />
          <span>{error}</span>
        </div>
      );
    }

    if (!trends) return null;

    return (
      <div className="tab-content">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
          
          <HorizontalBarChart 
            data={trends.top_roles} 
            labelKey="name" 
            valueKey="postings" 
            title="Top 10 Job Roles" 
            description="Ranking of job roles by posting volume"
          />

          <HorizontalBarChart 
            data={trends.categories} 
            labelKey="name" 
            valueKey="postings" 
            title="Job Postings by Category" 
            description="Category size distribution across the database"
          />

        </div>

        {trends.has_company_location && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginTop: '1.5rem' }}>
            <HorizontalBarChart 
              data={trends.top_companies} 
              labelKey="name" 
              valueKey="postings" 
              title="Top Hiring Companies" 
              description="Most active hiring companies in the dataset"
            />
            <HorizontalBarChart 
              data={trends.top_locations} 
              labelKey="name" 
              valueKey="postings" 
              title="Top Hiring Locations" 
              description="Hiring posting distribution by location"
            />
          </div>
        )}
      </div>
    );
  };

  const renderSkillTrendsContent = () => {
    const error = errorStates['skill-trends'];
    const loading = loadingStates['skill-trends'];
    const trends = skillTrends;

    if (loading) {
      return (
        <div className="chart-wrapper loading" style={{ minHeight: '300px' }}>
          <div className="spinner" />
          <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Loading skill trend charts...</span>
        </div>
      );
    }

    if (error) {
      return (
        <div className="chart-wrapper error">
          <AlertTriangle size={32} style={{ color: '#EF4444', marginBottom: '0.5rem' }} />
          <span>{error}</span>
        </div>
      );
    }

    if (!trends) return null;

    return (
      <div className="tab-content">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
          
          <HorizontalBarChart 
            data={trends.top_frequency} 
            labelKey="skill" 
            valueKey="frequency" 
            title="Top 20 Skills by Frequency" 
            description="Skills ordered by posting count frequency"
          />

          <HorizontalBarChart 
            data={trends.top_demand_index} 
            labelKey="skill" 
            valueKey="demand_index" 
            valueType="demand"
            title="Top Skills by Demand Index" 
            description="Dataset-derived demand index ranking (skill importance factor)"
          />

        </div>
      </div>
    );
  };

  const renderSalaryTrendsContent = () => {
    const error = errorStates['salary-trends'];
    const loading = loadingStates['salary-trends'];
    const trends = salaryTrends;

    if (loading) {
      return (
        <div className="chart-wrapper loading" style={{ minHeight: '300px' }}>
          <div className="spinner" />
          <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Loading salary trend charts...</span>
        </div>
      );
    }

    if (error) {
      return (
        <div className="chart-wrapper error">
          <AlertTriangle size={32} style={{ color: '#EF4444', marginBottom: '0.5rem' }} />
          <span>{error}</span>
        </div>
      );
    }

    if (!trends) return null;

    return (
      <div className="tab-content">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
          
          <VerticalColumnChart 
            data={trends.experience_salary.map(item => ({
              label: item.experience_group,
              avg: item.average_salary_lpa
            }))}
            labelKey="label"
            valueKey="avg"
            title="Average Salary by Experience Level"
            description="Indian salary benchmarks grouped by career bracket (in LPA)"
          />

          <HorizontalBarChart 
            data={trends.category_salary}
            labelKey="category"
            valueKey="average_salary_lpa"
            valueType="currency"
            title="Average Salary by Job Category"
            description="Sector-wide average compensation levels (in LPA)"
          />

        </div>


        
        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textAlign: 'center', marginTop: '1.5rem', opacity: 0.8 }}>
          * Salary insights are based on job postings with disclosed salary information.
        </div>
      </div>
    );
  };

  const renderHiringDemandContent = () => {
    const error = errorStates['hiring-demand'];
    const loading = loadingStates['hiring-demand'];
    const demand = hiringDemand;

    if (loading) {
      return (
        <div className="chart-wrapper loading" style={{ minHeight: '300px' }}>
          <div className="spinner" />
          <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Loading hiring metrics...</span>
        </div>
      );
    }

    if (error) {
      return (
        <div className="chart-wrapper error">
          <AlertTriangle size={32} style={{ color: '#EF4444', marginBottom: '0.5rem' }} />
          <span>{error}</span>
        </div>
      );
    }

    if (!demand) return null;

    return (
      <div className="tab-content">
        <div className="glass-card">
          <div className="card-title">
            <Activity size={18} style={{ color: '#10B981' }} />
            <span>Current Hiring Demand</span>
          </div>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
            Job Category size breakdown and dynamically computed hiring score coefficients.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {demand.demand_by_category.map((item, idx) => (
              <div key={idx} style={{ background: 'rgba(255,255,255,0.01)', border: '1px solid rgba(255,255,255,0.03)', padding: '1rem', borderRadius: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'white' }}>{item.category}</span>
                  <span style={{ fontSize: '0.8rem', color: '#10B981', fontWeight: 600 }}>Hiring Score: {item.hiring_score} / 100</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div className="bar-wrapper" style={{ flex: 1, height: '8px' }}>
                    <div className="bar-fill" style={{ width: `${item.hiring_score}%`, background: 'linear-gradient(90deg, #10B981, #059669)' }} />
                  </div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', width: '130px', textAlign: 'right' }}>
                    {item.postings.toLocaleString()} postings ({item.percentage.toFixed(2)}%)
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderCareerAnalysisContent = () => {
    return (
      <div className="dashboard-grid" style={{ gridTemplateColumns: '380px 1fr' }}>
        <div>
          <CareerForm onSubmit={handleAnalyze} loading={analysisLoading} />
        </div>
        <div style={{ position: 'relative' }}>
          {analysisLoading && (
            <div className="loading-overlay">
              <div className="spinner" />
              <div className="loading-text">Pre-processing pipeline features and making salary predictions...</div>
            </div>
          )}

          {analysisError ? (
            <div className="glass-card animate-fade-in" style={{ borderColor: 'rgba(239, 68, 68, 0.2)' }}>
              <div className="card-title" style={{ borderBottomColor: 'rgba(239, 68, 68, 0.1)', color: '#EF4444' }}>
                <AlertTriangle size={20} />
                <span>Prediction Execution Error</span>
              </div>
              <p style={{ color: '#FCA5A5', fontSize: '0.95rem', lineHeight: '1.5' }}>
                {analysisError}
              </p>
              <button 
                className="btn btn-secondary" 
                style={{ width: 'auto', marginTop: '1.5rem' }}
                 onClick={() => setAnalysisError(null)}
              >
                Dismiss
              </button>
            </div>
          ) : (
            <Dashboard data={analysisResult} />
          )}
        </div>
      </div>
    );
  };



  return (
    <div className="app-container">
      
      {/* Header Branding */}
      <header className="app-header">
        <div className="logo-container">
          <div className="logo-icon">
            <Layers size={24} />
          </div>
          <div>
            <h1 className="logo-text">Welcome</h1>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Job Market Trend Analysis System
            </span>
          </div>
        </div>
      </header>

      {/* Main layout with sticky Sidebar Navigation */}
      <div className="app-layout">
        
        {/* Sticky Sidebar Navigation */}
        <aside className="sidebar">
          <div style={{ padding: '0 0.5rem' }}>
            <h3 style={{ fontSize: '1.1rem', color: 'white', marginBottom: '0.25rem', fontWeight: 700 }}>Dashboard Navigation</h3>
            <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Analyze processed database aggregates.</p>
          </div>

          <nav className="nav-menu">
            <button 
              className={`nav-item ${tab === 'overview' ? 'active' : ''}`}
              onClick={() => setTab('overview')}
            >
              <Layers size={18} />
              <span>Overview</span>
            </button>
            <button 
              className={`nav-item ${tab === 'job-trends' ? 'active' : ''}`}
              onClick={() => setTab('job-trends')}
            >
              <TrendingUp size={18} />
              <span>Job Trends</span>
            </button>
            <button 
              className={`nav-item ${tab === 'skill-trends' ? 'active' : ''}`}
              onClick={() => setTab('skill-trends')}
            >
              <Key size={18} />
              <span>Skill Trends</span>
            </button>
            <button 
              className={`nav-item ${tab === 'salary-trends' ? 'active' : ''}`}
              onClick={() => setTab('salary-trends')}
            >
              <BarChart3 size={18} />
              <span>Salary Trends</span>
            </button>
            <button 
              className={`nav-item ${tab === 'hiring-demand' ? 'active' : ''}`}
              onClick={() => setTab('hiring-demand')}
            >
              <Activity size={18} />
              <span>Hiring Demand</span>
            </button>
            <button 
              className={`nav-item ${tab === 'career-analysis' ? 'active' : ''}`}
              onClick={() => setTab('career-analysis')}
            >
              <Compass size={18} />
              <span>Career Analysis</span>
            </button>
          </nav>
        </aside>

        {/* Primary Content Panel */}
        <section style={{ minHeight: '500px' }}>
          {tab === 'overview' && renderOverviewContent()}
          {tab === 'job-trends' && renderJobTrendsContent()}
          {tab === 'skill-trends' && renderSkillTrendsContent()}
          {tab === 'salary-trends' && renderSalaryTrendsContent()}
          {tab === 'hiring-demand' && renderHiringDemandContent()}
          {tab === 'career-analysis' && renderCareerAnalysisContent()}
        </section>

      </div>

      <footer style={{ marginTop: '3rem', textAlign: 'center', fontSize: '0.75rem', color: 'var(--text-muted)', borderTop: '1px solid var(--border-color)', paddingTop: '1.5rem' }}>
        Welcome Job Market Analytics Dashboard • Salary estimates powered by XGBoost regression models.
      </footer>

    </div>
  );
}
