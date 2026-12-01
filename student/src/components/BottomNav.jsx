import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { LayoutDashboard, Layers, CalendarCheck, CreditCard, User } from 'lucide-react';

export default function BottomNav({ stats = {} }) {
  const location = useLocation();

  const tabs = [
    { id: 'dashboard', path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'groups', path: '/groups', label: 'Guruhlar', icon: Layers },
    { id: 'attendance', path: '/attendance', label: 'Davomat', icon: CalendarCheck },
    { id: 'payments', path: '/payments', label: "To'lovlar", icon: CreditCard, hasAlert: stats.currentMonthBalance < 0 },
    { id: 'profile', path: '/profile', label: 'Profilim', icon: User },
  ];

  const isTabActive = (tab) => {
    if (tab.path === '/dashboard') {
      return location.pathname === '/dashboard' || location.pathname === '/';
    }
    return location.pathname === tab.path || location.pathname.startsWith(`${tab.path}/`);
  };

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-stone-200 px-2 py-1 flex items-center justify-around z-40 shadow-xs">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = isTabActive(tab);

        return (
          <NavLink
            key={tab.id}
            to={tab.path}
            className={`flex flex-col items-center justify-center py-1 px-2 rounded-md transition-colors cursor-pointer relative ${
              isActive ? 'text-[#1B4332] font-semibold' : 'text-stone-400 hover:text-stone-700'
            }`}
          >
            <div className="relative">
              <Icon className="w-4 h-4" strokeWidth={isActive ? 2 : 1.5} />
              {tab.hasAlert && (
                <span className="absolute -top-1 -right-1 w-2 h-2 bg-rose-500 rounded-full" />
              )}
            </div>
            <span className="text-[10px] mt-0.5 tracking-tight">{tab.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
}
