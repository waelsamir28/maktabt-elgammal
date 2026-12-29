import React, { useState, useMemo } from 'react';
import {
  UserPlus,
  Shield,
  Trash2,
  CheckCircle2,
  Ban,
  FileSpreadsheet,
  Search,
} from 'lucide-react';
import type { SystemUser, AuditLogEntry, UserRole } from '../../types/erp';
import { todayISO } from '../../lib/erpService';
import { exportRowsToCsv } from '../../lib/csvExport';

interface UsersAndAuditPageProps {
  users: SystemUser[];
  auditLogs: AuditLogEntry[];
  currentUserId: string;
  onAddUser: (user: Omit<SystemUser, 'id'>) => void;
  onToggleUserActive: (id: string) => void;
  onDeleteUser: (id: string) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function UsersAndAuditPage({
  users,
  auditLogs,
  currentUserId,
  onAddUser,
  onToggleUserActive,
  onDeleteUser,
  onNotify,
}: UsersAndAuditPageProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState<UserRole>('cashier');
  const [logSearch, setLogSearch] = useState('');

  const filteredLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    return auditLogs
      .filter(
        (l) =>
          !q ||
          l.displayName.toLowerCase().includes(q) ||
          l.action.toLowerCase().includes(q) ||
          l.details.toLowerCase().includes(q)
      )
      .slice(0, 100);
  }, [auditLogs, logSearch]);

  function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    const uName = username.trim();
    const dName = displayName.trim();
    if (!uName || !password || !dName) {
      onNotify('يرجى استكمال اسم المستخدم وكلمة المرور والاسم الظاهر.', 'error');
      return;
    }
    if (users.some((u) => u.username.toLowerCase() === uName.toLowerCase())) {
      onNotify('اسم المستخدم موجود بالفعل.', 'error');
      return;
    }
    onAddUser({
      username: uName,
      password,
      displayName: dName,
      role,
      active: true,
    });
    setUsername('');
    setPassword('');
    setDisplayName('');
    onNotify(`تم إنشاء حساب "${dName}" بنجاح.`);
  }

  function handleExportLogs() {
    exportRowsToCsv(
      `سجل_الحركات_${todayISO()}`,
      ['التاريخ والوقت', 'المستخدم', 'الصلاحية', 'العملية', 'التفاصيل'],
      filteredLogs.map((l) => [
        new Date(l.timestampIso).toLocaleString('ar-EG'),
        l.displayName,
        l.role === 'manager' ? 'مدير النظام' : 'كاشير',
        l.action,
        l.details,
      ])
    );
    onNotify('تم تصدير سجل الحركات إلى Excel CSV.');
  }

  return (
    <div className="flex flex-col gap-4">
      {/* User Management Section */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#123B63]">
          <Shield className="w-4 h-4 text-[#2B629B]" />
          <span>إدارة حسابات المستخدمين والصلاحيات</span>
        </div>

        <form
          onSubmit={handleCreateUser}
          className="bg-[#F8FAFC] border border-[#E3EDF6] rounded p-3 flex flex-wrap items-center gap-2"
        >
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="الاسم الظاهر (مثال: أحمد كاشير)"
            className="flex-1 min-w-[150px] bg-[#EAF1F8] border border-[#CBD9E6] focus:bg-white focus:border-[#2B629B] rounded px-2.5 py-1.5 text-xs outline-none"
          />
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="اسم الدخول"
            className="w-36 bg-[#EAF1F8] border border-[#CBD9E6] focus:bg-white focus:border-[#2B629B] rounded px-2.5 py-1.5 text-xs font-num outline-none"
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="كلمة المرور"
            className="w-36 bg-[#EAF1F8] border border-[#CBD9E6] focus:bg-white focus:border-[#2B629B] rounded px-2.5 py-1.5 text-xs outline-none"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as UserRole)}
            className="bg-[#EAF1F8] border border-[#CBD9E6] rounded px-2.5 py-1.5 text-xs font-bold outline-none"
          >
            <option value="cashier">كاشير (مبيعات وتحصيل فقط)</option>
            <option value="manager">مدير النظام (صلاحية كاملة)</option>
          </select>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded bg-[#123B63] hover:bg-[#0E345A] text-white text-xs font-bold whitespace-nowrap cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>إضافة مستخدم</span>
          </button>
        </form>

        <div className="border border-[#CBD9E6] rounded overflow-x-auto bg-white">
          <table className="w-full text-xs border-collapse min-w-[600px]">
            <thead>
              <tr className="bg-[#E3EDF6] text-[#123B63] border-b-2 border-[#B9CEE3]">
                <th className="py-2 px-3 text-right font-bold border-l border-[#CBD9E6]">
                  الاسم
                </th>
                <th className="py-2 px-3 text-right font-bold border-l border-[#CBD9E6]">
                  اسم الدخول
                </th>
                <th className="py-2 px-3 text-right font-bold border-l border-[#CBD9E6]">
                  الصلاحية
                </th>
                <th className="py-2 px-3 text-center font-bold border-l border-[#CBD9E6]">
                  الحالة
                </th>
                <th className="py-2 px-3 text-center font-bold w-40">
                  إجراءات
                </th>
              </tr>
            </thead>
            <tbody>
              {users.map((u, idx) => {
                const isSelf = u.id === currentUserId;
                return (
                  <tr
                    key={u.id}
                    className={`border-b border-[#E6EEF6] ${
                      idx % 2 === 1 ? 'bg-[#F8FAFC]' : 'bg-white'
                    }`}
                  >
                    <td className="py-2 px-3 font-bold text-slate-900 border-l border-[#E6EEF6]">
                      {u.displayName}
                    </td>
                    <td className="py-2 px-3 font-num text-slate-700 border-l border-[#E6EEF6]">
                      {u.username}
                    </td>
                    <td className="py-2 px-3 font-bold border-l border-[#E6EEF6]">
                      {u.role === 'manager' ? (
                        <span className="text-[#123B63]">مدير النظام</span>
                      ) : (
                        <span className="text-[#2B629B]">كاشير</span>
                      )}
                    </td>
                    <td className="py-2 px-3 text-center border-l border-[#E6EEF6]">
                      {u.active ? (
                        <span className="text-emerald-700 font-bold">نشط</span>
                      ) : (
                        <span className="text-rose-700 font-bold">موقوف</span>
                      )}
                    </td>
                    <td className="py-1.5 px-2 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        {!isSelf && (
                          <>
                            <button
                              type="button"
                              onClick={() => onToggleUserActive(u.id)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#CBD9E6] bg-white hover:bg-[#EAF1F8] text-[#123B63] text-[11px] font-bold cursor-pointer"
                            >
                              {u.active ? (
                                <>
                                  <Ban className="w-3 h-3 text-amber-600" />
                                  <span>إيقاف</span>
                                </>
                              ) : (
                                <>
                                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                  <span>تفعيل</span>
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteUser(u.id)}
                              className="p-1 rounded border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer"
                              title="حذف الحساب"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                        {isSelf && (
                          <span className="text-[11px] text-slate-400">
                            الحساب الحالي
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Audit Log Section */}
      <div className="space-y-2.5 pt-2 border-t border-[#CBD9E6]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-[#123B63]">
            سجل الحركات والعمليات (آخر 100 حركة)
          </span>
          <div className="flex items-center gap-2">
            <div className="relative w-60">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                placeholder="بحث في سجل الحركات..."
                className="w-full bg-[#EAF1F8] border border-[#CBD9E6] rounded pr-8 pl-2.5 py-1 text-xs outline-none"
              />
            </div>
            <button
              type="button"
              onClick={handleExportLogs}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#CBD9E6] bg-white hover:bg-[#EAF1F8] text-[#123B63] text-xs font-bold cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
              <span>Excel</span>
            </button>
          </div>
        </div>

        <div className="border border-[#CBD9E6] rounded overflow-x-auto bg-white max-h-72 overflow-y-auto">
          <table className="w-full text-xs border-collapse min-w-[640px]">
            <thead className="sticky top-0">
              <tr className="bg-[#E3EDF6] text-[#123B63] border-b-2 border-[#B9CEE3]">
                <th className="py-2 px-3 text-right font-bold border-l border-[#CBD9E6] w-40">
                  التاريخ والوقت
                </th>
                <th className="py-2 px-3 text-right font-bold border-l border-[#CBD9E6] w-36">
                  المستخدم
                </th>
                <th className="py-2 px-3 text-right font-bold border-l border-[#CBD9E6] w-36">
                  نوع العملية
                </th>
                <th className="py-2 px-3 text-right font-bold">التفاصيل</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-slate-500">
                    لا توجد حركات مسجلة في السجل بعد.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((l, idx) => (
                  <tr
                    key={l.id}
                    className={`border-b border-[#E6EEF6] ${
                      idx % 2 === 1 ? 'bg-[#F8FAFC]' : 'bg-white'
                    }`}
                  >
                    <td className="py-1.5 px-3 font-num text-[11px] text-slate-600 border-l border-[#E6EEF6]">
                      {new Date(l.timestampIso).toLocaleString('ar-EG')}
                    </td>
                    <td className="py-1.5 px-3 font-bold text-[#123B63] border-l border-[#E6EEF6]">
                      {l.displayName}
                    </td>
                    <td className="py-1.5 px-3 font-semibold text-[#2B629B] border-l border-[#E6EEF6]">
                      {l.action}
                    </td>
                    <td className="py-1.5 px-3 text-slate-700">{l.details}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
