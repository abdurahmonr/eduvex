import React from 'react';
import { LogOut, GraduationCap, Menu } from 'lucide-react';

export default function Navbar({ pageTitle, teacher, onLogout, onOpenMobileMenu }) {
  return (
    <header className="h-14 bg-white border-b border-stone-200/90 px-3 sm:px-6 flex items-center justify-between shrink-0 select-none">
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <button
          onClick={onOpenMobileMenu}
          className="md:hidden p-1.5 -ml-1 text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded-md transition-colors cursor-pointer shrink-0"
          aria-label="Menyuni ochish"
        >
          <Menu className="w-5 h-5" strokeWidth={1.5} />
        </button>
        <h2 className="text-xs sm:text-sm font-semibold tracking-tight text-stone-900 truncate">{pageTitle}</h2>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* User profile info */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          <div className="w-7 h-7 rounded-full bg-[#1B4332] text-white flex items-center justify-center font-medium text-xs shadow-xs shrink-0">
            <GraduationCap className="w-3.5 h-3.5" strokeWidth={1.5} />
          </div>
          <div className="text-left hidden sm:block">
            <p className="text-xs font-medium text-stone-900 leading-tight">
              {teacher?.name || 'Ustoz'}
            </p>
            <p className="text-[10px] text-stone-500 font-mono tabular-nums">
              {teacher?.phone || 'Fan o\'qituvchisi'}
            </p>
          </div>

          {/* Logout button */}
          <button
            onClick={onLogout}
            title="Tizimdan chiqish"
            className="p-1.5 text-stone-400 hover:text-rose-600 hover:bg-stone-100 rounded transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </header>
  );
}
