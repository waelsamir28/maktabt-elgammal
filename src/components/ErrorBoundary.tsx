import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen bg-[#F4F7FA] flex items-center justify-center p-6"
        >
          <div className="max-w-lg w-full bg-white rounded-lg border border-[#CBD9E6] shadow-lg overflow-hidden">
            <div className="bg-[#2B629B] text-white px-4 py-3 flex items-center gap-2 font-bold">
              <AlertTriangle className="w-5 h-5" />
              <span>تنبيه النظام — خطأ في التشغيل</span>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-sm text-slate-700 leading-relaxed">
                حدث خطأ غير متوقع أثناء معالجة البيانات. يمكنك إعادة تحميل
                الواجهة للمتابعة.
              </p>
              <div className="bg-[#EAF1F8] border border-[#CBD9E6] rounded p-3 text-xs text-slate-700 font-num break-all">
                {this.state.message}
              </div>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex items-center gap-2 bg-[#123B63] hover:bg-[#0E345A] text-white text-sm font-semibold px-4 py-2 rounded transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>إعادة تحميل النظام</span>
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
