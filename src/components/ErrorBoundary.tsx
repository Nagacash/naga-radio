import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : 'Unexpected application error.',
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Application ErrorBoundary caught error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      let friendlyMessage = 'Something went wrong while syncing with Naga Radio Hub.';
      if (this.state.message.includes('Missing or insufficient permissions')) {
        friendlyMessage =
          'Permission denied: please sign in with an authorized curator account (sonic13.CH@gmail.com or maurice@nagacodex.cloud).';
      }

      return (
        <div className="min-h-screen bg-[#FAF5E8] text-[#121316] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-[#FFFDF7] border-[3px] border-[#121316] shadow-[8px_8px_0px_#121316] p-6 space-y-4">
            <p className="font-mono text-xs font-bold uppercase tracking-[0.08em] text-[#FF5A36]">
              NAGA RADIO HUB · RECOVERY
            </p>
            <h1 className="font-display text-2xl font-extrabold uppercase tracking-tight">
              SIGNAL INTERRUPTED
            </h1>
            <p className="text-sm text-[#4B525C] leading-relaxed">{friendlyMessage}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2.5 bg-[#F4C430] text-[#121316] border-2 border-[#121316] shadow-[3px_3px_0px_#121316] font-mono text-xs font-bold uppercase tracking-[0.06em] cursor-pointer"
            >
              RELOAD STUDIO
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
