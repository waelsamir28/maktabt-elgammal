import { useState, useEffect } from 'react';
import { Calculator, X, Delete, Copy, Check } from 'lucide-react';

interface CalculatorModalProps {
  open: boolean;
  onClose: () => void;
}

export function CalculatorModal({ open, onClose }: CalculatorModalProps) {
  const [display, setDisplay] = useState('0');
  const [expression, setExpression] = useState('');
  const [justEvaluated, setJustEvaluated] = useState(false);
  const [copied, setCopied] = useState(false);

  function inputDigit(d: string) {
    setDisplay((prev) => {
      if (justEvaluated || prev === '0' || prev === 'خطأ') {
        setJustEvaluated(false);
        return d;
      }
      return prev.length >= 15 ? prev : prev + d;
    });
  }

  function inputDot() {
    if (justEvaluated) {
      setDisplay('0.');
      setJustEvaluated(false);
      return;
    }
    setDisplay((prev) => (prev.includes('.') ? prev : `${prev}.`));
  }

  function handleOperator(op: '+' | '-' | '*' | '/') {
    if (display === 'خطأ') return;
    setExpression(`${display} ${op}`);
    setJustEvaluated(true);
  }

  function evaluateExpression() {
    if (!expression) return;
    const parts = expression.trim().split(' ');
    if (parts.length !== 2) return;
    const left = Number(parts[0]);
    const op = parts[1];
    const right = Number(display);
    if (!Number.isFinite(left) || !Number.isFinite(right)) return;

    let result = 0;
    if (op === '+') result = left + right;
    else if (op === '-') result = left - right;
    else if (op === '*') result = left * right;
    else if (op === '/') {
      if (right === 0) {
        setDisplay('خطأ');
        setExpression('');
        setJustEvaluated(true);
        return;
      }
      result = left / right;
    }

    const rounded = Number(result.toFixed(4));
    setExpression('');
    setDisplay(String(rounded));
    setJustEvaluated(true);
  }

  function handlePercent() {
    const val = Number(display);
    if (!Number.isFinite(val)) return;
    setDisplay(String(Number((val / 100).toFixed(4))));
    setJustEvaluated(true);
  }

  function handleBackspace() {
    if (justEvaluated || display === 'خطأ') {
      setDisplay('0');
      setJustEvaluated(false);
      return;
    }
    setDisplay((prev) => (prev.length <= 1 ? '0' : prev.slice(0, -1)));
  }

  function handleClear() {
    setDisplay('0');
    setExpression('');
    setJustEvaluated(false);
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(display);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore clipboard errors
    }
  }

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        inputDigit(e.key);
      } else if (e.key === '.') {
        e.preventDefault();
        inputDot();
      } else if (e.key === '+' || e.key === '-' || e.key === '*' || e.key === '/') {
        e.preventDefault();
        handleOperator(e.key);
      } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        evaluateExpression();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Delete') {
        e.preventDefault();
        handleClear();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!open) return null;

  const opLabel = expression
    .replace('*', '×')
    .replace('/', '÷');

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0E345A]/45 backdrop-blur-[1px] flex items-center justify-center p-4 no-print"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-lg border border-[#CBD9E6] shadow-2xl w-full max-w-[300px] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#2B629B] text-white px-3.5 py-2 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-bold">
            <Calculator className="w-4 h-4" />
            <span>الآلة الحاسبة السريعة</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-white/15 cursor-pointer"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 space-y-2.5 bg-[#F4F7FA]">
          {/* Display Screen */}
          <div
            dir="ltr"
            className="bg-[#0E345A] text-white rounded-md p-3 border border-[#1E4F82]"
          >
            <div className="flex items-center justify-between text-[11px] text-[#9AC0E4] font-num min-h-[16px]">
              <button
                type="button"
                onClick={handleCopy}
                title="نسخ الناتج"
                className="inline-flex items-center gap-1 hover:text-white cursor-pointer"
              >
                {copied ? (
                  <Check className="w-3 h-3 text-emerald-300" />
                ) : (
                  <Copy className="w-3 h-3" />
                )}
                <span>{copied ? 'نُسخ' : 'نسخ'}</span>
              </button>
              <span>{opLabel}</span>
            </div>
            <div className="text-right text-2xl font-bold font-num tracking-wide mt-1 truncate">
              {display}
            </div>
          </div>

          {/* Keypad */}
          <div dir="ltr" className="grid grid-cols-4 gap-1.5 text-sm font-bold font-num">
            <button
              type="button"
              onClick={handleClear}
              className="py-2.5 rounded bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 cursor-pointer"
            >
              C
            </button>
            <button
              type="button"
              onClick={handleBackspace}
              className="py-2.5 rounded bg-white hover:bg-[#EAF1F8] border border-[#CBD9E6] text-[#123B63] flex items-center justify-center cursor-pointer"
              title="مسح رقم"
            >
              <Delete className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handlePercent}
              className="py-2.5 rounded bg-[#EAF1F8] hover:bg-[#DCEBFA] border border-[#CBD9E6] text-[#123B63] cursor-pointer"
            >
              %
            </button>
            <button
              type="button"
              onClick={() => handleOperator('/')}
              className="py-2.5 rounded bg-[#2B629B] hover:bg-[#1E4F82] text-white cursor-pointer"
            >
              ÷
            </button>

            {['7', '8', '9'].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => inputDigit(d)}
                className="py-2.5 rounded bg-white hover:bg-[#EAF1F8] border border-[#CBD9E6] text-slate-900 cursor-pointer"
              >
                {d}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleOperator('*')}
              className="py-2.5 rounded bg-[#2B629B] hover:bg-[#1E4F82] text-white cursor-pointer"
            >
              ×
            </button>

            {['4', '5', '6'].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => inputDigit(d)}
                className="py-2.5 rounded bg-white hover:bg-[#EAF1F8] border border-[#CBD9E6] text-slate-900 cursor-pointer"
              >
                {d}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleOperator('-')}
              className="py-2.5 rounded bg-[#2B629B] hover:bg-[#1E4F82] text-white cursor-pointer"
            >
              −
            </button>

            {['1', '2', '3'].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => inputDigit(d)}
                className="py-2.5 rounded bg-white hover:bg-[#EAF1F8] border border-[#CBD9E6] text-slate-900 cursor-pointer"
              >
                {d}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleOperator('+')}
              className="py-2.5 rounded bg-[#2B629B] hover:bg-[#1E4F82] text-white cursor-pointer"
            >
              +
            </button>

            <button
              type="button"
              onClick={() => inputDigit('0')}
              className="col-span-2 py-2.5 rounded bg-white hover:bg-[#EAF1F8] border border-[#CBD9E6] text-slate-900 cursor-pointer"
            >
              0
            </button>
            <button
              type="button"
              onClick={inputDot}
              className="py-2.5 rounded bg-white hover:bg-[#EAF1F8] border border-[#CBD9E6] text-slate-900 cursor-pointer"
            >
              .
            </button>
            <button
              type="button"
              onClick={evaluateExpression}
              className="py-2.5 rounded bg-[#0E345A] hover:bg-[#123B63] text-white cursor-pointer"
            >
              =
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
