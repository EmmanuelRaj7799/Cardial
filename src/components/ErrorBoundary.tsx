import React from 'react';
import { GoldenCrossIcon } from './SacredOrnaments';

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#FFFDF5] px-6 text-center text-[#14243D]">
          <GoldenCrossIcon className="mb-4 h-12 w-10" glow />
          <h1 className="font-heading text-3xl font-semibold">
            Something went quietly wrong
          </h1>
          <p className="mt-2 max-w-md text-sm text-[#14243D]/75">
            Please refresh the page to continue viewing the Celebration of God&apos;s Grace
            invitation.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="gold-button mt-6 rounded-full px-7 py-2.5 text-sm font-semibold cursor-pointer"
          >
            Refresh Invitation
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
