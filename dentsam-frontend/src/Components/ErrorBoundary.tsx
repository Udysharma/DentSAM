import React from 'react';

interface Props {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export default class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[ErrorBoundary] Caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;

      return (
        <div
          style={{
            minHeight: '100svh',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            width: 'var(--page)',
            marginInline: 'auto',
            padding: '80px 0',
          }}
        >
          <p className="section-number">Runtime fault / recovery</p>
          <h1
            style={{
              margin: '0 0 24px',
              fontSize: 'clamp(48px, 8vw, 120px)',
              fontWeight: 560,
              letterSpacing: '-0.07em',
              lineHeight: 0.88,
            }}
          >
            Something broke.
          </h1>
          <p style={{ maxWidth: '560px', color: 'var(--ink-soft)', margin: '0 0 32px', fontSize: '17px' }}>
            {this.state.error?.message || 'An unexpected rendering error occurred.'}
          </p>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="ed-btn"
              onClick={() => this.setState({ hasError: false, error: null })}
            >
              <span>Try again</span>
              <span aria-hidden="true">↻</span>
            </button>
            <button
              type="button"
              className="ed-btn ed-btn--ghost"
              onClick={() => {
                window.location.href = '/';
              }}
            >
              <span>Return to overview</span>
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
