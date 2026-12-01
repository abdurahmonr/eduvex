import React from 'react';
import { LogOut, Key, GraduationCap } from 'lucide-react';

export default function Navbar({ pageTitle, student, onLogout, onOpenChangePassword }) {
  const initial = student?.name ? student.name.charAt(0).toUpperCase() : 'O';

  return (
    <header className="h-14 bg-white border-b border-stone-200/90 px-3 sm:px-6 flex items-center justify-between shrink-0 select-none sticky top-0 z-30">
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <div className="md:hidden flex items-center gap-2 shrink-0">
          <div className="w-7 h-7 rounded-md bg-[#1B4332] text-white flex items-center justify-center font-bold text-xs shadow-xs">
            <GraduationCap className="w-4 h-4" strokeWidth={1.5} />
          </div>
          <span className="font-semibold text-stone-900 text-xs tracking-tight">student</span>
        </div>

        <h2 className="hidden md:block text-xs font-semibold tracking-tight text-stone-900 uppercase tracking-wider truncate">
          {pageTitle}
        </h2>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
        {/* Parol o'zgartirish */}
        <button
          onClick={onOpenChangePassword}
          title="Parolni yangilash"
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium text-stone-700 bg-white hover:bg-stone-50 border border-stone-200 transition-colors cursor-pointer"
        >
          <Key className="w-3.5 h-3.5 text-stone-400" strokeWidth={1.5} />
          <span className="hidden sm:inline text-[11px]">Parol</span>
        </button>

        {/* Profil */}
        <div className="flex items-center gap-2.5 pl-2.5 border-l border-stone-200">
          <div className="w-7 h-7 rounded-full bg-[#1B4332] text-white flex items-center justify-center font-semibold text-xs shadow-xs">
            {initial}
          </div>
          <div className="text-left hidden sm:block">
            <p className="text-xs font-medium text-stone-900 leading-tight">
              {student?.name || "O'quvchi"}
            </p>
            <p className="text-[10px] text-stone-400 font-mono tabular-nums">
              {student?.phone || 'Talaba'}
            </p>
          </div>

          {/* Chiqish */}
          <button
            onClick={onLogout}
            title="Tizimdan chiqish"
            className="p-1.5 text-stone-400 hover:text-rose-600 hover:bg-stone-50 rounded transition-colors cursor-pointer ml-0.5"
          >
            <LogOut className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </header>
  );
}
