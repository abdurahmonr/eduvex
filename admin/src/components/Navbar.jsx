import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { LogOut, UserCircle, Database, CheckCircle2, Key, Menu } from 'lucide-react';
import { getSupabaseConfig, saveSupabaseConfig } from '../api/supabase';
import Modal from './Modal';

export default function Navbar({ pageTitle, onOpenMobileMenu }) {
  const { user, logout } = useAuth();
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  
  const currentConfig = getSupabaseConfig();
  const [supabaseUrl, setSupabaseUrl] = useState(currentConfig.url);
  const [supabaseKey, setSupabaseKey] = useState(currentConfig.key);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSaveConfig = (e) => {
    e.preventDefault();
    saveSupabaseConfig(supabaseUrl, supabaseKey);
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      setIsConfigOpen(false);
      window.location.reload();
    }, 800);
  };

  return (
    <>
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
          {/* Supabase Status Button */}
          <button
            onClick={() => setIsConfigOpen(true)}
            className="inline-flex items-center gap-1.5 sm:gap-2 px-2 sm:px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer border border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
            title={currentConfig.isConfigured ? 'Supabase: Ulangan' : 'Supabase: Sozlash'}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${currentConfig.isConfigured ? 'bg-emerald-600' : 'bg-amber-500'}`} />
            <Database className="w-3.5 h-3.5 text-stone-400 shrink-0" strokeWidth={1.5} />
            <span className="hidden sm:inline">{currentConfig.isConfigured ? 'Supabase: Ulangan' : 'Supabase: Sozlash'}</span>
          </button>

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

      {/* Supabase Sozlamalari Modali */}
      <Modal
        isOpen={isConfigOpen}
        onClose={() => setIsConfigOpen(false)}
        title="Supabase API sozlamalari"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSaveConfig} className="space-y-3.5">
          <div className="p-3 bg-stone-50 border border-stone-200/80 rounded-md text-xs text-stone-700 space-y-1">
            <p className="font-medium flex items-center gap-1.5 text-stone-900">
              <Key className="w-3.5 h-3.5 text-stone-500" strokeWidth={1.5} />
              Supabase Project URL va Anon Key
            </p>
            <p className="text-stone-500 leading-relaxed text-[11px]">
              Bularni Supabase loyihangizdan (<strong>Project Settings → API</strong>) olasiz. Kiritilgach, ma'lumotlar to'g'ridan-to'g'ri Supabase bazangiz bilan sinxronlanadi.
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">
              Project URL
            </label>
            <input
              type="url"
              required
              placeholder="https://xyzcompany.supabase.co"
              value={supabaseUrl}
              onChange={(e) => setSupabaseUrl(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-stone-200 rounded-md text-xs focus:outline-none focus:border-[#1B4332] focus:ring-1 focus:ring-[#1B4332]/20 text-stone-900"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">
              Anon / Public Key
            </label>
            <textarea
              rows={4}
              required
              placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
              value={supabaseKey}
              onChange={(e) => setSupabaseKey(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-stone-200 rounded-md text-xs font-mono focus:outline-none focus:border-[#1B4332] focus:ring-1 focus:ring-[#1B4332]/20 text-stone-900"
            />
          </div>

          {savedSuccess && (
            <div className="p-2.5 bg-emerald-50 border border-emerald-200/60 rounded-md text-xs text-emerald-800 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
              <span>Sozlamalar saqlandi! Sahifa yangilanmoqda...</span>
            </div>
          )}

          <div className="pt-3 border-t border-stone-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsConfigOpen(false)}
              className="px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 rounded-md cursor-pointer border border-stone-200"
            >
              Bekor qilish
            </button>
            <button
              type="submit"
              className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#1B4332] hover:bg-[#143326] rounded-md shadow-xs transition-colors cursor-pointer"
            >
              Saqlash va Ulanish
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
