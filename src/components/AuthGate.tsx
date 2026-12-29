import React, { useState, useRef } from 'react';
import { User, Lock, LogIn, RotateCcw, Eye, EyeOff } from 'lucide-react';
import type { SystemUser } from '../types/erp';

interface AuthGateProps {
  users: SystemUser[];
  onLoginSuccess: (user: SystemUser) => void;
}

export function AuthGate({ users, onLoginSuccess }: AuthGateProps) {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin');
  const [showPass, setShowPass] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const userInputRef = useRef<HTMLInputElement>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    const uName = username.trim().toLowerCase();
    const matched = users.find(
      (u) => u.username.trim().toLowerCase() === uName && u.password === password
    );

    if (!matched) {
      setErrorMsg('اسم المستخدم أو كلمة المرور غير صحيحة.');
      return;
    }

    if (!matched.active) {
      setErrorMsg('هذا الحساب موقوف حالياً. يرجى مراجعة مدير النظام.');
      return;
    }

    onLoginSuccess(matched);
  }

  function handleClear() {
    setUsername('');
    setPassword('');
    setErrorMsg('');
    userInputRef.current?.focus();
  }

  return (
    <div
      dir="ltr"
      className="min-h-screen relative flex flex-col justify-between overflow-hidden bg-slate-900 select-none"
    >
      {/* Photorealistic Office Desk Backdrop matching reference screenshot */}
      <img
        src="/src/assets/images/erp_login_desk_bg_1798424015134.jpg"
        alt="خلفية مكتب الحسابات"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center"
      />
      <div className="absolute inset-0 bg-slate-950/35" />

      {/* Top Centered Brand Badge matching screenshot */}
      <div className="relative z-10 pt-8 flex justify-center">
        <div className="inline-flex items-center gap-2 bg-slate-900/80 border border-white/20 px-4 py-1.5 rounded-sm shadow-lg backdrop-blur-sm">
          <span className="bg-[#2B8CE6] text-white font-extrabold text-xs px-1.5 py-0.5 rounded-xs tracking-tight">
            MG
          </span>
          <span className="text-white font-bold text-sm tracking-wider">
            MAKTABAT EL-GAMAL
          </span>
        </div>
      </div>

      {/* Centered Translucent Dark Glass Login Card */}
      <div className="relative z-10 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-[440px] bg-slate-950/60 backdrop-blur-md border border-white/15 rounded-sm shadow-[0_20px_50px_rgba(0,0,0,0.45)] px-8 py-7">
          <div className="text-center mb-6">
            <h1 className="text-[#38BDF8] text-2xl font-extrabold tracking-wider leading-tight">
              WELCOME TO
            </h1>
            <p className="text-white text-sm font-medium tracking-widest mt-0.5">
              مكتبة الجمال — SYSTEM
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {/* Username Input Row */}
            <div className="flex items-stretch rounded-xs overflow-hidden shadow-sm border border-white/20">
              <input
                ref={userInputRef}
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="اسم المستخدم (admin)"
                autoComplete="username"
                className="flex-1 bg-white/95 focus:bg-white text-slate-900 text-sm px-3.5 py-2 outline-none font-medium"
              />
              <div className="w-10 bg-[#2B8CE6] text-white flex items-center justify-center shrink-0">
                <User className="w-4 h-4" />
              </div>
            </div>

            {/* Password Input Row */}
            <div className="flex items-stretch rounded-xs overflow-hidden shadow-sm border border-white/20 relative">
              <div className="relative flex-1 flex items-center bg-white/95 focus-within:bg-white">
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="كلمة المرور (admin)"
                  autoComplete="current-password"
                  className="w-full bg-transparent text-slate-900 text-sm pl-3.5 pr-9 py-2 outline-none font-medium"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((p) => !p)}
                  className="absolute right-2.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label="إظهار أو إخفاء كلمة المرور"
                >
                  {showPass ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              <div className="w-10 bg-[#2B8CE6] text-white flex items-center justify-center shrink-0">
                <Lock className="w-4 h-4" />
              </div>
            </div>

            {errorMsg && (
              <div
                dir="rtl"
                className="bg-rose-950/85 border border-rose-400/50 text-rose-100 text-xs px-3 py-2 rounded-xs text-right"
              >
                {errorMsg}
              </div>
            )}

            {/* Action Buttons Row: دخول & Clear */}
            <div className="pt-2 flex items-center justify-center gap-3">
              <button
                type="submit"
                className="w-32 bg-[#2B8CE6] hover:bg-[#1E7AD0] active:bg-[#1868B5] text-white font-bold text-xs py-2 px-4 rounded-xs shadow transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>دخول</span>
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="w-32 bg-[#2B8CE6] hover:bg-[#1E7AD0] active:bg-[#1868B5] text-white font-bold text-xs py-2 px-4 rounded-xs shadow transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Bottom Translucent Footer Strip matching screenshot */}
      <footer className="relative z-10 bg-slate-950/75 border-t border-white/10 px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-white/85">
        <span>Copyright © 2026 MAKTABAT EL-GAMAL. All rights reserved.</span>
        <span dir="rtl">للتصفح الأفضل ننصح باستخدام متصفح جوجل كروم</span>
      </footer>
    </div>
  );
}
