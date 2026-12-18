import { Component, type ErrorInfo, type ReactNode } from 'react';
import { COMPANY } from '../data/company';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = { hasError: false };

  public static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application error caught by boundary:', error, info.componentStack);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#111315] text-white flex items-center justify-center px-6 py-16">
          <div className="max-w-md w-full border border-[#2C3138] bg-[#1A1D21] p-8 space-y-5">
            <p className="text-xs font-mono text-[#FB923C]">{COMPANY.name}</p>
            <h1 className="text-2xl font-bold text-white">Something went wrong</h1>
            <p className="text-sm text-[#D1D5DB] leading-relaxed">
              Please reload the page. You can also reach us directly on {COMPANY.phoneDisplay}.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  window.location.href = '/';
                }}
                className="px-5 py-2.5 bg-[#F97316] text-[#111315] font-semibold text-sm rounded-sm hover:bg-[#EA580C] cursor-pointer"
              >
                Reload
              </button>
              <a
                href={COMPANY.phoneHref}
                className="px-5 py-2.5 border border-white/30 text-white text-sm rounded-sm hover:border-white"
              >
                Call Now
              </a>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
