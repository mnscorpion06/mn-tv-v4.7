import React from 'react';
import { RotateCcw } from 'lucide-react';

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
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('MN TV ErrorBoundary caught:', error);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen w-full bg-dark-surface text-dark-on-surface flex items-center justify-center p-8">
        <div className="max-w-md w-full rounded-[20px] bg-dark-surface-container border border-dark-outline-variant p-8 flex flex-col items-center text-center gap-4">
          <h1 className="font-headline text-[24px] font-semibold text-focus-ring">
            MN TV paused to recover
          </h1>
          <p className="text-[14px] text-dark-on-surface-variant leading-relaxed">
            Something interrupted playback or cloud sync. Reload to resume your launcher session.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-2 inline-flex items-center gap-2 rounded-full bg-pill-active text-on-pill-active px-6 py-2.5 text-[14px] font-semibold hover:opacity-90 transition-opacity"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reload MN TV</span>
          </button>
        </div>
      </div>
    );
  }
}
