import React from 'react';
import { 
  TrendingUp, 
  Award, 
  Users, 
  Layers, 
  CheckCircle, 
  Compass, 
  BarChart3, 
  Activity,
  ArrowUpRight,
  Info,
  Layers2
} from 'lucide-react';
import { HorizontalBarChart, VerticalColumnChart } from './AnalyticsCharts';

export default function Dashboard({ data }) {
  if (!data) {
    return (
      <div className="empty-state animate-fade-in" style={{ padding: '4rem 2rem' }}>
        <Compass className="empty-state-icon" />
        <h3 className="empty-state-title">No Active Analysis</h3>
        <p className="empty-state-subtitle">
          Please input your job title, experience, category, and skills in the Career Analysis tab to estimate your positioning.
        </p>
      </div>
    );
  }

  const {
    estimated_salary,
    estimated_salary_lpa,
    recommended_skills_detailed = [],
    skill_demand = [],
    category_job_postings,
    category_hiring_score,
    matching_jobs,
    experience_group,
    experience_group_average,
    experience_group_average_lpa,
    experience_group_comparison_message,
    career_recommendation,
    experience_insights = []
  } = data;

  // Format currency in Indian format
  const formatINR = (num) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(num);
  };

  // Render markdown paragraphs
  const renderRecommendationHTML = (text) => {
    if (!text) return null;
    
    const lines = text.split('\n');
    let inList = false;
    let listItems = [];
    const elements = [];
    
    const renderTextWithBold = (txt) => {
      return txt.split('**').map((chunk, idx) => 
        idx % 2 === 1 ? <strong key={idx} style={{ color: 'white' }}>{chunk}</strong> : chunk
      );
    };

    const flushList = (key) => {
      if (listItems.length > 0) {
        elements.push(
          <ul key={`list-${key}`} style={{ marginLeft: '1.25rem', marginBottom: '1rem', listStyleType: 'disc' }}>
            {listItems}
          </ul>
        );
        listItems = [];
      }
      inList = false;
    };

    lines.forEach((line, index) => {
      const trimmed = line.trim();
      if (!trimmed) {
        flushList(index);
        return;
      }

      if (trimmed.startsWith('### ')) {
        flushList(index);
        elements.push(
          <h3 key={index} style={{ fontSize: '1.15rem', color: 'white', marginTop: '1.25rem', marginBottom: '0.75rem', fontWeight: 600 }}>
            {renderTextWithBold(trimmed.replace('### ', ''))}
          </h3>
        );
      } else if (trimmed.startsWith('- ')) {
        inList = true;
        listItems.push(
          <li key={`li-${index}`} style={{ marginBottom: '0.4rem', color: 'var(--text-secondary)' }}>
            {renderTextWithBold(trimmed.replace('- ', ''))}
          </li>
        );
      } else {
        flushList(index);
        elements.push(
          <p key={index} style={{ marginBottom: '1rem', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
            {renderTextWithBold(trimmed)}
          </p>
        );
      }
    });

    flushList('final');
    return elements;
  };

  return (
    <div className="analytics-panel animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      {/* 1. Core Predictions Strip */}
      <div className="prediction-strip" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        {/* Estimated Salary */}
        <div className="glass-card metric-card" style={{ padding: '1.5rem' }}>
          <div className="metric-label" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
            <span>Estimated Salary</span>
            <Info size={12} title="Estimated from patterns in disclosed salary job postings. Not guaranteed." style={{ cursor: 'help', color: 'var(--text-muted)' }} />
          </div>
          <div className="metric-value">{formatINR(estimated_salary)}</div>
          <div className="metric-value-lpa">
            ≈ <span style={{ fontSize: '2.5rem', fontWeight: 800 }}>{estimated_salary_lpa.toFixed(2)}</span> LPA
          </div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
            Estimated from patterns in disclosed salary job postings.
          </div>
          <div className="metric-icon-bg">
            <TrendingUp />
          </div>
        </div>

        {/* Experience Group Average */}
        <div className="glass-card metric-card secondary" style={{ padding: '1.5rem' }}>
          <div className="metric-label">Experience Group Average</div>
          <div className="metric-value">{formatINR(experience_group_average)}</div>
          <div className="metric-value-lpa cyan">
            ≈ <span style={{ fontSize: '2.5rem', fontWeight: 800, color: '#22D3EE' }}>{experience_group_average_lpa.toFixed(2)}</span> LPA
          </div>
          <div style={{ fontSize: '0.75rem', color: '#34D399', marginTop: '0.5rem', fontWeight: 600 }}>
            {experience_group_comparison_message}
          </div>
          <div className="metric-icon-bg">
            <Layers2 />
          </div>
        </div>
      </div>

      {/* 2. Mini Statistics Cards Grid */}
      <div className="stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
        {/* Experience Group */}
        <div className="mini-stat-card">
          <div className="mini-stat-icon indigo">
            <Layers size={20} />
          </div>
          <div className="mini-stat-details">
            <span className="mini-stat-val" style={{ fontSize: '1.05rem' }}>{experience_group}</span>
            <span className="mini-stat-lbl">Experience Bracket</span>
          </div>
        </div>

        {/* Matching Job Openings */}
        <div className="mini-stat-card">
          <div className="mini-stat-icon cyan">
            <Activity size={20} />
          </div>
          <div className="mini-stat-details">
            <span className="mini-stat-val">{matching_jobs.toLocaleString()}</span>
            <span className="mini-stat-lbl">Matching Job Postings</span>
          </div>
        </div>

        {/* Hiring Score */}
        <div className="mini-stat-card">
          <div className="mini-stat-icon emerald">
            <Award size={20} />
          </div>
          <div className="mini-stat-details">
            <span className="mini-stat-val">{category_hiring_score}/100</span>
            <span className="mini-stat-lbl">Current Hiring Demand</span>
          </div>
        </div>

        {/* Category Volume */}
        <div className="mini-stat-card">
          <div className="mini-stat-icon purple">
            <Users size={20} />
          </div>
          <div className="mini-stat-details">
            <span className="mini-stat-val">{category_job_postings.toLocaleString()}</span>
            <span className="mini-stat-lbl">Category Posting Count</span>
          </div>
        </div>
      </div>

      {/* 3. Charts and Visualizations Split */}
      <div className="viz-split" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        {/* Salary Insights Column Chart */}
        <VerticalColumnChart 
          data={experience_insights.map(item => ({
            label: item.group.split(' ')[0], // abbreviation
            avg_salary: item.average_salary_lpa
          }))}
          labelKey="label"
          valueKey="avg_salary"
          valueType="currency"
          title="Experience Salary Benchmarks"
          description="Average disclosed salary distributions in this job category"
        />

        {/* User Skill Demand Index Horizontal Chart */}
        <HorizontalBarChart 
          data={skill_demand.slice(0, 5)}
          labelKey="skill"
          valueKey="demand_index"
          valueType="demand"
          title="Current Skill Demand Index"
          description="Dataset-derived demand index metrics for current skills"
        />
      </div>

      {/* 4. Skill-Based Career Recommendations Section */}
      <div className="glass-card">
        <div className="card-title">
          <CheckCircle size={18} style={{ color: '#10B981' }} />
          <span>Recommended Skills (Co-occurrence Analysis)</span>
        </div>
        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
          Recommendations are based on skills frequently appearing in related job postings.
        </p>

        <div style={{ overflowX: 'auto' }}>
          <table className="demand-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={{ padding: '0.5rem', textAlign: 'left', fontSize: '0.75rem', borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>Recommended Skill</th>
                <th style={{ padding: '0.5rem', textAlign: 'right', fontSize: '0.75rem', borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>Related Job Postings</th>
                <th style={{ padding: '0.5rem', textAlign: 'right', fontSize: '0.75rem', borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>Demand Index</th>
              </tr>
            </thead>
            <tbody>
              {recommended_skills_detailed.map((skillItem) => (
                <tr key={skillItem.skill} style={{ borderBottom: '1px solid rgba(255,255,255,0.02)' }}>
                  <td style={{ padding: '0.65rem 0.5rem', fontSize: '0.85rem', fontWeight: 600, color: 'white' }}>{skillItem.skill}</td>
                  <td style={{ padding: '0.65rem 0.5rem', fontSize: '0.85rem', textAlign: 'right', color: 'var(--text-primary)' }}>
                    {skillItem.related_postings.toLocaleString()} related postings
                  </td>
                  <td style={{ padding: '0.65rem 0.5rem', fontSize: '0.85rem', textAlign: 'right' }}>
                    <span className="demand-badge" style={{ display: 'inline-block' }}>
                      {(skillItem.demand_index * 100).toFixed(3)}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 5. Custom Personalized Recommendation Text */}
      <div className="glass-card">
        <div className="card-title">
          <Compass size={18} style={{ color: '#3B82F6' }} />
          <span>Strategic Career Roadmap</span>
        </div>
        <div className="recommendation-markdown" style={{ fontSize: '0.95rem' }}>
          {renderRecommendationHTML(career_recommendation)}
        </div>
      </div>

    </div>
  );
}
