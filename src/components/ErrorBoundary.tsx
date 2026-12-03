import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Beklenmeyen bir hata oluştu.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('Application ErrorBoundary caught an error:', error, errorInfo);
  }

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F7F7F5] dark:bg-[#111215] text-[#202124] dark:text-[#F3F4F6] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white dark:bg-[#191B20] border border-[#ECECEF] dark:border-[#2A2D36] rounded-3xl p-6 space-y-4 shadow-sm text-center">
            <h1 className="font-display text-lg font-bold text-[#981F35] dark:text-[#E56B7F]">
              Bağlantı veya Oturum Hatası
            </h1>
            <p className="text-xs sm:text-sm text-[#5E5E64] dark:text-[#A1A5B0] leading-relaxed">
              Uygulama verileri yüklenirken bir sorun oluştu. Sayfayı yenileyerek tekrar deneyebilirsiniz.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[44px] rounded-xl bg-[#981F35] hover:bg-[#681525] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Uygulamayı Yenile
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
