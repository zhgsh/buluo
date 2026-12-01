import React, { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
  isPermissionError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
      isPermissionError: false,
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const rawMsg = error?.message ?? String(error);
    let parsedError = rawMsg;
    let isPermissionError = rawMsg.includes('Missing or insufficient permissions');
    try {
      const json = JSON.parse(rawMsg) as { error?: string; operationType?: string; path?: string };
      if (json && typeof json.error === 'string') {
        parsedError = `${json.error} (${json.operationType ?? 'op'} @ ${json.path ?? 'unknown'})`;
        if (json.error.includes('Missing or insufficient permissions')) {
          isPermissionError = true;
        }
      }
    } catch {
      // Plain error message
    }
    return {
      hasError: true,
      errorMessage: parsedError,
      isPermissionError,
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full bg-[#140c06] text-amber-100 flex items-center justify-center p-6">
          <div className="max-w-lg w-full rounded-2xl bg-[#2a1c11] border-2 border-red-500/80 p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-red-300">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h2 className="text-lg font-extrabold">
                {this.state.isPermissionError ? '云端数据库权限或网络校验异常' : '应用遇到意外错误'}
              </h2>
            </div>
            <p className="text-xs text-amber-200/80 leading-relaxed break-words">
              {this.state.errorMessage}
            </p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => this.setState({ hasError: false, errorMessage: '', isPermissionError: false })}
                className="clash-btn px-4 py-2 rounded-xl bg-amber-500 border border-amber-950 text-amber-950 text-sm font-extrabold flex items-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                恢复界面
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
