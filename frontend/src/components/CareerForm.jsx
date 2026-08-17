import React, { useState, useEffect } from 'react';
import { Briefcase, Key, Star, MessageSquare, Plus, X, Layers, ChevronDown, ChevronUp } from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

export default function CareerForm({ onSubmit, loading }) {
  const [categories, setCategories] = useState([]);
  const [catLoading, setCatLoading] = useState(true);
  const [catError, setCatError] = useState(null);

  // Form State
  const [jobTitle, setJobTitle] = useState('');
  const [currentSkills, setCurrentSkills] = useState([]);
  const [skillInput, setSkillInput] = useState('');
  const [experience, setExperience] = useState(3.0);
  const [jobCategory, setJobCategory] = useState('');
  
  // Optional Company Context (Advanced section)
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [companyRating, setCompanyRating] = useState('');
  const [reviewsCount, setReviewsCount] = useState('');
  
  const [formError, setFormError] = useState(null);

  // Fetch job categories on mount
  useEffect(() => {
    fetch(`${API_BASE_URL}/categories`)
      .then((res) => {
        if (!res.ok) throw new Error('Failed to fetch job categories');
        return res.json();
      })
      .then((data) => {
        setCategories(data);
        if (data.length > 0) {
          const defaultCat = data.includes('Data, Cloud & Technology') 
            ? 'Data, Cloud & Technology' 
            : data[0];
          setJobCategory(defaultCat);
        }
        setCatLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setCatError('Could not connect to analysis backend.');
        setCatLoading(false);
      });
  }, []);

  // Handler to add skill tag
  const handleAddSkill = (e) => {
    e.preventDefault();
    const trimmed = skillInput.trim();
    if (trimmed && !currentSkills.some(s => s.toLowerCase() === trimmed.toLowerCase())) {
      setCurrentSkills([...currentSkills, trimmed]);
      setSkillInput('');
      setFormError(null);
    }
  };

  // Handler to remove skill tag
  const handleRemoveSkill = (indexToRemove) => {
    setCurrentSkills(currentSkills.filter((_, idx) => idx !== indexToRemove));
  };

  // Form Submission
  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError(null);

    // Client side validation
    if (!jobTitle.trim()) {
      setFormError('Job Title is required.');
      return;
    }
    if (currentSkills.length === 0) {
      setFormError('Please add at least one current skill.');
      return;
    }
    if (experience < 0) {
      setFormError('Experience must be a non-negative number.');
      return;
    }
    if (!jobCategory) {
      setFormError('Please select a job category.');
      return;
    }

    // Build payload using backend-neutral defaults if optional advanced context is blank
    const payload = {
      job_title: jobTitle,
      current_skills: currentSkills,
      experience: parseFloat(experience),
      job_category: jobCategory
    };

    if (companyRating !== '' && companyRating !== null) {
      const ratingFloat = parseFloat(companyRating);
      if (ratingFloat < 0 || ratingFloat > 5) {
        setFormError('Company Rating must be between 0.0 and 5.0.');
        return;
      }
      payload.company_rating = ratingFloat;
    }

    if (reviewsCount !== '' && reviewsCount !== null) {
      const reviewsInt = parseInt(reviewsCount, 10);
      if (reviewsInt < 0) {
        setFormError('Reviews Count must be non-negative.');
        return;
      }
      payload.reviews_count = reviewsInt;
    }

    onSubmit(payload);
  };



  return (
    <div className="glass-card animate-fade-in" style={{ maxWidth: '600px', margin: '0 auto' }}>
      <div className="card-title">
        <Briefcase size={20} style={{ color: '#818CF8' }} />
        <span>Analyze Career Profile</span>
      </div>
      <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
        Enter your career credentials to estimate salary positioning and get skill development recommendations.
      </p>

      <form onSubmit={handleSubmit}>
        {/* Job Title */}
        <div className="form-group">
          <label className="form-label" htmlFor="jobTitle">Job Title</label>
          <input
            id="jobTitle"
            type="text"
            className="form-control"
            placeholder="e.g. Data Scientist, Software Engineer"
            value={jobTitle}
            onChange={(e) => setJobTitle(e.target.value)}
            disabled={loading || catLoading}
          />
        </div>

        {/* Job Category */}
        <div className="form-group">
          <label className="form-label" htmlFor="jobCategory">Job Category</label>
          <select
            id="jobCategory"
            className="form-control"
            value={jobCategory}
            onChange={(e) => setJobCategory(e.target.value)}
            disabled={loading || catLoading || categories.length === 0}
          >
            {catLoading && <option>Loading categories...</option>}
            {catError && <option>Error loading categories</option>}
            {categories.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>

        {/* Current Skills Selector */}
        <div className="form-group">
          <label className="form-label">Current Skills</label>
          <div className="skills-input-container">
            <div className="skills-input-row">
              <input
                type="text"
                className="form-control"
                placeholder="Type a skill and click +"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddSkill(e); } }}
                disabled={loading || catLoading}
              />
              <button
                type="button"
                onClick={handleAddSkill}
                className="btn btn-secondary"
                style={{ width: 'auto', padding: '0 1rem', display: 'flex', alignItems: 'center' }}
                disabled={loading || catLoading}
              >
                <Plus size={18} />
              </button>
            </div>
            <div className="tags-display">
              {currentSkills.length === 0 ? (
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>No skills added yet.</span>
              ) : (
                currentSkills.map((skill, index) => (
                  <span key={skill} className="skill-tag">
                    {skill}
                    <button
                      type="button"
                      onClick={() => handleRemoveSkill(index)}
                      className="skill-tag-remove"
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Experience */}
        <div className="form-group">
          <label className="form-label" htmlFor="experience">Experience (Years)</label>
          <input
            id="experience"
            type="number"
            step="0.5"
            min="0"
            className="form-control"
            value={experience}
            onChange={(e) => setExperience(e.target.value)}
            disabled={loading || catLoading}
          />
        </div>

        {/* Collapsible Advanced Context Section */}
        <div style={{ marginBottom: '1.5rem', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '1rem' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setShowAdvanced(!showAdvanced)}
            style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center', 
              width: '100%', 
              background: 'none', 
              border: 'none',
              padding: '0.25rem 0'
            }}
          >
            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
              Advanced Company Context (Optional)
            </span>
            {showAdvanced ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>

          {showAdvanced && (
            <div className="animate-fade-in" style={{ marginTop: '1rem', background: 'rgba(7, 10, 19, 0.3)', padding: '1rem', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.04)' }}>
              {/* Company Rating */}
              <div className="form-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                  <label className="form-label" htmlFor="companyRating">Company Rating</label>
                  <span style={{ fontSize: '0.8rem', color: '#F59E0B', fontWeight: 600 }}>
                    {companyRating !== '' ? `${Number(companyRating).toFixed(1)} / 5.0` : 'Default (4.0)'}
                  </span>
                </div>
                <input
                  id="companyRating"
                  type="number"
                  step="0.1"
                  min="0"
                  max="5"
                  className="form-control"
                  placeholder="e.g. 4.2 (leaves default if empty)"
                  value={companyRating}
                  onChange={(e) => setCompanyRating(e.target.value)}
                  disabled={loading || catLoading}
                />
              </div>

              {/* Reviews Count */}
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="reviewsCount">Reviews Count</label>
                <input
                  id="reviewsCount"
                  type="number"
                  min="0"
                  className="form-control"
                  placeholder="e.g. 1500 (leaves default if empty)"
                  value={reviewsCount}
                  onChange={(e) => setReviewsCount(e.target.value)}
                  disabled={loading || catLoading}
                />
              </div>
            </div>
          )}
        </div>

        {formError && (
          <div className="error-box" style={{ marginBottom: '1rem' }}>
            <X size={16} />
            <span>{formError}</span>
          </div>
        )}

        {catError && (
          <div className="error-box" style={{ marginBottom: '1rem' }}>
            <X size={16} />
            <span>{catError}</span>
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '1.5rem' }}>
          <button
            type="submit"
            className="btn"
            disabled={loading || catLoading}
          >
            <Layers size={18} />
            {loading ? 'Evaluating Market Stand...' : 'Evaluate Career Profile'}
          </button>
        </div>
      </form>
    </div>
  );
}
