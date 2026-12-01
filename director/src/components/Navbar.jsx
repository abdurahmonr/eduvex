import React, { useState, useRef, useEffect } from 'react';
import { LogOut, Building2, Menu, ChevronDown, Check, Plus, MapPin } from 'lucide-react';

export default function Navbar({ 
  pageTitle, 
  userEmail, 
  onLogout, 
  onOpenMobileMenu,
  branches = [],
  selectedBranch = 'all',
  onSelectBranch,
  onOpenBranchModal
}) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Tashqariga bosilganda dropdownni yopish
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const currentBranch = branches.find(b => String(b.id) === String(selectedBranch));
  const activeLabel = selectedBranch === 'all' 
    ? 'Barcha filiallar (Umumiy)' 
    : (currentBranch ? currentBranch.name : 'Filial');

  return (
    <header className="h-14 bg-white border-b border-stone-200/90 px-3 sm:px-6 flex items-center justify-between shrink-0 select-none relative z-30">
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

      <div className="flex items-center gap-2 sm:gap-4 shrink-0">
        {/* Filial tanlash Dropdown (Branch Switcher) */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className={`inline-flex items-center gap-2 px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-lg border transition-all cursor-pointer shadow-2xs ${
              selectedBranch === 'all'
                ? 'bg-emerald-50/70 border-emerald-300 text-[#1B4332] hover:bg-emerald-100/60'
                : 'bg-white border-stone-200 text-stone-800 hover:bg-stone-50 hover:border-stone-300'
            }`}
          >
            {selectedBranch === 'all' ? (
              <Building2 className="w-3.5 h-3.5 text-[#1B4332] shrink-0" strokeWidth={1.7} />
            ) : (
              <MapPin className="w-3.5 h-3.5 text-stone-500 shrink-0" strokeWidth={1.7} />
            )}
            <span className="max-w-[120px] sm:max-w-[180px] truncate">{activeLabel}</span>
            <ChevronDown className={`w-3.5 h-3.5 text-stone-400 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
          </button>

          {/* Ochiluvchi menyu */}
          {dropdownOpen && (
            <div className="absolute right-0 mt-1.5 w-60 sm:w-64 bg-white rounded-lg shadow-lg border border-stone-200 py-1.5 z-50 animate-fadeIn text-xs">
              <div className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-stone-400 border-b border-stone-100">
                Filialni tanlang
              </div>

              {/* 1. Umumiy (Barcha filiallar) */}
              <button
                type="button"
                onClick={() => {
                  if (onSelectBranch) onSelectBranch('all');
                  setDropdownOpen(false);
                }}
                className={`w-full px-3 py-2 text-left flex items-center justify-between hover:bg-stone-50 cursor-pointer transition-colors ${
                  selectedBranch === 'all' ? 'bg-emerald-50/60 text-[#1B4332] font-semibold' : 'text-stone-700'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  <Building2 className="w-4 h-4 text-emerald-700 shrink-0" strokeWidth={1.5} />
                  <div className="truncate">
                    <p className="leading-tight">Barcha filiallar</p>
                    <p className="text-[10px] text-stone-400 font-normal">Umumiy konsolidatsiya & hisobot</p>
                  </div>
                </div>
                {selectedBranch === 'all' && <Check className="w-4 h-4 text-[#1B4332] shrink-0" />}
              </button>

              <div className="my-1 border-t border-stone-100" />

              {/* 2. Alohida filiallar ro'yxati */}
              <div className="max-h-52 overflow-y-auto divide-y divide-stone-50">
                {branches.length === 0 ? (
                  <div className="px-3 py-2 text-stone-400 text-center text-[11px]">
                    Hozircha filiallar yo'q
                  </div>
                ) : (
                  branches.map(b => {
                    const isSelected = String(selectedBranch) === String(b.id);
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => {
                          if (onSelectBranch) onSelectBranch(String(b.id));
                          setDropdownOpen(false);
                        }}
                        className={`w-full px-3 py-2 text-left flex items-center justify-between hover:bg-stone-50 cursor-pointer transition-colors ${
                          isSelected ? 'bg-stone-100 text-stone-900 font-semibold' : 'text-stone-700'
                        }`}
                      >
                        <div className="flex items-center gap-2 truncate">
                          <MapPin className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-[#1B4332]' : 'text-stone-400'}`} strokeWidth={1.5} />
                          <div className="truncate">
                            <p className="leading-tight truncate">{b.name}</p>
                            {b.address && <p className="text-[10px] text-stone-400 font-normal truncate">{b.address}</p>}
                          </div>
                        </div>
                        {isSelected && <Check className="w-3.5 h-3.5 text-[#1B4332] shrink-0" />}
                      </button>
                    );
                  })
                )}
              </div>

              {/* 3. Yangi filial qo'shish tugmasi */}
              {onOpenBranchModal && (
                <>
                  <div className="my-1 border-t border-stone-100" />
                  <button
                    type="button"
                    onClick={() => {
                      setDropdownOpen(false);
                      onOpenBranchModal();
                    }}
                    className="w-full px-3 py-2 text-left flex items-center gap-2 text-emerald-800 hover:bg-emerald-50/70 font-medium cursor-pointer transition-colors text-xs"
                  >
                    <Plus className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                    <span>Yangi filial qo'shish / Boshqarish</span>
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {/* User profile info */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          <div className="w-7 h-7 rounded-full bg-[#1B4332] text-white flex items-center justify-center font-medium text-xs shadow-xs shrink-0">
            <Building2 className="w-3.5 h-3.5" strokeWidth={1.5} />
          </div>
          <div className="text-left hidden lg:block">
            <p className="text-xs font-medium text-stone-900 leading-tight">
              {userEmail || 'Bosh Direktor'}
            </p>
            <p className="text-[10px] text-stone-500 uppercase tracking-wider">
              Bosh Direktor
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
