import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Unexpected orbital telemetry error.',
    };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 bg-[#040712] flex items-center justify-center p-6">
          <div className="max-w-md w-full glass-modal rounded-2xl p-6 text-center space-y-4">
            <h1 className="font-display text-xl font-extrabold text-[#eef7ff]">
              Telemetry System Recovery
            </h1>
            <p className="text-xs font-mono-hud text-[#9bc0e6] break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-xl cursor-pointer bg-[#38bdf8] text-[#040915] font-display font-bold text-xs tracking-wider px-5 py-2.5"
            >
              Reload Command Deck
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
