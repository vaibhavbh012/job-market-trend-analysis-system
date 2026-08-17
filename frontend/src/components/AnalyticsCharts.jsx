import React, { useState } from 'react';
import { HelpCircle } from 'lucide-react';

export function HorizontalBarChart({ 
  data, 
  labelKey, 
  valueKey, 
  valueType = 'number', 
  title, 
  description,
  loading = false,
  error = null
}) {
  const [hoveredIndex, setHoveredIndex] = useState(null);

  if (loading) {
    return (
      <div className="chart-wrapper loading">
        <div className="spinner" style={{ width: '2rem', height: '2rem' }} />
        <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Loading chart data...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="chart-wrapper error">
        <span style={{ fontSize: '0.85rem', color: '#FCA5A5' }}>{error}</span>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="chart-wrapper empty">
        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No data available</span>
      </div>
    );
  }

  const maxValue = Math.max(...data.map(d => d[valueKey]), 0.0001);

  const formatValue = (val) => {
    if (valueType === 'currency') {
      return `₹${val.toFixed(2)} LPA`;
    }
    if (valueType === 'percentage') {
      return `${val.toFixed(1)}%`;
    }
    if (valueType === 'demand') {
      return `${(val * 100).toFixed(3)}%`;
    }
    return val.toLocaleString();
  };

  return (
    <div className="glass-card animate-fade-in" style={{ height: '100%' }}>
      {title && (
        <div style={{ marginBottom: '1rem' }}>
          <h4 style={{ fontSize: '1rem', color: 'white', marginBottom: '0.25rem', fontWeight: 600 }}>{title}</h4>
          {description && <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{description}</p>}
        </div>
      )}
      
      <div className="custom-bars" style={{ marginTop: '0.5rem' }}>
        {data.map((item, idx) => {
          const val = item[valueKey];
          const label = item[labelKey];
          const percentage = (val / maxValue) * 100;
          return (
            <div 
              key={idx} 
              className="bar-row"
              onMouseEnter={() => setHoveredIndex(idx)}
              onMouseLeave={() => setHoveredIndex(null)}
              style={{ padding: '0.25rem 0', borderRadius: '4px', transition: 'background 0.2s' }}
            >
              <div 
                className="bar-label" 
                title={label}
                style={{ 
                  width: '130px', 
                  fontSize: '0.75rem', 
                  color: hoveredIndex === idx ? 'white' : 'var(--text-secondary)',
                  fontWeight: hoveredIndex === idx ? 600 : 400
                }}
              >
                {label}
              </div>
              <div className="bar-wrapper" style={{ flex: 1, height: '10px' }}>
                <div 
                  className="bar-fill" 
                  style={{ 
                    width: `${percentage}%`,
                    background: hoveredIndex === idx 
                      ? 'linear-gradient(90deg, #A855F7, #6366F1)' 
                      : 'linear-gradient(90deg, #6366F1, #06B6D4)',
                    boxShadow: hoveredIndex === idx ? '0 0 8px rgba(99, 102, 241, 0.4)' : 'none'
                  }} 
                />
              </div>
              <div 
                className="bar-value"
                style={{ 
                  width: '85px', 
                  fontSize: '0.75rem', 
                  textAlign: 'right',
                  color: hoveredIndex === idx ? 'white' : 'var(--text-primary)',
                  fontWeight: 600
                }}
              >
                {formatValue(val)}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function VerticalColumnChart({ 
  data, 
  labelKey, 
  valueKey, 
  valueType = 'currency', 
  title, 
  description,
  loading = false,
  error = null,
  height = 200 
}) {
  const [hoveredIndex, setHoveredIndex] = useState(null);

  if (loading) {
    return (
      <div className="chart-wrapper loading" style={{ height: `${height + 80}px` }}>
        <div className="spinner" style={{ width: '2rem', height: '2rem' }} />
        <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Loading chart data...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="chart-wrapper error" style={{ height: `${height + 80}px` }}>
        <span style={{ fontSize: '0.85rem', color: '#FCA5A5' }}>{error}</span>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="chart-wrapper empty" style={{ height: `${height + 80}px` }}>
        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No data available</span>
      </div>
    );
  }

  const maxValue = Math.max(...data.map(d => d[valueKey]), 0.0001);

  const formatValue = (val) => {
    if (valueType === 'currency') {
      return `₹${val.toFixed(2)} LPA`;
    }
    return val.toLocaleString();
  };

  return (
    <div className="glass-card animate-fade-in" style={{ height: '100%' }}>
      {title && (
        <div style={{ marginBottom: '1.5rem' }}>
          <h4 style={{ fontSize: '1rem', color: 'white', marginBottom: '0.25rem', fontWeight: 600 }}>{title}</h4>
          {description && <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{description}</p>}
        </div>
      )}

      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-around', 
        alignItems: 'flex-end', 
        height: `${height}px`, 
        paddingBottom: '10px', 
        gap: '0.5rem',
        marginTop: '0.5rem'
      }}>
        {data.map((item, idx) => {
          const val = item[valueKey];
          const label = item[labelKey];
          const barHeight = maxValue ? (val / maxValue) * 100 : 0;
          const isHovered = hoveredIndex === idx;
          
          return (
            <div 
              key={idx} 
              style={{ 
                display: 'flex', 
                flexDirection: 'column', 
                alignItems: 'center', 
                flex: 1, 
                height: '100%', 
                justifyContent: 'flex-end' 
              }}
              onMouseEnter={() => setHoveredIndex(idx)}
              onMouseLeave={() => setHoveredIndex(null)}
            >
              <div style={{ 
                fontSize: '0.7rem', 
                fontWeight: 700, 
                color: isHovered ? 'white' : 'var(--text-secondary)', 
                marginBottom: '0.25rem',
                opacity: val > 0 ? 1 : 0
              }}>
                {formatValue(val)}
              </div>
              <div 
                style={{ 
                  width: '80%', 
                  maxWidth: '40px', 
                  height: `${barHeight * 0.7}px`, // Max 70% height to leave room for values
                  background: isHovered 
                    ? 'linear-gradient(to top, #A855F7, #6366F1)' 
                    : 'linear-gradient(to top, #6366F1, #3B82F6)',
                  borderRadius: '4px 4px 0 0',
                  transition: 'height 0.4s ease, background 0.2s',
                  boxShadow: isHovered ? '0 0 15px rgba(99, 102, 241, 0.4)' : 'none',
                  cursor: 'pointer'
                }}
              />
              <div 
                style={{ 
                  fontSize: '0.65rem', 
                  textAlign: 'center', 
                  color: isHovered ? 'white' : 'var(--text-secondary)', 
                  marginTop: '0.5rem',
                  fontWeight: isHovered ? 700 : 500,
                  whiteSpace: 'nowrap',
                  textOverflow: 'ellipsis',
                  overflow: 'hidden',
                  width: '100%'
                }}
                title={label}
              >
                {label}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
