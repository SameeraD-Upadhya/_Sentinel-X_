import React from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an unhandled error:", error, errorInfo);
  }

  handleReload = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-screen w-screen items-center justify-center bg-bg text-text p-6">
          <div className="max-w-md w-full bg-surface border border-border rounded-lg p-6 shadow-2xl space-y-4 text-center">
            <div className="w-12 h-12 rounded-full bg-critical/15 border border-critical/30 flex items-center justify-center text-critical mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-bold text-text">Interface Rendering Error</h2>
              <p className="text-xs text-muted mt-1">
                The console encountered an unexpected issue while rendering this view.
              </p>
            </div>
            {this.state.error && (
              <div className="bg-raised p-2.5 rounded border border-border text-[11px] font-mono text-critical text-left overflow-x-auto max-h-32">
                {this.state.error.message || String(this.state.error)}
              </div>
            )}
            <div className="pt-2 flex justify-center gap-3">
              <button
                type="button"
                onClick={this.handleReload}
                className="flex items-center gap-1.5 px-4 py-2 bg-accent hover:bg-accent/90 text-bg text-xs font-semibold rounded transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Reload Application
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
