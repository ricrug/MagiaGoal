import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Errore imprevisto durante l’esecuzione.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('Magix Strike ErrorBoundary:', error, errorInfo);
  }

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#080914] p-6 text-slate-100">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#111328] p-6">
            <h1 className="font-display text-xl font-bold text-white">
              Si è verificato un problema
            </h1>
            <p className="mt-2 text-sm text-slate-300">
              Ricarica la pagina per ripristinare la connessione o la scena di gioco.
            </p>
            <p className="font-mono-nums mt-3 break-all rounded-lg bg-black/30 p-3 text-xs text-rose-300">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 h-11 w-full rounded-xl bg-pink-600 font-semibold text-white hover:bg-pink-500"
            >
              Ricarica Applicazione
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
