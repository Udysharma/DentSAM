import React from 'react';

interface Props {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

/**
 * ErrorBoundary catches any render-time errors in the component tree
 * and shows a friendly recovery screen instead of a blank page.
 */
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
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center',
          justifyContent: 'center', minHeight: '100dvh',
          background: 'var(--app-bg)', gap: '1.5rem',
          padding: '2rem', fontFamily: "'Inter', sans-serif",
          textAlign: 'center',
        }}>
          <div style={{ fontSize: '4rem' }}>⚠️</div>
          <h2 style={{
            fontFamily: "'Inter', sans-serif", fontSize: '1.5rem',
            fontWeight: 700, color: 'var(--app-text)', margin: 0,
          }}>
            Something went wrong
          </h2>
          <p style={{ color: 'var(--app-muted)', fontSize: '0.95rem', maxWidth: '28rem', margin: 0 }}>
            {this.state.error?.message || 'An unexpected error occurred.'}
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'center' }}>
            <button
              className="app-btn app-btn-primary"
              onClick={() => this.setState({ hasError: false, error: null })}
            >
              Try again
            </button>
            <button
              className="app-btn app-btn-secondary"
              onClick={() => { window.location.href = '/'; }}
            >
              Go to Home
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
