import { Component } from 'react'
import type { ReactNode, ErrorInfo } from 'react'

interface ErrorBoundaryProps {
  readonly children: ReactNode
}

interface ErrorBoundaryState {
  readonly hasError: boolean
}

export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(_error: Error, _errorInfo: ErrorInfo): void {
    // Error logging could go here
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '100vh',
          padding: '48px 24px',
          textAlign: 'center',
          fontFamily: 'var(--font-body)',
          color: 'var(--color-text)',
          backgroundColor: 'var(--color-bg)',
        }}>
          <h2 style={{
            fontFamily: 'var(--font-display)',
            fontSize: '28px',
            marginBottom: '16px',
          }}>
            Something went wrong.
          </h2>
          <p style={{
            color: 'var(--color-text-secondary)',
            marginBottom: '32px',
          }}>
            Refresh the page to try again.
          </p>
          <button
            onClick={() => window.location.reload()}
            style={{
              background: 'linear-gradient(135deg, var(--color-accent), #B85440)',
              color: 'var(--color-bg)',
              padding: '12px 32px',
              borderRadius: '100px',
              border: 'none',
              fontSize: '15px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
            type="button"
          >
            Refresh
          </button>
        </div>
      )
    }

    return this.props.children
  }
}
