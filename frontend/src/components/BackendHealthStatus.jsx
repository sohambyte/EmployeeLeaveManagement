import React from 'react';

const STATUS_CONFIG = {
  connected: {
    label: 'Backend Connected',
    bg: '#E9F8EE',
    color: '#1E6B45',
    border: '#CBEAD6',
    dotColor: '#2F9E68'
  },
  disconnected: {
    label: 'Backend Disconnected',
    bg: '#FDECEA',
    color: '#C0392B',
    border: '#F3C7C0',
    dotColor: '#C0392B'
  },
  loading: {
    label: 'Checking backend...',
    bg: '#F5FBF7',
    color: '#5B6D62',
    border: '#DDEFE3',
    dotColor: null
  }
};

function BackendHealthStatus({ status = 'loading' }) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.loading;

  return (
    <span
      role="status"
      aria-live="polite"
      data-testid="backend-health-status"
      className="d-inline-flex align-items-center gap-2 fw-semibold"
      style={{
        backgroundColor: config.bg,
        color: config.color,
        border: `1px solid ${config.border}`,
        borderRadius: '999px',
        padding: '6px 12px',
        fontSize: '0.78rem',
        lineHeight: 1,
        whiteSpace: 'nowrap'
      }}
    >
      {status === 'loading' ? (
        <span
          className="spinner-border spinner-border-sm"
          aria-hidden="true"
          style={{ width: '10px', height: '10px', borderWidth: '1.8px', color: config.color }}
        />
      ) : (
        <span
          aria-hidden="true"
          style={{
            width: '8px',
            height: '8px',
            borderRadius: '50%',
            backgroundColor: config.dotColor,
            display: 'inline-block',
            flexShrink: 0
          }}
        />
      )}
      <span>{config.label}</span>
    </span>
  );
}

export default BackendHealthStatus;
