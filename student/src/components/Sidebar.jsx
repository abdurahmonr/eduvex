import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Layers, 
  CalendarCheck, 
  CreditCard, 
  User, 
  CheckCircle2
} from 'lucide-react';

export default function Sidebar({ stats = {} }) {
  const location = useLocation();

  const menuItems = [
    { id: 'dashboard', path: '/dashboard', label: 'Boshqaruv Paneli', icon: LayoutDashboard },
    { id: 'groups', path: '/groups', label: 'Mening Guruhlarim', icon: Layers },
    { id: 'attendance', path: '/attendance', label: 'Mening Davomatim', icon: CalendarCheck },
    { id: 'payments', path: '/payments', label: "To'lovlar & Balans", icon: CreditCard, hasAlert: stats.currentMonthBalance < 0 },
    { id: 'profile', path: '/profile', label: 'Mening Profilim', icon: User },
  ];

  const isItemActive = (item) => {
    if (item.path === '/dashboard') {
      return location.pathname === '/dashboard' || location.pathname === '/';
    }
    return location.pathname === item.path || location.pathname.startsWith(`${item.path}/`);
  };

  return (
    <aside className="w-60 bg-white border-r border-stone-200/90 flex flex-col shrink-0 select-none hidden md:flex h-full">
      {/* Brand Logo */}
      <div className="h-14 flex items-center gap-2.5 px-4 border-b border-stone-200/90 shrink-0">
        <NavLink to="/dashboard" className="flex items-center gap-2.5">
          <img
            src="/logo.png"
            alt="Teacher Asqar"
            className="w-8 h-8 rounded-md object-cover shadow-xs shrink-0"
          />
          <div className="leading-tight">
            <h1 className="font-semibold text-stone-900 text-xs tracking-tight">Teacher Asqar</h1>
            <span className="text-[10px] text-stone-400 font-medium">O'quvchi Kabineti</span>
          </div>
        </NavLink>
      </div>

      {/* Navigation */}
      <div className="flex-1 py-3 px-2 space-y-1 overflow-y-auto">
        <p className="px-2.5 text-[10px] font-medium text-stone-400 uppercase tracking-wider mb-2">
          Asosiy Bo'limlar
        </p>

        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = isItemActive(item);

          return (
            <NavLink
              key={item.id}
              to={item.path}
              className={`w-full flex items-center justify-between px-2.5 py-2 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#1B4332] text-white shadow-xs'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-stone-50'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-stone-400'}`} strokeWidth={1.5} />
                <span>{item.label}</span>
              </div>

              {item.hasAlert && !isActive && (
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500" title="Qarzdorlik mavjud" />
              )}
            </NavLink>
          );
        })}
      </div>

      {/* Footer Info */}
      <div className="p-3 border-t border-stone-200/90 text-xs shrink-0">
        <div className="p-2.5 bg-[#FAF9F6] rounded-md border border-stone-200/60 space-y-1">
          <div className="flex items-center gap-1.5 text-stone-900 font-medium text-[11px]">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            <span>Teacher Asqar CRM</span>
          </div>
          <p className="text-[10px] text-stone-500 leading-normal">
            Davomat va to'lovlar doimiy onlayn sinxronlanadi.
          </p>
        </div>
      </div>
    </aside>
  );
}
