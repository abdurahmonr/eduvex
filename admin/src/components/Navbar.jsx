import React from 'react';
import { useAuth } from '../context/AuthContext';
import { LogOut, UserCircle, Database, Menu } from 'lucide-react';
import { getSupabaseConfig } from '../api/supabase';

export default function Navbar({ pageTitle, onOpenMobileMenu }) {
  const { user, logout } = useAuth();
  const { isConfigured } = getSupabaseConfig();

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
        {/* Supabase Status Label */}
        <div
          className="inline-flex items-center gap-1.5 sm:gap-2 px-2 sm:px-2.5 py-1 rounded-md text-xs font-medium border border-stone-200 bg-stone-50/70 text-stone-700"
          title={isConfigured ? 'Supabase: Ulangan' : 'Supabase: Ulanmagan'}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${isConfigured ? 'bg-emerald-600' : 'bg-amber-500'}`} />
          <Database className="w-3.5 h-3.5 text-stone-400 shrink-0" strokeWidth={1.5} />
          <span className="hidden sm:inline">{isConfigured ? 'Supabase: Ulangan' : 'Supabase: Ulanmagan'}</span>
        </div>

        {/* Filial ko'rsatkichi */}
        {user?.branch_name && (
          <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-sky-50 text-sky-700 border border-sky-200/80" title="Biriktirilgan filial">
            <span className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-pulse" />
            <span className="max-w-[140px] truncate">{user.branch_name}</span>
          </div>
        )}

        {/* User profile info */}
        <div className="flex items-center gap-2 sm:gap-2.5 pl-2 sm:pl-3 border-l border-stone-200">
          <div className="w-7 h-7 rounded-full bg-stone-100 border border-stone-200/60 flex items-center justify-center text-stone-600 font-medium text-xs shrink-0">
            <UserCircle className="w-4 h-4 text-stone-500" strokeWidth={1.5} />
          </div>
          <div className="text-left hidden sm:block">
            <p className="text-xs font-medium text-stone-900 leading-tight">
              {user?.username || 'Admin'}
            </p>
            <p className="text-[10px] text-stone-500 uppercase tracking-wider truncate max-w-[120px]">
              {user?.branch_name || user?.role || 'Administrator'}
            </p>
          </div>

          {/* Logout button */}
          <button
            onClick={logout}
            title="Tizimdan chiqish"
            className="p-1.5 text-stone-400 hover:text-stone-900 hover:bg-stone-100 rounded transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </header>
  );
}
