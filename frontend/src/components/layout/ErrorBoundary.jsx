import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[400px] w-full h-full p-6 text-center animate-fade-in">
          <div className="w-16 h-16 rounded-full bg-crisis-red/10 flex items-center justify-center mb-4 border border-crisis-red/20 shadow-glow-red">
            <AlertTriangle className="w-8 h-8 text-crisis-red" />
          </div>
          <h2 className="text-xl font-bold text-white mb-2 tracking-tight">Something went wrong</h2>
          <p className="text-sm text-slate-400 max-w-md mb-6 leading-relaxed">
            The application encountered an unexpected error while rendering this component. 
            Detailed logs have been recorded in the console.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="btn-primary"
          >
            <RefreshCw className="w-4 h-4" /> Reload Page
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
