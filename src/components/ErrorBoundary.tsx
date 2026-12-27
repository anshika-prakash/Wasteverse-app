import { Component, type ErrorInfo, type ReactNode } from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Unexpected UI error' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[WasteVerse ErrorBoundary]', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="wrap" style={{ textAlign: 'center', paddingTop: 64 }}>
          <div className="box" style={{ maxWidth: 480, margin: '0 auto' }}>
            <h2>Something hiccuped</h2>
            <p className="mut">{this.state.message}</p>
            <button
              className="btn"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.hash = '#/';
                window.location.reload();
              }}
            >
              Reload WasteVerse
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
