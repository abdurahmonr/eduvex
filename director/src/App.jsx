import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate, Navigate, Routes, Route, useParams } from 'react-router-dom';
import { 
  Building2, 
  Lock, 
  Mail, 
  User, 
  ArrowRight, 
  ArrowLeft,
  Users, 
  UserPlus, 
  Trash2, 
  CheckCircle2, 
  AlertCircle, 
  Key, 
  RefreshCw,
  DollarSign,
  UserCheck,
  CreditCard,
  GraduationCap,
  Layers,
  Search,
  Filter,
  Phone,
  Clock,
  Calendar,
  ShieldCheck,
  BookOpen,
  Trophy,
  Medal,
  Star,
  Eye,
  TrendingDown,
  Receipt,
  Wallet,
  PieChart,
  Edit3,
  Plus,
  UploadCloud,
  Image as ImageIcon,
  MapPin,
  X
} from 'lucide-react';
import { 
  supabase, 
  fetchBranches,
  createBranch,
  updateBranch,
  deleteBranch,
  createAdminAccount, 
  fetchAdmins, 
  removeAdmin,
  fetchDirectorDashboardStats,
  fetchDirectorFinances,
  fetchDirectorExpenses,
  createDirectorExpense,
  updateDirectorExpense,
  deleteDirectorExpense,
  fetchDirectorDebtors,
  fetchDirectorTeachers,
  fetchDirectorGroups,
  fetchDirectorGroupDetail,
  fetchDirectorLeads,
  getLocalDateString,
  getLocalMonthString
} from './lib/supabase';
import { isSessionExpired, touchSession, clearSession, setupSessionHeartbeat, saveCredentialToBrowser } from './lib/session';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import Modal from './components/Modal';

const STORAGE_KEY = 'director_session_last_active';
const SESSION_KEY = 'director_session';

const PAYMENT_METHODS = [
  { id: 'naqd', label: 'Naqd pul', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { id: 'karta', label: 'Plastik karta', color: 'bg-sky-50 text-sky-700 border-sky-200' }
];

function DirectorGroupDetailRoute() {
  const { groupId } = useParams();
  const navigate = useNavigate();
  const [group, setGroup] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDetail = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchDirectorGroupDetail(groupId);
      setGroup(data);
    } catch (e) {
      setError(e.message || "Guruh ma'lumotlarini yuklashda xatolik");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (groupId) loadDetail();
  }, [groupId]);

  if (loading) {
    return (
      <div className="py-16 text-center text-xs text-stone-400 bg-white rounded-lg border border-stone-200/90">
        <div className="inline-block w-4 h-4 border-2 border-stone-400 border-t-transparent rounded-full animate-spin mb-2" />
        <p>Guruh ma'lumotlari va reyting ballari yuklanmoqda...</p>
      </div>
    );
  }

  if (error || !group) {
    return (
      <div className="p-6 bg-white rounded-lg border border-stone-200/90 text-center space-y-3">
        <p className="text-xs text-rose-600 font-medium">{error || "Guruh topilmadi"}</p>
        <button
          onClick={() => navigate('/groups')}
          className="px-3 py-1.5 bg-[#1B4332] text-white text-xs font-medium rounded-md hover:bg-[#143326] cursor-pointer"
        >
          ← Guruhlarga qaytish
        </button>
      </div>
    );
  }

  const topStudents = group.topStudents || [];
  const avgScore = group.students_count > 0 ? Math.round(group.total_score / group.students_count) : 0;

  return (
    <div className="space-y-5">
      {/* Back button and Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-200/80">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/groups')}
            className="p-1.5 rounded-md border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 transition-colors cursor-pointer"
            title="Guruhlarga qaytish"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-stone-900">{group.name}</h2>
              <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-emerald-50 text-emerald-800 border border-emerald-200/60 uppercase">
                {group.status || 'Faol'}
              </span>
            </div>
            <p className="text-xs text-stone-500 mt-0.5">
              {group.courses?.name} • O'qituvchi: {group.teachers?.name || 'Biriktirilmagan'} ({group.teachers?.phone || '—'})
            </p>
          </div>
        </div>

        <button
          onClick={loadDetail}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-stone-50 text-stone-700 text-xs font-medium rounded-md border border-stone-200 cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5 text-stone-400" />
          <span>Yangilash</span>
        </button>
      </div>

      {/* 4 ta Statistik karta */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white p-3.5 rounded-lg border border-emerald-200 bg-gradient-to-br from-white to-emerald-50/40">
          <div className="flex items-center justify-between text-xs text-stone-500 mb-1">
            <span className="font-medium text-emerald-900">Guruh O'rtacha Bali</span>
            <Star className="w-4 h-4 text-emerald-700 fill-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-emerald-950 font-mono tabular-nums">
            {group.avg_score !== undefined ? group.avg_score : avgScore} ball
          </p>
          <span className="text-[10px] text-emerald-700 font-medium">Jami: {group.total_score || 0} ball</span>
        </div>

        <div className="bg-white p-3.5 rounded-lg border border-stone-200/90">
          <div className="flex items-center justify-between text-xs text-stone-500 mb-1">
            <span>O'quvchilar soni</span>
            <Users className="w-4 h-4 text-stone-400" />
          </div>
          <p className="text-2xl font-semibold text-stone-900 font-mono tabular-nums">
            {group.students_count} nafar
          </p>
          <span className="text-[10px] text-stone-400">Guruh tarkibi</span>
        </div>

        <div className="bg-white p-3.5 rounded-lg border border-stone-200/90">
          <div className="flex items-center justify-between text-xs text-stone-500 mb-1">
            <span>O'rtacha Baho</span>
            <Trophy className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-semibold text-stone-900 font-mono tabular-nums">
            {group.avg_grade !== undefined ? group.avg_grade : 0} ball
          </p>
          <span className="text-[10px] text-stone-400">{group.total_grades_count || 0} ta baho asosida</span>
        </div>

        <div className="bg-white p-3.5 rounded-lg border border-stone-200/90">
          <div className="flex items-center justify-between text-xs text-stone-500 mb-1">
            <span>Dars Jadvali</span>
            <Clock className="w-4 h-4 text-stone-400" />
          </div>
          <p className="text-xs font-semibold text-stone-900 mt-1">
            {group.days}
          </p>
          <span className="text-[11px] font-mono text-stone-500">{group.time} (Xona: {group.room || '—'})</span>
        </div>
      </div>

      {/* Top 3 Shoxsupasi (Podium) */}
      {topStudents.length > 0 && (
        <div className="bg-white border border-stone-200/90 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-3">
            <Trophy className="w-4 h-4 text-amber-500" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-900">
              Guruh Yetakchilari (Top 3 Shoxsupa)
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {topStudents.map((st, idx) => {
              const medals = [
                { bg: 'bg-amber-50 border-amber-200 text-amber-800', badge: '1-o\'rin 🥇' },
                { bg: 'bg-stone-50 border-stone-200 text-stone-700', badge: '2-o\'rin 🥈' },
                { bg: 'bg-orange-50/70 border-orange-200 text-orange-800', badge: '3-o\'rin 🥉' }
              ];
              const m = medals[idx] || medals[1];
              return (
                <div key={st.id} className={`p-3 rounded-lg border ${m.bg} flex items-center justify-between`}>
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-white border border-stone-200/80 font-bold text-xs flex items-center justify-center shrink-0">
                      {idx + 1}
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-stone-900 leading-tight">{st.name}</h4>
                      <p className="text-[10px] text-stone-500 font-mono mt-0.5">{st.phone || '—'}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-mono font-bold text-stone-900">{st.total_score} ball</span>
                    <span className="block text-[9px] uppercase tracking-wider font-medium text-stone-500">{m.badge}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Guruh Talabalarining to'liq reyting jadvali */}
      <div className="bg-white border border-stone-200/90 rounded-lg p-5">
        <div className="pb-3 border-b border-stone-100 mb-3">
          <h3 className="text-sm font-semibold text-stone-900">
            Guruh Reytingi & Ballar Jurnali ({group.students?.length || 0} o'quvchi)
          </h3>
          <p className="text-xs text-stone-500 mt-0.5">
            Darsdagi baholar asosida shakllangan umumiy ballar va davomat ko'rsatkichlari
          </p>
        </div>

        {(!group.students || group.students.length === 0) ? (
          <div className="py-8 text-center text-xs text-stone-400 bg-stone-50/50 rounded border border-dashed border-stone-200">
            Ushbu guruhda hozircha o'quvchilar ro'yxatdan o'tmagan
          </div>
        ) : (
          <div className="border border-stone-200/80 rounded-md overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[650px]">
              <thead className="bg-stone-50/60 text-stone-500 font-medium uppercase tracking-wider border-b border-stone-200/80 whitespace-nowrap">
                <tr>
                  <th className="px-4 py-2.5">O'rin</th>
                  <th className="px-4 py-2.5">O'quvchi F.I.SH</th>
                  <th className="px-4 py-2.5">Telefon</th>
                  <th className="px-4 py-2.5 text-center">O'rtacha Baho</th>
                  <th className="px-4 py-2.5 text-center">Baholar Yig'indisi</th>
                  <th className="px-4 py-2.5 text-center">Davomat (Qatnashgan)</th>
                  <th className="px-4 py-2.5 text-right">Umumiy Ball</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-stone-700">
                {group.students.map((st) => (
                  <tr key={st.id} className="hover:bg-stone-50/60 transition-colors">
                    <td className="px-4 py-3 font-mono tabular-nums whitespace-nowrap">
                      {st.rank === 1 ? (
                        <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-100 text-amber-800 font-bold text-xs">
                          1
                        </span>
                      ) : st.rank === 2 ? (
                        <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-stone-200 text-stone-800 font-bold text-xs">
                          2
                        </span>
                      ) : st.rank === 3 ? (
                        <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-orange-100 text-orange-800 font-bold text-xs">
                          3
                        </span>
                      ) : (
                        <span className="text-stone-400 px-2">{st.rank}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-medium text-stone-900 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-stone-100 text-stone-600 font-medium text-[11px] flex items-center justify-center border border-stone-200/60 shrink-0">
                          {st.name?.charAt(0).toUpperCase()}
                        </div>
                        <span>{st.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-stone-600 tabular-nums whitespace-nowrap">{st.phone || '—'}</td>
                    <td className="px-4 py-3 font-mono text-center tabular-nums text-stone-900 whitespace-nowrap">
                      <span className="font-semibold text-stone-900">{st.avg_grade > 0 ? st.avg_grade + ' ball' : '—'}</span>
                      <span className="block text-[10px] text-stone-400 font-sans">({st.grade_count || 0} ta baho)</span>
                    </td>
                    <td className="px-4 py-3 font-mono text-center tabular-nums text-stone-700 whitespace-nowrap">
                      {st.grade_sum} ball
                    </td>
                    <td className="px-4 py-3 font-mono text-center tabular-nums text-stone-700 whitespace-nowrap">
                      {st.attended_count} dars
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-emerald-800 text-sm tabular-nums whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800">
                        ⭐ {st.total_score}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default function App() {
  const [session, setSession] = useState(() => {
    const saved = localStorage.getItem(SESSION_KEY);
    if (!saved) return null;

    if (isSessionExpired(STORAGE_KEY)) {
      localStorage.removeItem(SESSION_KEY);
      clearSession(STORAGE_KEY);
      return null;
    }

    try {
      return JSON.parse(saved);
    } catch {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
  });

  const [authLoading, setAuthLoading] = useState(() => {
    const saved = localStorage.getItem(SESSION_KEY);
    if (saved && !isSessionExpired(STORAGE_KEY)) {
      return false;
    }
    return true;
  });

  // Login form
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [directorName, setDirectorName] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // URL routing orqali boshqariladigan faol tab: 'dashboard' | 'admins' | 'teachers' | 'groups' | 'finances' | 'debtors' | 'leads'
  const location = useLocation();
  const navigate = useNavigate();

  const validTabs = ['dashboard', 'branches', 'admins', 'teachers', 'groups', 'finances', 'expenses', 'debtors', 'leads'];
  const rawTab = location.pathname.replace(/^\//, '').split('/')[0];
  const currentTab = validTabs.includes(rawTab) ? rawTab : 'dashboard';
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const setCurrentTab = (tab) => {
    const target = tab.startsWith('/') ? tab : `/${tab}`;
    navigate(target);
  };

  // Filiallar (Branches) tizimi holatlari
  const [branches, setBranches] = useState([]);
  const [loadingBranches, setLoadingBranches] = useState(false);
  const [selectedBranch, setSelectedBranch] = useState(() => {
    return localStorage.getItem('director_selected_branch') || 'all';
  });
  const [isBranchModalOpen, setIsBranchModalOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState(null);
  const [branchFormData, setBranchFormData] = useState({ name: '', address: '', phone: '' });
  const [branchFormError, setBranchFormError] = useState('');
  const [branchSubmitting, setBranchSubmitting] = useState(false);
  const [deleteBranchTarget, setDeleteBranchTarget] = useState(null);
  const [deletingBranch, setDeletingBranch] = useState(false);

  // Adminlar boshqaruvi
  const [admins, setAdmins] = useState([]);
  const [loadingAdmins, setLoadingAdmins] = useState(false);
  const [adminError, setAdminError] = useState('');
  const [adminSuccess, setAdminSuccess] = useState('');

  // Yangi admin qo'shish modal
  const [isAddAdminOpen, setIsAddAdminOpen] = useState(false);
  const [newAdmin, setNewAdmin] = useState({ name: '', email: '', password: '', branch_id: '' });
  const [submittingAdmin, setSubmittingAdmin] = useState(false);
  const [addAdminError, setAddAdminError] = useState('');

  // Adminni o'chirish tasdiqlash modali
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Dashboard Statistikasi
  const [dashboardData, setDashboardData] = useState({
    monthlyRevenue: 0,
    monthlyExpenses: 0,
    netProfit: 0,
    profitMargin: 0,
    monthlyDebtorsCount: 0,
    totalStudents: 0,
    totalGroups: 0,
    totalLeads: 0,
    convertedLeads: 0,
    recentPayments: [],
    currentMonth: ''
  });
  const [statsLoading, setStatsLoading] = useState(false);

  // Yangi monitoring bo'limlari holatlari
  const [finances, setFinances] = useState([]);
  const [loadingFinances, setLoadingFinances] = useState(false);
  const [financeSearch, setFinanceSearch] = useState('');
  const [financeMethodFilter, setFinanceMethodFilter] = useState('all');

  // Xarajatlar monitoringi va boshqaruvi
  const [expenses, setExpenses] = useState([]);
  const [loadingExpenses, setLoadingExpenses] = useState(false);
  const [expenseMonth, setExpenseMonth] = useState(getLocalMonthString());
  const [expenseSearch, setExpenseSearch] = useState('');
  const [expenseMethodFilter, setExpenseMethodFilter] = useState('all');
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [expenseFormData, setExpenseFormData] = useState({
    title: '',
    amount: '',
    date: getLocalDateString(),
    month: getLocalMonthString(),
    payment_method: 'naqd',
    receipt_image: '',
    notes: ''
  });
  const [expenseFormError, setExpenseFormError] = useState('');
  const [expenseSubmitting, setExpenseSubmitting] = useState(false);
  const [imageCompressing, setImageCompressing] = useState(false);
  const [viewingDirectorReceipt, setViewingDirectorReceipt] = useState(null);
  const [deleteExpenseTarget, setDeleteExpenseTarget] = useState(null);
  const [deletingExpense, setDeletingExpense] = useState(false);
  const directorFileInputRef = useRef(null);

  const [debtorsData, setDebtorsData] = useState({ debtors: [], totalExpected: 0, totalPaid: 0, totalDebt: 0 });
  const [loadingDebtors, setLoadingDebtors] = useState(false);
  const [debtorSearch, setDebtorSearch] = useState('');

  const [teachers, setTeachers] = useState([]);
  const [loadingTeachers, setLoadingTeachers] = useState(false);

  const [groups, setGroups] = useState([]);
  const [loadingGroups, setLoadingGroups] = useState(false);

  const [leads, setLeads] = useState([]);
  const [loadingLeads, setLoadingLeads] = useState(false);
  const [leadStatusFilter, setLeadStatusFilter] = useState('all');

  // 1. Sessiyani kuzatish
  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data: { session: supaSession } }) => {
      if (supaSession) {
        if (!isSessionExpired(STORAGE_KEY)) {
          setSession(supaSession);
          localStorage.setItem(SESSION_KEY, JSON.stringify(supaSession));
          touchSession(STORAGE_KEY);
        } else {
          handleLogout();
        }
      }
      setAuthLoading(false);
    }).catch(() => {
      setAuthLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, supaSession) => {
      if (supaSession) {
        setSession(supaSession);
        localStorage.setItem(SESSION_KEY, JSON.stringify(supaSession));
        touchSession(STORAGE_KEY);
      } else if (event === 'SIGNED_OUT') {
        const saved = localStorage.getItem(SESSION_KEY);
        if (saved) {
          try {
            const parsed = JSON.parse(saved);
            if (!parsed?.isCustom) {
              setSession(null);
              localStorage.removeItem(SESSION_KEY);
              clearSession(STORAGE_KEY);
            }
          } catch {}
        }
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Sessiya faolligi
  useEffect(() => {
    if (!session) return;
    const cleanup = setupSessionHeartbeat(STORAGE_KEY, () => {
      handleLogout();
    });
    return () => cleanup();
  }, [session]);

  // Ma'lumotlarni yuklash funksiyalari (Filiallar bo'yicha integratsiyalashgan)
  const loadBranches = async () => {
    if (!supabase) return;
    setLoadingBranches(true);
    try {
      const data = await fetchBranches();
      setBranches(data || []);
      if (selectedBranch !== 'all' && data && !data.some(b => String(b.id) === String(selectedBranch))) {
        handleSelectBranch('all');
      }
    } catch (e) {
      console.warn('Filiallarni yuklashda xatolik:', e);
    } finally {
      setLoadingBranches(false);
    }
  };

  const handleSelectBranch = (branchId) => {
    setSelectedBranch(branchId);
    localStorage.setItem('director_selected_branch', branchId);
  };

  const loadAdmins = async (branchId = selectedBranch) => {
    if (!supabase) return;
    setLoadingAdmins(true);
    setAdminError('');
    try {
      const data = await fetchAdmins(branchId);
      setAdmins(data);
    } catch (err) {
      setAdminError(err.message || 'Adminlarni yuklashda xatolik');
    } finally {
      setLoadingAdmins(false);
    }
  };

  const loadStats = async (branchId = selectedBranch) => {
    if (!supabase) return;
    setStatsLoading(true);
    try {
      const res = await fetchDirectorDashboardStats(branchId);
      setDashboardData(res);
    } catch (e) {
      console.warn('Statistikani olishda xatolik:', e);
    } finally {
      setStatsLoading(false);
    }
  };

  const loadFinances = async (branchId = selectedBranch) => {
    if (!supabase) return;
    setLoadingFinances(true);
    try {
      const res = await fetchDirectorFinances(branchId);
      setFinances(res);
    } catch (e) {
      console.warn('Moliya yuklashda xatolik:', e);
    } finally {
      setLoadingFinances(false);
    }
  };

  const loadExpenses = async (branchId = selectedBranch) => {
    if (!supabase) return;
    setLoadingExpenses(true);
    try {
      const res = await fetchDirectorExpenses(expenseMonth, branchId);
      setExpenses(res);
    } catch (e) {
      console.warn('Xarajatlarni yuklashda xatolik:', e);
    } finally {
      setLoadingExpenses(false);
    }
  };

  const handleDirectorImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setExpenseFormError('Faqat rasm fayllari (JPG, PNG, WebP) yuklanishi mumkin!');
      return;
    }

    setImageCompressing(true);
    setExpenseFormError('');

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 1200;
        const MAX_HEIGHT = 1200;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.8);
        setExpenseFormData(prev => ({ ...prev, receipt_image: compressedDataUrl }));
        setImageCompressing(false);
      };
      img.onerror = () => {
        setExpenseFormError('Rasmni qayta ishlashda xatolik yuz berdi');
        setImageCompressing(false);
      };
      img.src = event.target.result;
    };
    reader.onerror = () => {
      setExpenseFormError('Faylni o\'qishda xatolik');
      setImageCompressing(false);
    };
    reader.readAsDataURL(file);
  };

  const handleOpenAddExpense = () => {
    setEditingExpense(null);
    setExpenseFormData({
      title: '',
      amount: '',
      date: getLocalDateString(),
      month: expenseMonth || getLocalMonthString(),
      payment_method: 'naqd',
      receipt_image: '',
      notes: ''
    });
    setExpenseFormError('');
    setIsExpenseModalOpen(true);
  };

  const handleOpenEditExpense = (exp) => {
    setEditingExpense(exp);
    setExpenseFormData({
      title: exp.title || '',
      amount: String(exp.amount || ''),
      date: exp.date || getLocalDateString(),
      month: exp.month || getLocalMonthString(),
      payment_method: exp.payment_method === 'karta' ? 'karta' : 'naqd',
      receipt_image: exp.receipt_image || '',
      notes: exp.notes || ''
    });
    setExpenseFormError('');
    setIsExpenseModalOpen(true);
  };

  const handleSaveExpense = async (e) => {
    e.preventDefault();
    if (!expenseFormData.title?.trim()) {
      setExpenseFormError('Xarajat nomi yoki maqsadini kiriting!');
      return;
    }
    const cleanAmount = Number(String(expenseFormData.amount).replace(/\s+/g, '').replace(/,/g, '.'));
    if (!cleanAmount || cleanAmount <= 0 || isNaN(cleanAmount)) {
      setExpenseFormError('Iltimos, to\'g\'ri xarajat summasini kiriting!');
      return;
    }

    setExpenseSubmitting(true);
    setExpenseFormError('');
    try {
      const currentRoleName = session?.user?.user_metadata?.name || session?.user?.name || 'Direktor';
      const cleanMethod = expenseFormData.payment_method === 'karta' ? 'karta' : 'naqd';

      const payload = {
        title: expenseFormData.title.trim(),
        amount: cleanAmount,
        date: expenseFormData.date,
        month: expenseFormData.date ? expenseFormData.date.substring(0, 7) : expenseFormData.month,
        payment_method: cleanMethod,
        paid_by: editingExpense?.paid_by || currentRoleName,
        receipt_image: cleanMethod === 'karta' ? (expenseFormData.receipt_image || '') : '',
        notes: expenseFormData.notes
      };

      if (editingExpense) {
        await updateDirectorExpense(editingExpense.id, payload);
      } else {
        await createDirectorExpense(payload);
      }

      setIsExpenseModalOpen(false);
      loadExpenses();
      loadStats();
    } catch (err) {
      setExpenseFormError(err.message || 'Xarajatni saqlashda xatolik yuz berdi');
    } finally {
      setExpenseSubmitting(false);
    }
  };

  const handleDeleteExpense = async () => {
    if (!deleteExpenseTarget) return;
    setDeletingExpense(true);
    try {
      await deleteDirectorExpense(deleteExpenseTarget.id);
      setDeleteExpenseTarget(null);
      loadExpenses();
      loadStats();
    } catch (err) {
      alert(err.message || 'O\'chirishda xatolik yuz berdi');
    } finally {
      setDeletingExpense(false);
    }
  };

  const loadDebtors = async (branchId = selectedBranch) => {
    if (!supabase) return;
    setLoadingDebtors(true);
    try {
      const res = await fetchDirectorDebtors(branchId);
      setDebtorsData(res);
    } catch (e) {
      console.warn('Qarzdorlarni yuklashda xatolik:', e);
    } finally {
      setLoadingDebtors(false);
    }
  };

  const loadTeachers = async (branchId = selectedBranch) => {
    if (!supabase) return;
    setLoadingTeachers(true);
    try {
      const res = await fetchDirectorTeachers(branchId);
      setTeachers(res);
    } catch (e) {
      console.warn('Ustozlarni yuklashda xatolik:', e);
    } finally {
      setLoadingTeachers(false);
    }
  };

  const loadGroups = async (branchId = selectedBranch) => {
    if (!supabase) return;
    setLoadingGroups(true);
    try {
      const res = await fetchDirectorGroups(branchId);
      setGroups(res);
    } catch (e) {
      console.warn('Guruhlarni yuklashda xatolik:', e);
    } finally {
      setLoadingGroups(false);
    }
  };

  const loadLeads = async (branchId = selectedBranch) => {
    if (!supabase) return;
    setLoadingLeads(true);
    try {
      const res = await fetchDirectorLeads(branchId);
      setLeads(res);
    } catch (e) {
      console.warn('Lidlarni yuklashda xatolik:', e);
    } finally {
      setLoadingLeads(false);
    }
  };

  // Filiallarni boshqarish amallari
  const handleOpenBranchModal = (branch = null) => {
    if (branch) {
      setEditingBranch(branch);
      setBranchFormData({
        name: branch.name || '',
        address: branch.address || '',
        phone: branch.phone || ''
      });
    } else {
      setEditingBranch(null);
      setBranchFormData({ name: '', address: '', phone: '' });
    }
    setBranchFormError('');
    setIsBranchModalOpen(true);
  };

  const handleSaveBranch = async (e) => {
    e.preventDefault();
    if (!branchFormData.name?.trim()) {
      setBranchFormError('Filial nomini kiriting!');
      return;
    }

    setBranchSubmitting(true);
    setBranchFormError('');
    try {
      if (editingBranch) {
        await updateBranch(editingBranch.id, branchFormData);
        setAdminSuccess(`"${branchFormData.name}" filiali ma'lumotlari yangilandi`);
      } else {
        const created = await createBranch(branchFormData);
        setAdminSuccess(`"${branchFormData.name}" filiali muvaffaqiyatli qo'shildi`);
        // Barcha mavjud ma'lumotlar yo'qolib ko'rinmay qolmasligi uchun konsolidatsiyalangan rejimda qoldiramiz
        handleSelectBranch('all');
      }
      setIsBranchModalOpen(false);
      loadBranches();
      setTimeout(() => setAdminSuccess(''), 4000);
    } catch (err) {
      setBranchFormError(err.message || 'Filialni saqlashda xatolik');
    } finally {
      setBranchSubmitting(false);
    }
  };

  const handleDeleteBranch = async () => {
    if (!deleteBranchTarget) return;
    setDeletingBranch(true);
    try {
      await deleteBranch(deleteBranchTarget.id);
      setAdminSuccess(`"${deleteBranchTarget.name}" filiali o'chirildi`);
      if (String(selectedBranch) === String(deleteBranchTarget.id)) {
        handleSelectBranch('all');
      }
      setDeleteBranchTarget(null);
      loadBranches();
      setTimeout(() => setAdminSuccess(''), 4000);
    } catch (err) {
      setAdminError(err.message || 'Filialni o\'chirishda xatolik');
    } finally {
      setDeletingBranch(false);
    }
  };

  // Dastlabki va tabga qarab yuklash
  useEffect(() => {
    if (session) {
      loadBranches();
      loadStats(selectedBranch);
      loadAdmins(selectedBranch);
    }
  }, [session]);

  // Tanlangan filial o'zgarganda barcha ko'rsatkichlarni yangilash
  useEffect(() => {
    if (!session) return;
    loadStats(selectedBranch);
    if (currentTab === 'finances') loadFinances(selectedBranch);
    if (currentTab === 'expenses') loadExpenses(selectedBranch);
    if (currentTab === 'debtors') loadDebtors(selectedBranch);
    if (currentTab === 'teachers') loadTeachers(selectedBranch);
    if (currentTab === 'groups') loadGroups(selectedBranch);
    if (currentTab === 'leads') loadLeads(selectedBranch);
    if (currentTab === 'admins') loadAdmins(selectedBranch);
    if (currentTab === 'branches') loadBranches();
  }, [selectedBranch]);

  useEffect(() => {
    if (!session) return;
    if (currentTab === 'finances') loadFinances(selectedBranch);
    if (currentTab === 'expenses') loadExpenses(selectedBranch);
    if (currentTab === 'debtors') loadDebtors(selectedBranch);
    if (currentTab === 'teachers') loadTeachers(selectedBranch);
    if (currentTab === 'groups') loadGroups(selectedBranch);
    if (currentTab === 'leads') loadLeads(selectedBranch);
    if (currentTab === 'dashboard') loadStats(selectedBranch);
    if (currentTab === 'admins') loadAdmins(selectedBranch);
    if (currentTab === 'branches') loadBranches();
  }, [currentTab, session]);

  useEffect(() => {
    if (session && currentTab === 'expenses') {
      loadExpenses(selectedBranch);
    }
  }, [expenseMonth]);

  // Kirish va Chiqish amallari
  const handleLogin = async (e) => {
    e.preventDefault();
    if (!supabase) {
      setLoginError('Tizim sozlanmagan. Iltimos, administratorga murojaat qiling.');
      return;
    }

    setLoginLoading(true);
    setLoginError('');
    try {
      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password: password.trim(),
          options: {
            data: { name: directorName.trim() || 'Direktor', role: 'director' }
          }
        });

        if (error) throw error;

        if (data.user) {
          try {
            await supabase.from('profiles').upsert({
              id: data.user.id,
              email: data.user.email,
              name: directorName.trim() || 'Direktor',
              role: 'director',
              login: email.includes('@') ? email.split('@')[0] : email.trim(),
              password: password.trim()
            });

            await supabase.from('directors').upsert({
              email: data.user.email,
              name: directorName.trim() || 'Direktor',
              login: email.includes('@') ? email.split('@')[0] : email.trim(),
              password: password.trim(),
              role: 'director',
              status: 'active'
            }, { onConflict: 'email' });
          } catch (e) {
            console.warn('Profile/Director upsert warning:', e);
          }
        }

        if (data.session) {
          setSession(data.session);
          localStorage.setItem(SESSION_KEY, JSON.stringify(data.session));
          touchSession(STORAGE_KEY);
          saveCredentialToBrowser(email, password, directorName || 'Direktor');
          navigate('/dashboard');
        } else {
          setAdminSuccess("Direktor hisobi muvaffaqiyatli yaratildi! Endi kirish mumkin.");
          setIsSignUp(false);
        }
      } else {
        const query = email.trim();
        const emailToTry = query.includes('@') ? query : `${query}@markaz.uz`;

        const { data, error } = await supabase.auth.signInWithPassword({
          email: emailToTry,
          password: password.trim()
        });

        if (!error && data?.session) {
          setSession(data.session);
          localStorage.setItem(SESSION_KEY, JSON.stringify(data.session));
          touchSession(STORAGE_KEY);
          saveCredentialToBrowser(email, password, 'Direktor');
          navigate('/dashboard');
        } else {
          try {
            // 1. Xavfsiz server RPC orqali tekshirish
            try {
              const { data: dirRpc, error: rpcErr } = await supabase.rpc('director_login', {
                p_query: query,
                p_password: password.trim()
              });
              if (!rpcErr && dirRpc) {
                const customSession = {
                  isCustom: true,
                  user: {
                    id: String(dirRpc.id),
                    email: dirRpc.email,
                    user_metadata: { name: dirRpc.name }
                  }
                };
                setSession(customSession);
                localStorage.setItem(SESSION_KEY, JSON.stringify(customSession));
                touchSession(STORAGE_KEY);
                saveCredentialToBrowser(dirRpc.email || dirRpc.login, password, dirRpc.name || 'Direktor');
                navigate('/dashboard');
                return;
              }
            } catch (rpcE) {}

            // 2. Xavfsiz sanitizatsiya qilingan Fallback
            const cleanQ = query.replace(/[,.()]/g, '');
            const { data: dirRecord } = await supabase
              .from('directors')
              .select('*')
              .or(`email.eq.${cleanQ},login.eq.${cleanQ}`)
              .eq('password', password.trim())
              .maybeSingle();

            if (dirRecord) {
              const customSession = {
                isCustom: true,
                user: {
                  id: String(dirRecord.id),
                  email: dirRecord.email,
                  user_metadata: { name: dirRecord.name }
                }
              };
              setSession(customSession);
              localStorage.setItem(SESSION_KEY, JSON.stringify(customSession));
              touchSession(STORAGE_KEY);
              saveCredentialToBrowser(dirRecord.email || dirRecord.login, password, dirRecord.name || 'Direktor');
              navigate('/dashboard');
            } else {
              throw error || new Error('Login yoki parol noto\'g\'ri');
            }
          } catch (dirErr) {
            throw error || dirErr;
          }
        }
      }
    } catch (err) {
      setLoginError(err.message || 'Kirishda xatolik yuz berdi');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      if (supabase) await supabase.auth.signOut();
    } catch (e) {}
    localStorage.removeItem(SESSION_KEY);
    clearSession(STORAGE_KEY);
    setSession(null);
    navigate('/login');
  };

  // Yangi admin qo'shish
  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    if (!newAdmin.name.trim() || !newAdmin.email.trim() || !newAdmin.password.trim()) {
      setAddAdminError('Barcha maydonlarni to\'ldiring');
      return;
    }

    if (newAdmin.password.length < 6) {
      setAddAdminError('Parol kamida 6 ta belgidan iborat bo\'lishi kerak');
      return;
    }

    setSubmittingAdmin(true);
    setAddAdminError('');
    try {
      await createAdminAccount({
        name: newAdmin.name,
        email: newAdmin.email,
        password: newAdmin.password,
        branch_id: newAdmin.branch_id ? Number(newAdmin.branch_id) : (selectedBranch !== 'all' ? Number(selectedBranch) : (branches[0]?.id || 1))
      });
      setAdminSuccess(`Yangi admin (${newAdmin.email}) muvaffaqiyatli yaratildi!`);
      setIsAddAdminOpen(false);
      setNewAdmin({ name: '', email: '', password: '', branch_id: '' });
      loadAdmins(selectedBranch);
      setTimeout(() => setAdminSuccess(''), 5000);
    } catch (err) {
      setAddAdminError(err.message || 'Admin yaratishda xatolik');
    } finally {
      setSubmittingAdmin(false);
    }
  };

  // Adminni o'chirish
  const handleDeleteAdmin = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await removeAdmin(deleteTarget.id);
      setAdminSuccess('Admin muvaffaqiyatli o\'chirildi');
      setDeleteTarget(null);
      loadAdmins();
      setTimeout(() => setAdminSuccess(''), 4000);
    } catch (err) {
      setAdminError(err.message || 'O\'chirishda xatolik');
    } finally {
      setDeleting(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center text-stone-500 text-xs">
        <div className="flex items-center gap-2.5">
          <div className="w-4 h-4 border-2 border-stone-400 border-t-transparent rounded-full animate-spin"></div>
          <span>Yuklanmoqda...</span>
        </div>
      </div>
    );
  }

  // 1. LOGIN SAHIFASI
  if (!session) {
    if (location.pathname !== '/login') {
      return <Navigate to="/login" replace />;
    }
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-4 font-sans text-stone-900">
        <div className="w-full max-w-sm">
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#1B4332] text-white mb-3 shadow-xs">
              <Building2 className="w-5 h-5" strokeWidth={1.5} />
            </div>
            <h1 className="text-lg font-semibold text-stone-900 tracking-tight">director</h1>
            <p className="text-xs text-stone-500 mt-0.5">direktor.sayt.uz</p>
          </div>

          <div className="bg-white rounded-lg border border-stone-200/90 p-6 shadow-xs">
            {loginError && (
              <div className="mb-4 p-3 bg-rose-50 border border-rose-200/60 text-rose-800 rounded-md text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" strokeWidth={1.5} />
                <span>{loginError}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-3.5">
              {isSignUp && (
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">Direktor Ism-Familiyasi</label>
                  <div className="relative">
                    <User className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-2.5" strokeWidth={1.5} />
                    <input
                      type="text"
                      required
                      placeholder="Alisher Qodirov"
                      value={directorName}
                      onChange={(e) => setDirectorName(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 bg-white border border-stone-200 rounded-md text-xs focus:outline-none focus:border-[#1B4332] focus:ring-1 focus:ring-[#1B4332]/20 text-stone-900"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">Email yoki Login</label>
                <div className="relative">
                  <Mail className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-2.5" strokeWidth={1.5} />
                  <input
                    type="text"
                    required
                    placeholder="director@markaz.uz yoki director"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-white border border-stone-200 rounded-md text-xs focus:outline-none focus:border-[#1B4332] focus:ring-1 focus:ring-[#1B4332]/20 text-stone-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">Parol</label>
                <div className="relative">
                  <Lock className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-2.5" strokeWidth={1.5} />
                  <input
                    type="password"
                    required
                    minLength={6}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-white border border-stone-200 rounded-md text-xs focus:outline-none focus:border-[#1B4332] focus:ring-1 focus:ring-[#1B4332]/20 text-stone-900"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loginLoading}
                className="w-full mt-2 py-2 bg-[#1B4332] hover:bg-[#143326] text-white font-medium rounded-md text-xs flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer disabled:opacity-60"
              >
                <span>{loginLoading ? 'Jarayonda...' : (isSignUp ? 'Direktor hisobini yaratish' : 'Kabinetga kirish')}</span>
                {!loginLoading && <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />}
              </button>
            </form>

            <div className="mt-4 pt-3 border-t border-stone-100 text-center text-[11px] text-stone-400">
              <span>Kelajak Ta'lim • Boshqaruv Tizimi</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Tizimga kirgan bo'lsa va /login yoki / da bo'lsa -> /dashboard ga yo'naltirish
  if (location.pathname === '/login' || location.pathname === '/') {
    return <Navigate to="/dashboard" replace />;
  }

  // Noto'g'ri root kiritilganda -> /dashboard ga yo'naltirish
  if (rawTab && !validTabs.includes(rawTab)) {
    return <Navigate to="/dashboard" replace />;
  }

  const openPaymentReceipt = (payment) => {
    const formattedAmount = new Intl.NumberFormat('uz-UZ').format(payment.amount || 0) + " so'm";
    setViewingDirectorReceipt({
      id: `tolov-${payment.id}`,
      title: `${payment.student_name} (${formattedAmount})`,
      receipt_image: payment.receipt_image,
      metaText: `O'quvchi: ${payment.student_name} • ${payment.date} (${payment.month})`
    });
  };

  const renderReceiptStatusCell = (item, onView) => {
    if (item.payment_method !== 'karta') {
      return <span className="text-[11px] text-stone-400 italic">Naqd kassa</span>;
    }
    if (item.receipt_image) {
      return (
        <button
          type="button"
          onClick={onView}
          className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-200 text-[11px] font-medium transition-colors cursor-pointer"
          title="Chek rasmini to'liq ko'rish"
        >
          <ImageIcon className="w-3.5 h-3.5 text-purple-600" />
          <span>Chekni ko'rish</span>
        </button>
      );
    }
    return (
      <span className="text-[11px] text-amber-600 bg-amber-50 px-2 py-0.5 rounded border border-amber-200/80">
        Chek yo'q
      </span>
    );
  };

  // 2. SAHIFA SARLAVHALARI
  const getPageTitle = () => {
    if (location.pathname.startsWith('/groups/')) {
      return "Guruh tafsilotlari & Reyting";
    }
    switch (currentTab) {
      case 'dashboard': return "Direktor Dashboard & Boshqaruv";
      case 'branches': return "Filiallar Tizimi Boshqaruvi";
      case 'admins': return "Administratorlar tarkibi va boshqaruvi";
      case 'teachers': return "O'qituvchilar tarkibi va yuklamalari";
      case 'groups': return "Guruhlar va o'quv kurslari monitoringi";
      case 'finances': return "Moliya & To'lovlar tahlili";
      case 'expenses': return "O'quv Markaz Xarajatlari & Moliya Nazorati";
      case 'debtors': return "Qarzdorlik nazorati (Debitorlar)";
      case 'leads': return "Qabul arizalari va Lidlar (CRM)";
      default: return "Boshqaruv paneli";
    }
  };

  // 3. TABLAR BO'YICHA KONTENT RENDER QILISH
  const renderContent = (tabOverride) => {
    const activeTab = tabOverride || currentTab;
    // 3.1 DASHBOARD TABI
    if (activeTab === 'dashboard') {
      return (
        <div className="space-y-5">
          {/* Sarlavha va Yangilash */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-stone-900">Markaz ko'rsatkichlari tahlili</h3>
              <p className="text-xs text-stone-500 mt-0.5">
                Kassadagi tushum, qarzdorliklar, o'quvchilar va qabul lidlari bo'yicha to'liq hisobot
              </p>
            </div>
            <button
              onClick={loadStats}
              disabled={statsLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-stone-50 text-stone-700 text-xs font-medium rounded-md border border-stone-200 transition-colors cursor-pointer self-start sm:self-auto disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-stone-400 ${statsLoading ? 'animate-spin' : ''}`} strokeWidth={1.5} />
              <span>Yangilash</span>
            </button>
          </div>

          {/* 4 ta Statistika Kartasi */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div 
              onClick={() => setCurrentTab('finances')}
              className="bg-white p-4 rounded-lg border border-stone-200/90 hover:border-stone-400 transition-all cursor-pointer shadow-2xs group"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-stone-500 uppercase tracking-wider">Joriy Oy Tushumi</span>
                <DollarSign className="w-4 h-4 text-stone-400 group-hover:text-emerald-700 transition-colors" strokeWidth={1.5} />
              </div>
              <p className="text-2xl font-semibold text-stone-900 font-mono tabular-nums">
                {statsLoading ? '...' : `${new Intl.NumberFormat('uz-UZ').format(dashboardData.monthlyRevenue)} so'm`}
              </p>
              <div className="flex items-center justify-between mt-2 pt-2 border-t border-stone-100 text-[11px] text-stone-500">
                <span>{dashboardData.currentMonth || 'Joriy oy'} to'lovlari</span>
                <span className="font-medium text-emerald-700 flex items-center gap-0.5">Batafsil &rarr;</span>
              </div>
            </div>

            <div 
              onClick={() => setCurrentTab('debtors')}
              className="bg-white p-4 rounded-lg border border-stone-200/90 hover:border-stone-400 transition-all cursor-pointer shadow-2xs group"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-stone-500 uppercase tracking-wider">Shu Oy Qarzdorlari</span>
                <AlertCircle className="w-4 h-4 text-rose-500 group-hover:scale-110 transition-transform" strokeWidth={1.5} />
              </div>
              <p className="text-2xl font-semibold text-rose-600 font-mono tabular-nums">
                {statsLoading ? '...' : `${dashboardData.monthlyDebtorsCount} nafar`}
              </p>
              <div className="flex items-center justify-between mt-2 pt-2 border-t border-stone-100 text-[11px] text-stone-500">
                <span>To'lov muddati o'tgan</span>
                <span className="font-medium text-rose-600 flex items-center gap-0.5">Nazorat &rarr;</span>
              </div>
            </div>

            <div 
              onClick={() => setCurrentTab('groups')}
              className="bg-white p-4 rounded-lg border border-stone-200/90 hover:border-stone-400 transition-all cursor-pointer shadow-2xs group"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-stone-500 uppercase tracking-wider">O'quvchilar & Guruhlar</span>
                <Users className="w-4 h-4 text-stone-400 group-hover:text-stone-700 transition-colors" strokeWidth={1.5} />
              </div>
              <p className="text-2xl font-semibold text-stone-900 font-mono tabular-nums">
                {statsLoading ? '...' : `${dashboardData.totalStudents} nafar`}
              </p>
              <div className="flex items-center justify-between mt-2 pt-2 border-t border-stone-100 text-[11px] text-stone-500">
                <span>{dashboardData.totalGroups} ta guruhda</span>
                <span className="font-medium text-stone-700">Guruhlar &rarr;</span>
              </div>
            </div>

            <div 
              onClick={() => setCurrentTab('leads')}
              className="bg-white p-4 rounded-lg border border-stone-200/90 hover:border-stone-400 transition-all cursor-pointer shadow-2xs group"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-stone-500 uppercase tracking-wider">Lidlar & Konversiya</span>
                <UserCheck className="w-4 h-4 text-stone-400 group-hover:text-stone-700 transition-colors" strokeWidth={1.5} />
              </div>
              <div className="flex items-baseline gap-2">
                <p className="text-2xl font-semibold text-stone-900 font-mono tabular-nums">
                  {statsLoading ? '...' : `${dashboardData.totalLeads} ta`}
                </p>
                <span className="text-xs font-medium text-stone-600 tabular-nums">
                  ({dashboardData.convertedLeads} yozildi)
                </span>
              </div>
              <div className="flex items-center justify-between mt-2 pt-2 border-t border-stone-100 text-[11px] text-stone-500">
                <span>Qabul natijasi</span>
                <span className="font-medium text-stone-700 tabular-nums">
                  {dashboardData.totalLeads > 0 
                    ? `${Math.round((dashboardData.convertedLeads / dashboardData.totalLeads) * 100)}% muvaffaqiyat` 
                    : '0%'}
                </span>
              </div>
            </div>
          </div>

          {/* Moliya Balansi va Sof Foyda (P&L Nazorati) */}
          <div className="bg-white p-4 rounded-lg border border-stone-200/90 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100">
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Direktor Moliyaviy Tahlili ({dashboardData.currentMonth || 'Joriy oy'})
                </h4>
                <p className="text-xs text-stone-600 mt-0.5">
                  Tushumlar, barcha xarajatlar va o'quv markaz sof rentabelligi
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentTab('finances')}
                  className="px-2.5 py-1 text-xs text-stone-700 hover:text-stone-900 hover:bg-stone-50 rounded border border-stone-200 cursor-pointer font-medium"
                >
                  To'lovlar &rarr;
                </button>
                <button
                  onClick={() => setCurrentTab('expenses')}
                  className="px-2.5 py-1 text-xs text-white bg-[#1B4332] hover:bg-[#143326] rounded cursor-pointer font-medium"
                >
                  Xarajatlar &rarr;
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5 mt-3.5">
              <div 
                onClick={() => setCurrentTab('finances')}
                className="p-3 bg-emerald-50/70 rounded-md border border-emerald-100 cursor-pointer hover:border-emerald-300 transition-colors"
              >
                <span className="text-[11px] font-medium text-emerald-800">Oylik Tushum (Kassa)</span>
                <p className="text-lg font-bold text-emerald-700 font-mono tabular-nums mt-0.5">
                  +{new Intl.NumberFormat('uz-UZ').format(dashboardData.monthlyRevenue || 0)} so'm
                </p>
                <p className="text-[10px] text-emerald-600 mt-0.5">Talabalar to'lovlari</p>
              </div>

              <div 
                onClick={() => setCurrentTab('expenses')}
                className="p-3 bg-rose-50/70 rounded-md border border-rose-100 cursor-pointer hover:border-rose-300 transition-colors"
              >
                <span className="text-[11px] font-medium text-rose-800">Oylik Xarajatlar</span>
                <p className="text-lg font-bold text-rose-700 font-mono tabular-nums mt-0.5">
                  -{new Intl.NumberFormat('uz-UZ').format(dashboardData.monthlyExpenses || 0)} so'm
                </p>
                <p className="text-[10px] text-rose-600 mt-0.5">Ijara, maosh, kommunal</p>
              </div>

              <div className="p-3 bg-stone-50 rounded-md border border-stone-200">
                <span className="text-[11px] font-medium text-stone-700">Sof Foyda (Net Profit)</span>
                <p className={`text-lg font-bold font-mono tabular-nums mt-0.5 ${
                  (dashboardData.netProfit || 0) >= 0 ? 'text-stone-900' : 'text-rose-600'
                }`}>
                  {new Intl.NumberFormat('uz-UZ').format(dashboardData.netProfit || 0)} so'm
                </p>
                <p className="text-[10px] text-stone-500 mt-0.5">Kassadan qolgan sof mablag'</p>
              </div>

              <div className="p-3 bg-stone-50 rounded-md border border-stone-200">
                <span className="text-[11px] font-medium text-stone-700">Rentabellik (Margin)</span>
                <p className={`text-lg font-bold font-mono tabular-nums mt-0.5 ${
                  (dashboardData.profitMargin || 0) >= 0 ? 'text-emerald-700' : 'text-rose-600'
                }`}>
                  {dashboardData.profitMargin || 0}%
                </p>
                <p className="text-[10px] text-stone-500 mt-0.5">Tushumga nisbatan foyda</p>
              </div>
            </div>
          </div>

          {/* Tezkor boshqaruv panellari */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white p-4 rounded-lg border border-stone-200/90 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-800" strokeWidth={1.5} />
                  <h4 className="text-xs font-semibold text-stone-900 uppercase tracking-wider">Adminlar Tarkibi</h4>
                </div>
                <p className="text-xs text-stone-600 leading-relaxed">
                  Tizimda hozirda <strong className="text-stone-900 font-semibold">{admins.length} nafar</strong> mas'ul admin ishlamoqda.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between">
                <button
                  onClick={() => setCurrentTab('admins')}
                  className="text-xs font-medium text-emerald-800 hover:text-emerald-900 cursor-pointer"
                >
                  Ro'yxatni ko'rish &rarr;
                </button>
                <button
                  onClick={() => {
                    setIsAddAdminOpen(true);
                    setAddAdminError('');
                  }}
                  className="px-2.5 py-1 bg-[#1B4332] text-white rounded text-xs font-medium hover:bg-[#143326] cursor-pointer"
                >
                  + Yangi admin
                </button>
              </div>
            </div>

            <div className="bg-white p-4 rounded-lg border border-stone-200/90 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <GraduationCap className="w-4 h-4 text-stone-700" strokeWidth={1.5} />
                  <h4 className="text-xs font-semibold text-stone-900 uppercase tracking-wider">Ustozlar Nazorati</h4>
                </div>
                <p className="text-xs text-stone-600 leading-relaxed">
                  O'qituvchilar dars jadvallari, ularning guruhlari va dars yuklamalarini monitoring qiling.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between">
                <button
                  onClick={() => setCurrentTab('teachers')}
                  className="text-xs font-medium text-stone-700 hover:text-stone-900 cursor-pointer"
                >
                  O'qituvchilar jadvali &rarr;
                </button>
              </div>
            </div>

            <div className="bg-white p-4 rounded-lg border border-stone-200/90 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <AlertCircle className="w-4 h-4 text-rose-600" strokeWidth={1.5} />
                  <h4 className="text-xs font-semibold text-stone-900 uppercase tracking-wider">Qarzdorlik Nazorati</h4>
                </div>
                <p className="text-xs text-stone-600 leading-relaxed">
                  Shu oy to'lovini amalga oshirmagan <strong className="text-rose-700 font-semibold">{dashboardData.monthlyDebtorsCount} ta o'quvchi</strong> bor.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between">
                <button
                  onClick={() => setCurrentTab('debtors')}
                  className="text-xs font-medium text-rose-700 hover:text-rose-900 cursor-pointer font-semibold"
                >
                  Qarzdorlar ro'yxati &rarr;
                </button>
              </div>
            </div>
          </div>

          {/* Oxirgi To'lovlar Jadvali */}
          <div className="bg-white border border-stone-200/90 rounded-lg p-5 space-y-3">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div>
                <h4 className="text-sm font-semibold text-stone-900">Oxirgi To'lovlar (So'nggi 10 ta)</h4>
                <p className="text-xs text-stone-500 mt-0.5">
                  O'quvchilar tomonidan amalga oshirilgan eng so'nggi kassa operatsiyalari
                </p>
              </div>
              <button
                onClick={() => setCurrentTab('finances')}
                className="text-xs font-medium text-stone-600 hover:text-stone-900 cursor-pointer"
              >
                Barcha to'lovlarni ko'rish &rarr;
              </button>
            </div>

            {statsLoading ? (
              <div className="py-12 text-center text-stone-400 text-xs">To'lovlar yuklanmoqda...</div>
            ) : dashboardData.recentPayments.length === 0 ? (
              <div className="py-12 text-center text-stone-400 text-xs bg-stone-50/50 rounded-md border border-dashed border-stone-200 p-6">
                <CreditCard className="w-6 h-6 text-stone-300 mx-auto mb-2" strokeWidth={1.5} />
                <p className="font-medium text-stone-700">Hozircha to'lovlar mavjud emas</p>
                <p className="text-[11px] text-stone-400 mt-0.5">To'lovlar qabul qilinganda shu yerda ko'rinadi.</p>
              </div>
            ) : (
              <div className="border border-stone-200/80 rounded-md overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[650px]">
                  <thead className="bg-stone-50/60 text-stone-500 font-medium uppercase tracking-wider border-b border-stone-200/80 whitespace-nowrap">
                    <tr>
                      <th className="px-4 py-2.5">O'quvchi</th>
                      <th className="px-4 py-2.5">Telefon</th>
                      <th className="px-4 py-2.5">Summa</th>
                      <th className="px-4 py-2.5">To'lov turi</th>
                      <th className="px-4 py-2.5">Chek (Rasm)</th>
                      <th className="px-4 py-2.5">Oy / Sana</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 text-stone-700">
                    {dashboardData.recentPayments.map((p) => (
                      <tr key={p.id} className="hover:bg-stone-50/60 transition-colors">
                        <td className="px-4 py-3 font-medium text-stone-900 flex items-center gap-2 whitespace-nowrap">
                          <div className="w-6 h-6 rounded-full bg-stone-100 text-stone-600 text-[10px] flex items-center justify-center font-medium border border-stone-200/60">
                            {p.student_name?.charAt(0).toUpperCase()}
                          </div>
                          <span>{p.student_name}</span>
                        </td>
                        <td className="px-4 py-3 font-mono text-stone-500 tabular-nums whitespace-nowrap">{p.student_phone || '—'}</td>
                        <td className="px-4 py-3 font-medium font-mono text-emerald-800 tabular-nums whitespace-nowrap">
                          {new Intl.NumberFormat('uz-UZ').format(p.amount)} so'm
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-stone-100 text-stone-700 uppercase">
                            {p.payment_method}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          {renderReceiptStatusCell(p, () => openPaymentReceipt(p))}
                        </td>
                        <td className="px-4 py-3 text-stone-500 font-mono text-[11px] tabular-nums whitespace-nowrap">
                          {p.date} ({p.month})
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      );
    }

    // 3.1.5 FILIALLAR TIZIMI BO'LIMI
    if (activeTab === 'branches') {
      return (
        <div className="space-y-4">
          <div className="bg-white border border-stone-200/90 rounded-lg p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-stone-100">
              <div>
                <h3 className="text-sm font-semibold text-stone-900">O'quv Markazi Filiallari Boshqaruvi</h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Har bir filial o'zining alohida admini, o'quvchilari, to'lovlari va xarajatlariga ega bo'ladi
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={loadBranches}
                  className="p-1.5 text-stone-600 hover:bg-stone-100 rounded-md transition-colors cursor-pointer border border-stone-200"
                  title="Yangilash"
                >
                  <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
                <button
                  onClick={() => handleOpenBranchModal()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1B4332] hover:bg-[#143326] text-white font-medium text-xs rounded-md shadow-xs transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>Yangi filial qo'shish</span>
                </button>
              </div>
            </div>

            {/* KPI kartochkalari */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 my-4">
              <div className="bg-stone-50 p-3.5 rounded-lg border border-stone-200/60">
                <p className="text-xs text-stone-500 font-medium">Jami Filiallar</p>
                <p className="text-xl font-bold text-stone-900 mt-1">{branches.length} ta</p>
              </div>
              <div className="bg-emerald-50/50 p-3.5 rounded-lg border border-emerald-200/60">
                <p className="text-xs text-emerald-800 font-medium">Faol Filiallar</p>
                <p className="text-xl font-bold text-emerald-950 mt-1">
                  {branches.filter(b => b.status === 'active').length} ta
                </p>
              </div>
              <div className="bg-white p-3.5 rounded-lg border border-stone-200">
                <p className="text-xs text-stone-500 font-medium">Hozirda tanlangan ko'rinish</p>
                <p className="text-sm font-semibold text-stone-900 mt-1 truncate">
                  {selectedBranch === 'all' 
                    ? '🏢 Barcha filiallar (Umumiy)' 
                    : `📍 ${branches.find(b => String(b.id) === String(selectedBranch))?.name || 'Alohida filial'}`
                  }
                </p>
              </div>
            </div>

            {/* Filiallar jadvali */}
            {loadingBranches ? (
              <div className="py-12 text-center text-stone-400 text-xs">Filiallar yuklanmoqda...</div>
            ) : branches.length === 0 ? (
              <div className="py-12 text-center text-stone-400 text-xs bg-stone-50/50 rounded-md border border-dashed border-stone-200 p-6">
                Hozircha filiallar qo'shilmagan. "Yangi filial qo'shish" tugmasini bosing.
              </div>
            ) : (
              <div className="border border-stone-200/80 rounded-md overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[700px]">
                  <thead className="bg-stone-50/60 text-stone-500 font-medium uppercase tracking-wider border-b border-stone-200/80 whitespace-nowrap">
                    <tr>
                      <th className="px-4 py-3">№</th>
                      <th className="px-4 py-3">Filial Nomi</th>
                      <th className="px-4 py-3">Manzili</th>
                      <th className="px-4 py-3">Telefon</th>
                      <th className="px-4 py-3">Holati</th>
                      <th className="px-4 py-3 text-center">Boshqaruv</th>
                      <th className="px-4 py-3 text-right">Amallar</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 text-stone-700">
                    {branches.map((b, idx) => {
                      const isCurrent = String(selectedBranch) === String(b.id);
                      return (
                        <tr key={b.id} className={`hover:bg-stone-50/60 transition-colors ${isCurrent ? 'bg-emerald-50/30' : ''}`}>
                          <td className="px-4 py-3.5 text-stone-400 font-mono">{idx + 1}</td>
                          <td className="px-4 py-3.5 font-semibold text-stone-900 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <MapPin className="w-4 h-4 text-[#1B4332] shrink-0" strokeWidth={1.7} />
                              <span>{b.name}</span>
                              {isCurrent && (
                                <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-emerald-100 text-emerald-800">
                                  Faol ko'rinish
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-stone-600">{b.address || '—'}</td>
                          <td className="px-4 py-3.5 font-mono text-stone-600">{b.phone || '—'}</td>
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                              b.status === 'active' 
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/60' 
                                : 'bg-stone-100 text-stone-600'
                            }`}>
                              {b.status === 'active' ? 'Faol' : 'Nofaol'}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-center whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => {
                                handleSelectBranch(String(b.id));
                                setCurrentTab('dashboard');
                              }}
                              className="px-2.5 py-1 text-xs font-medium rounded border border-emerald-300 bg-emerald-50 text-[#1B4332] hover:bg-emerald-100 cursor-pointer transition-colors"
                            >
                              Shu filialga o'tish ➡️
                            </button>
                          </td>
                          <td className="px-4 py-3.5 text-right whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                onClick={() => handleOpenBranchModal(b)}
                                className="p-1 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded transition-colors cursor-pointer"
                                title="Tahrirlash"
                              >
                                <Edit3 className="w-3.5 h-3.5" strokeWidth={1.5} />
                              </button>
                              <button
                                onClick={() => setDeleteBranchTarget(b)}
                                className="p-1 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors cursor-pointer"
                                title="O'chirish"
                              >
                                <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      );
    }

    // 3.2 ADMINLAR BO'LIMI
    if (activeTab === 'admins') {
      return (
        <div className="bg-white border border-stone-200/90 rounded-lg p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100">
            <div>
              <h3 className="text-sm font-semibold text-stone-900">Administratorlar Ro'yxati</h3>
              <p className="text-xs text-stone-500 mt-0.5">
                CRM tizimiga kirish huquqiga ega barcha faol adminlar
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={loadAdmins}
                className="p-1.5 text-stone-600 hover:bg-stone-100 rounded-md transition-colors cursor-pointer border border-stone-200"
                title="Yangilash"
              >
                <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
              <button
                onClick={() => {
                  setIsAddAdminOpen(true);
                  setAddAdminError('');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1B4332] hover:bg-[#143326] text-white font-medium text-xs rounded-md shadow-xs transition-colors cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Yangi admin qo'shish</span>
              </button>
            </div>
          </div>

          {loadingAdmins ? (
            <div className="py-12 text-center text-stone-400 text-xs">Adminlar yuklanmoqda...</div>
          ) : admins.length === 0 ? (
            <div className="py-12 text-center text-stone-400 text-xs bg-stone-50/50 rounded-md border border-dashed border-stone-200 p-6">
              Hozircha tizimda birorta ham admin mavjud emas. "Yangi admin qo'shish" tugmasini bosing.
            </div>
          ) : (
            <div className="border border-stone-200/80 rounded-md overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[650px]">
                <thead className="bg-stone-50/60 text-stone-500 font-medium uppercase tracking-wider border-b border-stone-200/80 whitespace-nowrap">
                  <tr>
                    <th className="px-4 py-2.5">№</th>
                    <th className="px-4 py-2.5">Admin Ismi</th>
                    <th className="px-4 py-2.5">Biriktirilgan Filial</th>
                    <th className="px-4 py-2.5">Email (Login)</th>
                    <th className="px-4 py-2.5">Roli</th>
                    <th className="px-4 py-2.5">Tayinlangan sana</th>
                    <th className="px-4 py-2.5 text-right">O'chirish</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-stone-700">
                  {admins.map((adm, index) => (
                    <tr key={adm.id} className="hover:bg-stone-50/60 transition-colors">
                      <td className="px-4 py-3.5 text-stone-400 font-mono tabular-nums whitespace-nowrap">{index + 1}</td>
                      <td className="px-4 py-3.5 font-medium text-stone-900 flex items-center gap-2.5 whitespace-nowrap">
                        <div className="w-8 h-8 rounded-full bg-stone-100 text-stone-600 border border-stone-200/60 flex items-center justify-center font-medium text-xs shrink-0">
                          {adm.name?.charAt(0).toUpperCase() || 'A'}
                        </div>
                        <span>{adm.name || 'Admin'}</span>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-50 text-emerald-800 border border-emerald-200/60">
                          <MapPin className="w-3 h-3 text-emerald-600 shrink-0" />
                          <span>{adm.branches?.name || (branches.find(b => b.id === adm.branch_id)?.name) || 'Bosh filial'}</span>
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-stone-600 whitespace-nowrap">{adm.email}</td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-stone-100 text-stone-700 border border-stone-200/60 uppercase">
                          {adm.role}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-stone-500 font-mono tabular-nums whitespace-nowrap">
                        {adm.created_at ? new Date(adm.created_at).toLocaleDateString('uz-UZ') : '—'}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <button
                          onClick={() => setDeleteTarget(adm)}
                          title="Adminni o'chirish"
                          className="p-1 text-stone-400 hover:text-rose-600 hover:bg-stone-100 rounded transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      );
    }

    // 3.3 MOLIYA & TO'LOVLAR BO'LIMI
    if (activeTab === 'finances') {
      const filteredFinances = finances.filter(f => {
        const matchesSearch = f.student_name.toLowerCase().includes(financeSearch.toLowerCase()) ||
                              f.student_phone.includes(financeSearch);
        const matchesMethod = financeMethodFilter === 'all' || f.payment_method === financeMethodFilter;
        return matchesSearch && matchesMethod;
      });

      const totalCalculated = filteredFinances.reduce((acc, f) => acc + f.amount, 0);

      return (
        <div className="space-y-4">
          <div className="bg-white border border-stone-200/90 rounded-lg p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-100">
              <div>
                <h3 className="text-sm font-semibold text-stone-900">Barcha To'lovlar Jurnali</h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Markazga tushgan barcha to'lovlar, kassa tarixi va to'lov usullari nazorati
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={loadFinances}
                  className="p-1.5 text-stone-600 hover:bg-stone-100 rounded-md border border-stone-200 cursor-pointer"
                  title="Yangilash"
                >
                  <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
              </div>
            </div>

            {/* Filterlar & Qidiruv */}
            <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="relative w-full sm:w-72">
                <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-2.5" strokeWidth={1.5} />
                <input
                  type="text"
                  placeholder="O'quvchi ismi yoki telefon raqami..."
                  value={financeSearch}
                  onChange={(e) => setFinanceSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 bg-stone-50 border border-stone-200 rounded-md text-xs focus:outline-none focus:border-[#1B4332] text-stone-900"
                />
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <span className="text-xs text-stone-500 flex items-center gap-1">
                  <Filter className="w-3 h-3" /> Usul:
                </span>
                <select
                  value={financeMethodFilter}
                  onChange={(e) => setFinanceMethodFilter(e.target.value)}
                  className="px-2.5 py-1.5 bg-white border border-stone-200 rounded-md text-xs text-stone-800 focus:outline-none"
                >
                  <option value="all">Barchasi</option>
                  <option value="naqd">Naqd pul</option>
                  <option value="karta">Plastik karta</option>
                  <option value="otkazma">Bank o'tkazmasi</option>
                </select>

                <div className="ml-auto pl-3 border-l border-stone-200 text-xs font-mono font-semibold text-emerald-800 tabular-nums">
                  Jami: {new Intl.NumberFormat('uz-UZ').format(totalCalculated)} so'm
                </div>
              </div>
            </div>

            {/* Jadval */}
            <div className="mt-4">
              {loadingFinances ? (
                <div className="py-12 text-center text-stone-400 text-xs">To'lovlar yuklanmoqda...</div>
              ) : filteredFinances.length === 0 ? (
                <div className="py-12 text-center text-stone-400 text-xs bg-stone-50/50 rounded-md border border-dashed border-stone-200">
                  Mos keluvchi to'lovlar topilmadi
                </div>
              ) : (
                <div className="border border-stone-200/80 rounded-md overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[700px]">
                    <thead className="bg-stone-50/60 text-stone-500 font-medium uppercase tracking-wider border-b border-stone-200/80 whitespace-nowrap">
                      <tr>
                        <th className="px-4 py-2.5">№</th>
                        <th className="px-4 py-2.5">O'quvchi</th>
                        <th className="px-4 py-2.5">Telefon</th>
                        <th className="px-4 py-2.5">Summa</th>
                        <th className="px-4 py-2.5">To'lov usuli</th>
                        <th className="px-4 py-2.5">Chek (Rasm)</th>
                        <th className="px-4 py-2.5">Oy</th>
                        <th className="px-4 py-2.5">Sana</th>
                        <th className="px-4 py-2.5">Izoh</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 text-stone-700">
                      {filteredFinances.map((f, i) => (
                        <tr key={f.id} className="hover:bg-stone-50/60 transition-colors">
                          <td className="px-4 py-3 text-stone-400 font-mono tabular-nums whitespace-nowrap">{i + 1}</td>
                          <td className="px-4 py-3 font-medium text-stone-900 whitespace-nowrap">{f.student_name}</td>
                          <td className="px-4 py-3 font-mono text-stone-500 tabular-nums whitespace-nowrap">{f.student_phone || '—'}</td>
                          <td className="px-4 py-3 font-medium font-mono text-emerald-800 tabular-nums whitespace-nowrap">
                            {new Intl.NumberFormat('uz-UZ').format(f.amount)} so'm
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-stone-100 text-stone-700 uppercase">
                              {f.payment_method}
                            </span>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            {renderReceiptStatusCell(f, () => openPaymentReceipt(f))}
                          </td>
                          <td className="px-4 py-3 font-mono tabular-nums whitespace-nowrap">{f.month}</td>
                          <td className="px-4 py-3 text-stone-500 font-mono tabular-nums whitespace-nowrap">{f.date}</td>
                          <td className="px-4 py-3 text-stone-500 whitespace-nowrap">{f.notes || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      );
    }

    // 3.3.1 XARAJATLAR NAZORATI & BOSHQARUVI (DIREKTOR)
    if (activeTab === 'expenses') {
      const filteredExpenses = expenses.filter(exp => {
        const matchesSearch = 
          (exp.title || '').toLowerCase().includes(expenseSearch.toLowerCase()) ||
          (exp.paid_by || '').toLowerCase().includes(expenseSearch.toLowerCase()) ||
          (exp.notes || '').toLowerCase().includes(expenseSearch.toLowerCase());

        const matchesMethod = expenseMethodFilter === 'all' || exp.payment_method === expenseMethodFilter;

        return matchesSearch && matchesMethod;
      });

      const totalExp = filteredExpenses.reduce((acc, e) => acc + (Number(e.amount) || 0), 0);
      const cashExp = filteredExpenses.filter(e => e.payment_method === 'naqd').reduce((acc, e) => acc + (Number(e.amount) || 0), 0);
      const cardExp = filteredExpenses.filter(e => e.payment_method === 'karta').reduce((acc, e) => acc + (Number(e.amount) || 0), 0);
      const receiptsCount = filteredExpenses.filter(e => e.payment_method === 'karta' && Boolean(e.receipt_image)).length;

      const formatSum = (n) => new Intl.NumberFormat('uz-UZ').format(n || 0) + " so'm";

      const getMethodBadge = (mId) => {
        const m = PAYMENT_METHODS.find(p => p.id === mId) || PAYMENT_METHODS[0];
        return (
          <span className={`px-2 py-0.5 rounded text-[11px] font-medium border ${m.color}`}>
            {m.label}
          </span>
        );
      };

      return (
        <div className="space-y-4">
          {/* Sarlavha & Yangilash & Qo'shish */}
          <div className="bg-white border border-stone-200/90 rounded-lg p-5 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-100">
              <div>
                <h3 className="text-sm font-semibold text-stone-900 flex items-center gap-2">
                  <TrendingDown className="w-4 h-4 text-rose-600" />
                  O'quv Markaz Xarajatlari va Chiqimlar Nazorati
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Barcha xarajatlar, to'lov usuli (naqd/karta), chek rasmlari va mas'ul adminlar monitoringi
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={loadExpenses}
                  className="p-1.5 text-stone-600 hover:bg-stone-100 rounded-md border border-stone-200 cursor-pointer"
                  title="Yangilash"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingExpenses ? 'animate-spin' : ''}`} strokeWidth={1.5} />
                </button>
                <button
                  onClick={handleOpenAddExpense}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1B4332] hover:bg-[#143326] text-white text-xs font-medium rounded-md shadow-xs transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Xarajat Qo'shish</span>
                </button>
              </div>
            </div>

            {/* 4 ta Statistika Kartasi */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mt-4">
              <div className="bg-stone-50/70 p-3.5 rounded-lg border border-stone-200/70">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-medium text-stone-500 uppercase tracking-wider">Jami Chiqim</span>
                  <Receipt className="w-3.5 h-3.5 text-rose-500" strokeWidth={1.5} />
                </div>
                <p className="text-lg font-bold text-rose-600 font-mono tabular-nums">
                  -{formatSum(totalExp)}
                </p>
                <span className="text-[10px] text-stone-400 mt-0.5 block">{filteredExpenses.length} ta yozuv</span>
              </div>

              <div className="bg-stone-50/70 p-3.5 rounded-lg border border-stone-200/70">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-medium text-stone-500 uppercase tracking-wider">Naqd Pulda</span>
                  <Wallet className="w-3.5 h-3.5 text-emerald-600" strokeWidth={1.5} />
                </div>
                <p className="text-lg font-bold text-stone-900 font-mono tabular-nums">
                  -{formatSum(cashExp)}
                </p>
                <span className="text-[10px] text-stone-400 mt-0.5 block">Kassa chiqimi</span>
              </div>

              <div className="bg-stone-50/70 p-3.5 rounded-lg border border-stone-200/70">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-medium text-stone-500 uppercase tracking-wider">Plastik Karta Orqali</span>
                  <CreditCard className="w-3.5 h-3.5 text-sky-600" strokeWidth={1.5} />
                </div>
                <p className="text-lg font-bold text-stone-900 font-mono tabular-nums">
                  -{formatSum(cardExp)}
                </p>
                <span className="text-[10px] text-stone-400 mt-0.5 block">Karta to'lovlari</span>
              </div>

              <div className="bg-stone-50/70 p-3.5 rounded-lg border border-stone-200/70">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-medium text-stone-500 uppercase tracking-wider">Biriktirilgan Cheklar</span>
                  <ImageIcon className="w-3.5 h-3.5 text-purple-600" strokeWidth={1.5} />
                </div>
                <p className="text-lg font-bold text-stone-900 font-mono tabular-nums">
                  {receiptsCount} ta chek
                </p>
                <span className="text-[10px] text-purple-600 font-medium mt-0.5 block">
                  Karta to'lovi cheki bilan
                </span>
              </div>
            </div>

            {/* Filterlar & Qidiruv */}
            <div className="mt-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-stone-500 flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> Oy:
                  </span>
                  <input
                    type="month"
                    value={expenseMonth}
                    onChange={(e) => setExpenseMonth(e.target.value)}
                    className="px-2.5 py-1.5 bg-stone-50 border border-stone-200 rounded-md text-xs text-stone-800 focus:outline-none"
                  />
                  {expenseMonth && (
                    <button
                      onClick={() => setExpenseMonth('')}
                      className="text-[11px] text-stone-500 hover:text-stone-800 underline cursor-pointer"
                    >
                      Barchasi
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-stone-500 flex items-center gap-1">
                    <Filter className="w-3 h-3" />
                  </span>
                  <select
                    value={expenseMethodFilter}
                    onChange={(e) => setExpenseMethodFilter(e.target.value)}
                    className="px-2.5 py-1.5 bg-stone-50 border border-stone-200 rounded-md text-xs text-stone-800 focus:outline-none"
                  >
                    <option value="all">Barcha to'lov usullari</option>
                    {PAYMENT_METHODS.map(m => (
                      <option key={m.id} value={m.id}>{m.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="relative w-full md:w-72">
                <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-2.5" strokeWidth={1.5} />
                <input
                  type="text"
                  placeholder="Xarajat nomi, mas'ul admin yoki izoh..."
                  value={expenseSearch}
                  onChange={(e) => setExpenseSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 bg-stone-50 border border-stone-200 rounded-md text-xs focus:outline-none focus:border-[#1B4332] text-stone-900"
                />
              </div>
            </div>

            {/* Jadval */}
            {loadingExpenses ? (
              <div className="py-12 text-center text-xs text-stone-400">
                <div className="inline-block w-4 h-4 border-2 border-stone-400 border-t-transparent rounded-full animate-spin mb-2" />
                <p>Xarajatlar yuklanmoqda...</p>
              </div>
            ) : filteredExpenses.length === 0 ? (
              <div className="py-12 text-center text-xs text-stone-400">
                Ushbu davr yoki parametrlar bo'yicha xarajatlar topilmadi.
              </div>
            ) : (
              <div className="mt-4 border border-stone-200/80 rounded-md overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[700px]">
                  <thead className="bg-stone-50/60 text-stone-500 font-medium uppercase tracking-wider border-b border-stone-200/80 whitespace-nowrap">
                    <tr>
                      <th className="px-4 py-2.5">Sana</th>
                      <th className="px-4 py-2.5">Xarajat Maqsadi</th>
                      <th className="px-4 py-2.5">To'lov Turi</th>
                      <th className="px-4 py-2.5">To'lov Cheki (Rasm)</th>
                      <th className="px-4 py-2.5">Mas'ul Shaxs</th>
                      <th className="px-4 py-2.5 text-right">Summa</th>
                      <th className="px-4 py-2.5 text-right w-20">Amallar</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 text-stone-700">
                    {filteredExpenses.map((exp) => (
                      <tr key={exp.id} className="hover:bg-stone-50/60 transition-colors">
                        <td className="px-4 py-3 font-mono text-[11px] text-stone-500 whitespace-nowrap">{exp.date}</td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-stone-900">{exp.title}</div>
                          {exp.notes && <div className="text-[11px] text-stone-400 italic line-clamp-1">{exp.notes}</div>}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          {getMethodBadge(exp.payment_method)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          {exp.payment_method === 'karta' ? (
                            exp.receipt_image ? (
                              <button
                                onClick={() => setViewingDirectorReceipt(exp)}
                                className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-200 text-[11px] font-medium transition-colors cursor-pointer"
                                title="Chek rasmini to'liq ko'rish"
                              >
                                <ImageIcon className="w-3.5 h-3.5 text-purple-600" />
                                <span>Chekni ko'rish</span>
                              </button>
                            ) : (
                              <span className="text-[11px] text-amber-600 bg-amber-50 px-2 py-0.5 rounded border border-amber-200/80">
                                Chek yo'q
                              </span>
                            )
                          ) : (
                            <span className="text-[11px] text-stone-400 italic">
                              Naqd kassa
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-[11px]">
                          <div className="inline-flex items-center gap-1.5 font-medium bg-stone-100/80 px-2 py-0.5 rounded text-stone-800">
                            <User className="w-3 h-3 text-stone-500" />
                            <span>{exp.paid_by || 'Direktor'}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono font-semibold text-rose-700 text-right whitespace-nowrap tabular-nums">
                          -{formatSum(exp.amount)}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => handleOpenEditExpense(exp)}
                              className="p-1 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded transition-colors cursor-pointer"
                              title="Tahrirlash"
                            >
                              <Edit3 className="w-3.5 h-3.5" strokeWidth={1.5} />
                            </button>
                            <button
                              onClick={() => setDeleteExpenseTarget(exp)}
                              className="p-1 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors cursor-pointer"
                              title="O'chirish"
                            >
                              <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="mt-3 pt-3 border-t border-stone-100 flex items-center justify-between text-xs text-stone-500">
              <span>Ko'rsatilmoqda: <strong>{filteredExpenses.length}</strong> ta xarajat</span>
              <span className="font-mono text-stone-900 font-semibold">
                Jami: <span className="text-rose-700">-{formatSum(totalExp)}</span>
              </span>
            </div>
          </div>
        </div>
      );
    }

    // 3.4 QARZDORLAR BO'LIMI
    if (activeTab === 'debtors') {
      const filteredDebtors = debtorsData.debtors.filter(d => 
        d.name.toLowerCase().includes(debtorSearch.toLowerCase()) ||
        d.phone.includes(debtorSearch) ||
        d.group_name.toLowerCase().includes(debtorSearch.toLowerCase())
      );

      return (
        <div className="space-y-4">
          {/* Statistika paneli */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-4 rounded-lg border border-stone-200/90">
              <span className="text-xs text-stone-500 uppercase tracking-wider">Kutilayotgan Oylik Reja</span>
              <p className="text-xl font-semibold text-stone-900 font-mono mt-1 tabular-nums">
                {new Intl.NumberFormat('uz-UZ').format(debtorsData.totalExpected)} so'm
              </p>
            </div>
            <div className="bg-white p-4 rounded-lg border border-stone-200/90">
              <span className="text-xs text-stone-500 uppercase tracking-wider">Amalda To'langan</span>
              <p className="text-xl font-semibold text-emerald-700 font-mono mt-1 tabular-nums">
                {new Intl.NumberFormat('uz-UZ').format(debtorsData.totalPaid)} so'm
              </p>
            </div>
            <div className="bg-white p-4 rounded-lg border border-stone-200/90">
              <span className="text-xs text-rose-600 font-medium uppercase tracking-wider">Jami Qarzdorlik</span>
              <p className="text-xl font-semibold text-rose-600 font-mono mt-1 tabular-nums">
                {new Intl.NumberFormat('uz-UZ').format(debtorsData.totalDebt)} so'm
              </p>
            </div>
          </div>

          <div className="bg-white border border-stone-200/90 rounded-lg p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100">
              <div>
                <h3 className="text-sm font-semibold text-stone-900">
                  Joriy Oy Qarzdorlari ({debtorsData.debtors.length} nafar)
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Kurs to'lovini to'liq to'lamagan o'quvchilar ro'yxati va ularning ota-onalari bilan aloqa
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={loadDebtors}
                  className="p-1.5 text-stone-600 hover:bg-stone-100 rounded-md border border-stone-200 cursor-pointer"
                  title="Yangilash"
                >
                  <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
              </div>
            </div>

            <div className="mt-4 mb-3">
              <div className="relative w-full sm:w-72">
                <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-2.5" strokeWidth={1.5} />
                <input
                  type="text"
                  placeholder="Ism, guruh yoki telefon bo'yicha..."
                  value={debtorSearch}
                  onChange={(e) => setDebtorSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 bg-stone-50 border border-stone-200 rounded-md text-xs focus:outline-none focus:border-[#1B4332] text-stone-900"
                />
              </div>
            </div>

            {loadingDebtors ? (
              <div className="py-12 text-center text-stone-400 text-xs">Qarzdorlar tahlil qilinmoqda...</div>
            ) : filteredDebtors.length === 0 ? (
              <div className="py-12 text-center text-emerald-800 text-xs bg-emerald-50/50 rounded-md border border-emerald-200 p-6">
                <CheckCircle2 className="w-6 h-6 text-emerald-600 mx-auto mb-2" strokeWidth={1.5} />
                <p className="font-medium text-emerald-900">Hozirda hech qanday qarzdorlik aniqlanmadi!</p>
                <p className="text-[11px] text-emerald-700 mt-0.5">Barcha faol o'quvchilar kurs to'lovlarini to'liq amalga oshirgan.</p>
              </div>
            ) : (
              <div className="border border-stone-200/80 rounded-md overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[750px]">
                  <thead className="bg-stone-50/60 text-stone-500 font-medium uppercase tracking-wider border-b border-stone-200/80 whitespace-nowrap">
                    <tr>
                      <th className="px-4 py-2.5">№</th>
                      <th className="px-4 py-2.5">O'quvchi</th>
                      <th className="px-4 py-2.5">Guruh / Kurs</th>
                      <th className="px-4 py-2.5">Shaxsiy Tel</th>
                      <th className="px-4 py-2.5">Ota-ona Tel</th>
                      <th className="px-4 py-2.5">Kurs Narxi</th>
                      <th className="px-4 py-2.5">To'langan</th>
                      <th className="px-4 py-2.5 text-right">Qarz Summasi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 text-stone-700">
                    {filteredDebtors.map((d, index) => (
                      <tr key={d.id} className="hover:bg-stone-50/60 transition-colors">
                        <td className="px-4 py-3 text-stone-400 font-mono tabular-nums whitespace-nowrap">{index + 1}</td>
                        <td className="px-4 py-3 font-medium text-stone-900 whitespace-nowrap">{d.name}</td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="font-medium text-stone-800">{d.group_name}</span>
                          <span className="block text-[10px] text-stone-400">{d.course_name}</span>
                        </td>
                        <td className="px-4 py-3 font-mono text-stone-600 tabular-nums whitespace-nowrap">{d.phone}</td>
                        <td className="px-4 py-3 font-mono text-stone-600 tabular-nums whitespace-nowrap">{d.parent_phone || '—'}</td>
                        <td className="px-4 py-3 font-mono tabular-nums text-stone-600 whitespace-nowrap">
                          {new Intl.NumberFormat('uz-UZ').format(d.price)}
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums text-emerald-700 whitespace-nowrap">
                          {new Intl.NumberFormat('uz-UZ').format(d.paid)}
                        </td>
                        <td className="px-4 py-3 font-mono font-semibold text-rose-600 text-right tabular-nums whitespace-nowrap">
                          {new Intl.NumberFormat('uz-UZ').format(d.debt)} so'm
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      );
    }

    // 3.5 O'QITUVCHILAR BO'LIMI
    if (activeTab === 'teachers') {
      return (
        <div className="bg-white border border-stone-200/90 rounded-lg p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100">
            <div>
              <h3 className="text-sm font-semibold text-stone-900">O'qituvchilar Tarkibi ({teachers.length} nafar)</h3>
              <p className="text-xs text-stone-500 mt-0.5">
                Markazdagi barcha ustozlar, ularning yo'nalishi va biriktirilgan guruhlari
              </p>
            </div>
            <button
              onClick={loadTeachers}
              className="p-1.5 text-stone-600 hover:bg-stone-100 rounded-md border border-stone-200 cursor-pointer self-start sm:self-auto"
              title="Yangilash"
            >
              <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
          </div>

          {loadingTeachers ? (
            <div className="py-12 text-center text-stone-400 text-xs">O'qituvchilar ro'yxati yuklanmoqda...</div>
          ) : teachers.length === 0 ? (
            <div className="py-12 text-center text-stone-400 text-xs bg-stone-50/50 rounded-md border border-dashed border-stone-200">
              O'qituvchilar topilmadi
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {teachers.map(t => (
                <div key={t.id} className="p-4 border border-stone-200/80 rounded-lg hover:border-stone-300 transition-colors bg-white">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-full bg-[#1B4332]/10 text-[#1B4332] font-semibold text-xs flex items-center justify-center shrink-0">
                        {t.name?.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h4 className="font-semibold text-stone-900 text-xs">{t.name}</h4>
                        <span className="text-[11px] text-stone-500 font-mono tabular-nums">{t.phone}</span>
                      </div>
                    </div>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                      t.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-100 text-stone-500'
                    }`}>
                      {t.status === 'active' ? 'Faol' : 'Nofaol'}
                    </span>
                  </div>

                  <div className="mt-3 pt-3 border-t border-stone-100 text-xs space-y-1.5">
                    <div className="flex items-center justify-between text-stone-600">
                      <span className="text-stone-400">Mutaxassislik:</span>
                      <span className="font-medium text-stone-800">{t.subject || "Fan o'qituvchisi"}</span>
                    </div>
                    <div className="flex items-center justify-between text-stone-600">
                      <span className="text-stone-400">Biriktirilgan guruhlar:</span>
                      <span className="font-medium text-stone-900 font-mono tabular-nums bg-stone-100 px-1.5 py-0.5 rounded text-[11px]">
                        {t.groups?.length || 0} ta guruh
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    // 3.6 GURUHLAR BO'LIMI
    if (activeTab === 'groups') {
      return (
        <div className="bg-white border border-stone-200/90 rounded-lg p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100">
            <div>
              <h3 className="text-sm font-semibold text-stone-900">Guruhlar va Kurslar Monitoringi</h3>
              <p className="text-xs text-stone-500 mt-0.5">
                Faol guruhlar, ularning umumiy ballari, ustozlar va batafsil o'quvchilar reytingi
              </p>
            </div>
            <button
              onClick={loadGroups}
              className="p-1.5 text-stone-600 hover:bg-stone-100 rounded-md border border-stone-200 cursor-pointer self-start sm:self-auto"
              title="Yangilash"
            >
              <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
          </div>

          {loadingGroups ? (
            <div className="py-12 text-center text-stone-400 text-xs">Guruhlar yuklanmoqda...</div>
          ) : groups.length === 0 ? (
            <div className="py-12 text-center text-stone-400 text-xs bg-stone-50/50 rounded-md border border-dashed border-stone-200">
              Guruhlar topilmadi
            </div>
          ) : (
            <div className="border border-stone-200/80 rounded-md overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[850px]">
                <thead className="bg-stone-50/60 text-stone-500 font-medium uppercase tracking-wider border-b border-stone-200/80 whitespace-nowrap">
                  <tr>
                    <th className="px-4 py-2.5">Guruh Nomi</th>
                    <th className="px-4 py-2.5">Kurs & Narx</th>
                    <th className="px-4 py-2.5">O'qituvchi</th>
                    <th className="px-4 py-2.5">Dars Kunlari</th>
                    <th className="px-4 py-2.5">Vaqti</th>
                    <th className="px-4 py-2.5">Xona</th>
                    <th className="px-4 py-2.5 text-center">Guruh Umumiy Bali</th>
                    <th className="px-4 py-2.5 text-center">O'quvchilar</th>
                    <th className="px-4 py-2.5 text-right">Reyting & Tafsilot</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-stone-700">
                  {groups.map(g => (
                    <tr 
                      key={g.id} 
                      onClick={() => navigate(`/groups/${g.id}`)}
                      className="hover:bg-emerald-50/40 transition-colors cursor-pointer group"
                    >
                      <td className="px-4 py-3 font-semibold text-stone-900 whitespace-nowrap flex items-center gap-2">
                        <div className="w-7 h-7 rounded-md bg-[#1B4332]/10 text-[#1B4332] flex items-center justify-center">
                          <Layers className="w-3.5 h-3.5" strokeWidth={1.5} />
                        </div>
                        <span>{g.name}</span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="font-medium text-stone-800">{g.courses?.name || '—'}</span>
                        <span className="block text-[10px] text-emerald-800 font-mono">
                          {new Intl.NumberFormat('uz-UZ').format(g.courses?.price || 0)} so'm
                        </span>
                      </td>
                      <td className="px-4 py-3 text-stone-700 font-medium whitespace-nowrap">{g.teachers?.name || '—'}</td>
                      <td className="px-4 py-3 text-stone-600 whitespace-nowrap">{g.days}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="font-mono text-[11px] text-stone-900 bg-stone-50 px-1 py-0.5 rounded">
                          {g.time}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-stone-500 whitespace-nowrap">{g.room || '—'}</td>
                      <td className="px-4 py-3 text-center whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200" title="Guruh o'rtacha bali">
                          <Star className="w-3.5 h-3.5 text-emerald-700 fill-emerald-600" />
                          {g.avg_score !== undefined ? g.avg_score : (g.students_count ? Math.round((g.total_score || 0) / g.students_count) : 0)} ball (o'rtacha)
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center font-mono font-semibold text-stone-900 tabular-nums whitespace-nowrap">
                        {g.students_count} nafar
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-800 group-hover:text-emerald-900 group-hover:underline">
                          Batafsil / Reyting &rarr;
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      );
    }

    // 3.7 LIDLAR & QABUL BO'LIMI
    if (activeTab === 'leads') {
      const filteredLeads = leads.filter(l => leadStatusFilter === 'all' || l.status === leadStatusFilter);

      return (
        <div className="bg-white border border-stone-200/90 rounded-lg p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100">
            <div>
              <h3 className="text-sm font-semibold text-stone-900">Qabul Arizalari va Lidlar ({leads.length} ta)</h3>
              <p className="text-xs text-stone-500 mt-0.5">
                Veb-sayt orqali kelib tushgan qiziqish arizalari va konversiya nazorati
              </p>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={leadStatusFilter}
                onChange={(e) => setLeadStatusFilter(e.target.value)}
                className="px-2.5 py-1.5 bg-white border border-stone-200 rounded-md text-xs text-stone-800 focus:outline-none"
              >
                <option value="all">Barcha holatlar</option>
                <option value="yangi">Yangi</option>
                <option value="boglandi">Bog'lanildi</option>
                <option value="yozildi">Yozildi (Muvaffaqiyatli)</option>
                <option value="bekor">Bekor qilindi</option>
              </select>
              <button
                onClick={loadLeads}
                className="p-1.5 text-stone-600 hover:bg-stone-100 rounded-md border border-stone-200 cursor-pointer"
                title="Yangilash"
              >
                <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
            </div>
          </div>

          {loadingLeads ? (
            <div className="py-12 text-center text-stone-400 text-xs">Lidlar yuklanmoqda...</div>
          ) : filteredLeads.length === 0 ? (
            <div className="py-12 text-center text-stone-400 text-xs bg-stone-50/50 rounded-md border border-dashed border-stone-200">
              Arizalar mavjud emas
            </div>
          ) : (
            <div className="border border-stone-200/80 rounded-md overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[650px]">
                <thead className="bg-stone-50/60 text-stone-500 font-medium uppercase tracking-wider border-b border-stone-200/80 whitespace-nowrap">
                  <tr>
                    <th className="px-4 py-2.5">№</th>
                    <th className="px-4 py-2.5">F.I.SH</th>
                    <th className="px-4 py-2.5">Telefon</th>
                    <th className="px-4 py-2.5">Qiziqqan kursi</th>
                    <th className="px-4 py-2.5">Holati</th>
                    <th className="px-4 py-2.5">Yuborilgan sana</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-stone-700">
                  {filteredLeads.map((l, idx) => (
                    <tr key={l.id} className="hover:bg-stone-50/60 transition-colors">
                      <td className="px-4 py-3 text-stone-400 font-mono tabular-nums whitespace-nowrap">{idx + 1}</td>
                      <td className="px-4 py-3 font-medium text-stone-900 whitespace-nowrap">{l.name}</td>
                      <td className="px-4 py-3 font-mono text-stone-600 tabular-nums whitespace-nowrap">{l.phone}</td>
                      <td className="px-4 py-3 text-stone-700 whitespace-nowrap">{l.course_name || '—'}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-medium uppercase tracking-wider ${
                          l.status === 'yozildi' ? 'bg-emerald-100 text-emerald-800' :
                          l.status === 'boglandi' ? 'bg-blue-100 text-blue-800' :
                          l.status === 'bekor' ? 'bg-rose-100 text-rose-800' :
                          'bg-amber-100 text-amber-800'
                        }`}>
                          {l.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-stone-400 font-mono tabular-nums text-[11px] whitespace-nowrap">
                        {l.created_at ? new Date(l.created_at).toLocaleDateString('uz-UZ') : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      );
    }

    return null;
  };

  return (
    <div className="flex h-screen bg-[#FAF9F6] font-sans overflow-hidden text-stone-900">
      {/* Chap Boshqaruv Paneli (Sidebar) */}
      <Sidebar 
        currentTab={currentTab} 
        setCurrentTab={setCurrentTab} 
        mobileOpen={mobileMenuOpen}
        setMobileOpen={setMobileMenuOpen}
      />

      {/* Asosiy Ish Maydoni */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Navbar 
          pageTitle={getPageTitle()} 
          userEmail={session?.user?.email} 
          onLogout={handleLogout} 
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          branches={branches}
          selectedBranch={selectedBranch}
          onSelectBranch={handleSelectBranch}
          onOpenBranchModal={() => handleOpenBranchModal()}
        />

        <main className="flex-1 overflow-y-auto p-3.5 sm:p-6">
          <div className="max-w-6xl mx-auto space-y-4">
            {/* Tanlangan filial haqida ko'rsatma banner */}
            {selectedBranch !== 'all' && (
              <div className="px-3.5 py-2 bg-stone-50 border border-stone-200/80 rounded-md flex items-center justify-between text-xs text-stone-700 animate-fadeIn">
                <div className="flex items-center gap-2 truncate">
                  <MapPin className="w-4 h-4 text-[#1B4332] shrink-0" strokeWidth={1.7} />
                  <span className="truncate">
                    Hozirda <strong>{branches.find(b => String(b.id) === String(selectedBranch))?.name || 'Alohida filial'}</strong> ma'lumotlari ko'rsatilmoqda.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleSelectBranch('all')}
                  className="text-[#1B4332] hover:underline font-semibold cursor-pointer shrink-0 ml-2"
                >
                  Umumiy ko'rishga qaytish &times;
                </button>
              </div>
            )}

            {/* Bildirishnomalar */}
            {adminSuccess && (
              <div className="p-3 bg-emerald-50 border border-emerald-200/60 rounded-md flex items-center gap-2 text-emerald-800 text-xs shadow-2xs">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" strokeWidth={1.5} />
                <span>{adminSuccess}</span>
              </div>
            )}

            {adminError && (
              <div className="p-3 bg-rose-50 border border-rose-200/60 rounded-md flex items-center gap-2 text-rose-800 text-xs shadow-2xs">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" strokeWidth={1.5} />
                <span>{adminError}</span>
              </div>
            )}

            <Routes>
              <Route path="/dashboard" element={renderContent('dashboard')} />
              <Route path="/branches" element={renderContent('branches')} />
              <Route path="/admins" element={renderContent('admins')} />
              <Route path="/teachers" element={renderContent('teachers')} />
              <Route path="/groups" element={renderContent('groups')} />
              <Route path="/groups/:groupId" element={<DirectorGroupDetailRoute />} />
              <Route path="/finances" element={renderContent('finances')} />
              <Route path="/expenses" element={renderContent('expenses')} />
              <Route path="/debtors" element={renderContent('debtors')} />
              <Route path="/leads" element={renderContent('leads')} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </div>
        </main>
      </div>

      {/* Yangi Admin Qo'shish Modali */}
      <Modal
        isOpen={isAddAdminOpen}
        onClose={() => {
          setIsAddAdminOpen(false);
          setAddAdminError('');
        }}
        title="Yangi Administrator Tayinlash"
        maxWidth="max-w-md"
      >
        <p className="text-xs text-stone-500 mb-4 leading-relaxed">
          Admin akkaunti yaratilgach, u ushbu login va parol bilan CRM tizimiga (admin.sayt.uz) to'liq kira oladi.
        </p>

        {addAdminError && (
          <div className="mb-4 p-2.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-md flex items-center gap-2">
            <AlertCircle className="w-3.5 h-3.5 shrink-0 text-rose-500" strokeWidth={1.5} />
            <span>{addAdminError}</span>
          </div>
        )}

        <form onSubmit={handleCreateAdmin} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">
              Admin Ism-Familiyasi <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="Masalan: Sardor Rahimov"
              value={newAdmin.name}
              onChange={(e) => setNewAdmin({ ...newAdmin, name: e.target.value })}
              className="w-full px-3 py-2 bg-white border border-stone-200 rounded-md text-xs focus:outline-none focus:border-[#1B4332] text-stone-900"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">
              Email yoki Login <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="admin@markaz.uz yoki admin1"
              value={newAdmin.email}
              onChange={(e) => setNewAdmin({ ...newAdmin, email: e.target.value })}
              className="w-full px-3 py-2 bg-white border border-stone-200 rounded-md text-xs focus:outline-none focus:border-[#1B4332] text-stone-900"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">
              Biriktiriladigan Filial <span className="text-rose-500">*</span>
            </label>
            <select
              required
              value={newAdmin.branch_id || ''}
              onChange={(e) => setNewAdmin({ ...newAdmin, branch_id: e.target.value })}
              className="w-full px-3 py-2 bg-white border border-stone-200 rounded-md text-xs focus:outline-none focus:border-[#1B4332] text-stone-900 cursor-pointer"
            >
              <option value="">Filialni tanlang...</option>
              {branches.map(b => (
                <option key={b.id} value={b.id}>{b.name} ({b.address || "Manzilsiz"})</option>
              ))}
            </select>
            <p className="text-[10px] text-stone-400 mt-1">
              Ushbu admin tizimga kirganida faqat shu filialning o'quvchilari, to'lovlari va xarajatlarini ko'ra oladi.
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">
              Boshlang'ich Parol <span className="text-rose-500">*</span>
            </label>
            <input
              type="password"
              required
              minLength={6}
              placeholder="Kamida 6 ta belgi"
              value={newAdmin.password}
              onChange={(e) => setNewAdmin({ ...newAdmin, password: e.target.value })}
              className="w-full px-3 py-2 bg-white border border-stone-200 rounded-md text-xs focus:outline-none focus:border-[#1B4332] text-stone-900"
            />
          </div>

          <div className="pt-3 border-t border-stone-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsAddAdminOpen(false)}
              className="px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 rounded-md cursor-pointer border border-stone-200"
            >
              Bekor qilish
            </button>
            <button
              type="submit"
              disabled={submittingAdmin}
              className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#1B4332] hover:bg-[#143326] rounded-md shadow-xs transition-colors cursor-pointer disabled:opacity-50"
            >
              {submittingAdmin ? 'Yaratilmoqda...' : 'Adminni Tayinlash'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Adminni O'chirish Tasdiqlash Modali */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Adminni O'chirish"
        maxWidth="max-w-sm"
      >
        <p className="text-xs text-stone-600 leading-relaxed">
          Rostdan ham <strong className="text-stone-900 font-semibold">{deleteTarget?.name || deleteTarget?.email}</strong> adminini tizimdan o'chirmoqchimisiz?
        </p>

        <div className="mt-5 pt-3 border-t border-stone-100 flex items-center justify-end gap-2">
          <button
            onClick={() => setDeleteTarget(null)}
            className="px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 rounded-md border border-stone-200 cursor-pointer"
          >
            Bekor qilish
          </button>
          <button
            onClick={handleDeleteAdmin}
            disabled={deleting}
            className="px-3 py-1.5 text-xs font-medium text-white bg-rose-600 hover:bg-rose-700 rounded-md shadow-xs transition-colors cursor-pointer disabled:opacity-50"
          >
            {deleting ? 'O\'chirilmoqda...' : 'O\'chirish'}
          </button>
        </div>
      </Modal>

      {/* Xarajat Qo'shish / Tahrirlash Modali (Direktor) */}
      <Modal
        isOpen={isExpenseModalOpen}
        onClose={() => setIsExpenseModalOpen(false)}
        title={editingExpense ? "Xarajatni Tahrirlash" : "Yangi Xarajat Qo'shish"}
        maxWidth="max-w-md"
      >
        <p className="text-xs text-stone-500 mb-4 leading-relaxed">
          Ushbu xarajat o'quv markazining oylik moliyaviy hisobotiga (P&L) kiritiladi va sof foydadan ayirib hisoblanadi.
        </p>

        {expenseFormError && (
          <div className="mb-4 p-2.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-md flex items-center gap-2">
            <AlertCircle className="w-3.5 h-3.5 shrink-0 text-rose-500" strokeWidth={1.5} />
            <span>{expenseFormError}</span>
          </div>
        )}

        <form onSubmit={handleSaveExpense} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">
              Xarajat Nomi yoki Maqsadi <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="Masalan: Bino oylik ijara to'lovi"
              value={expenseFormData.title}
              onChange={(e) => setExpenseFormData({ ...expenseFormData, title: e.target.value })}
              className="w-full px-3 py-2 bg-white border border-stone-200 rounded-md text-xs focus:outline-none focus:border-[#1B4332] text-stone-900"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Summasi (so'm) <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="Masalan: 5000000"
                value={expenseFormData.amount}
                onChange={(e) => setExpenseFormData({ ...expenseFormData, amount: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-stone-200 rounded-md text-xs font-mono focus:outline-none focus:border-[#1B4332] text-stone-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Sana <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                required
                value={expenseFormData.date}
                onChange={(e) => {
                  const d = e.target.value;
                  setExpenseFormData({
                    ...expenseFormData,
                    date: d,
                    month: d ? d.substring(0, 7) : expenseFormData.month
                  });
                }}
                className="w-full px-3 py-2 bg-white border border-stone-200 rounded-md text-xs focus:outline-none focus:border-[#1B4332] text-stone-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1.5">
              To'lov Usuli <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setExpenseFormData({ ...expenseFormData, payment_method: 'naqd' })}
                className={`py-2 px-3 rounded-md border text-xs font-medium flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  expenseFormData.payment_method === 'naqd'
                    ? 'border-[#1B4332] bg-[#1B4332]/5 text-[#1B4332] font-semibold ring-1 ring-[#1B4332]'
                    : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                }`}
              >
                <Wallet className="w-3.5 h-3.5" />
                <span>Naqd pul</span>
              </button>

              <button
                type="button"
                onClick={() => setExpenseFormData({ ...expenseFormData, payment_method: 'karta' })}
                className={`py-2 px-3 rounded-md border text-xs font-medium flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  expenseFormData.payment_method === 'karta'
                    ? 'border-[#1B4332] bg-[#1B4332]/5 text-[#1B4332] font-semibold ring-1 ring-[#1B4332]'
                    : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                }`}
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>Plastik karta</span>
              </button>
            </div>
          </div>

          {/* Karta to'lovi uchun chek rasmini yuklash */}
          {expenseFormData.payment_method === 'karta' && (
            <div className="p-3 bg-stone-50 rounded-md border border-stone-200 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-stone-800 flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-purple-600" />
                  To'lov cheki rasmi (Kvitansiya)
                </label>
                {expenseFormData.receipt_image && (
                  <button
                    type="button"
                    onClick={() => setExpenseFormData({ ...expenseFormData, receipt_image: '' })}
                    className="text-[11px] text-rose-600 hover:text-rose-700 font-medium cursor-pointer"
                  >
                    Rasmni o'chirish
                  </button>
                )}
              </div>

              {expenseFormData.receipt_image ? (
                <div className="relative group rounded-md overflow-hidden border border-stone-200 bg-stone-100 max-h-44 flex items-center justify-center">
                  <img
                    src={expenseFormData.receipt_image}
                    alt="To'lov cheki"
                    className="object-contain max-h-44 w-full"
                  />
                  <div className="absolute inset-0 bg-stone-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => setViewingDirectorReceipt({ title: expenseFormData.title, receipt_image: expenseFormData.receipt_image })}
                      className="px-2.5 py-1 bg-white text-stone-900 text-xs rounded shadow-xs cursor-pointer flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" /> Ko'rish
                    </button>
                    <button
                      type="button"
                      onClick={() => directorFileInputRef.current?.click()}
                      className="px-2.5 py-1 bg-stone-900 text-white text-xs rounded shadow-xs cursor-pointer flex items-center gap-1"
                    >
                      O'zgartirish
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  onClick={() => directorFileInputRef.current?.click()}
                  className="border-2 border-dashed border-stone-300 hover:border-[#1B4332] rounded-md p-4 text-center cursor-pointer transition-colors bg-white group"
                >
                  <UploadCloud className="w-6 h-6 text-stone-400 group-hover:text-[#1B4332] mx-auto mb-1 transition-colors" />
                  <p className="text-xs font-medium text-stone-700 group-hover:text-[#1B4332]">
                    {imageCompressing ? 'Rasm qayta ishlanmoqda...' : 'Chek rasmini yuklash uchun bosing'}
                  </p>
                  <p className="text-[10px] text-stone-400 mt-0.5">JPG, PNG yoki WebP formatida</p>
                </div>
              )}

              <input
                ref={directorFileInputRef}
                type="file"
                accept="image/*"
                onChange={handleDirectorImageUpload}
                className="hidden"
              />
            </div>
          )}

          {/* Mas'ul shaxs avtomatik */}
          <div className="p-2.5 bg-stone-100/70 rounded-md border border-stone-200/80 flex items-center justify-between text-xs text-stone-600">
            <span className="flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-stone-500" />
              Mas'ul shaxs:
            </span>
            <span className="font-semibold text-stone-900">
              {editingExpense?.paid_by || session?.user?.user_metadata?.name || 'Direktor'} (Avtomatik)
            </span>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">
              Izoh yoki Chek ma'lumoti
            </label>
            <textarea
              rows={2}
              placeholder="Qo'shimcha tafsilotlar yoki shartnoma raqami..."
              value={expenseFormData.notes}
              onChange={(e) => setExpenseFormData({ ...expenseFormData, notes: e.target.value })}
              className="w-full px-3 py-2 bg-white border border-stone-200 rounded-md text-xs focus:outline-none focus:border-[#1B4332] text-stone-900"
            />
          </div>

          <div className="pt-3 border-t border-stone-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsExpenseModalOpen(false)}
              className="px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 rounded-md cursor-pointer border border-stone-200"
            >
              Bekor qilish
            </button>
            <button
              type="submit"
              disabled={expenseSubmitting || imageCompressing}
              className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#1B4332] hover:bg-[#143326] rounded-md shadow-xs transition-colors cursor-pointer disabled:opacity-50"
            >
              {expenseSubmitting ? 'Saqlanmoqda...' : editingExpense ? 'O\'zgarishlarni Saqlash' : 'Xarajatni Kiritish'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Chek Rasmini To'liq Ko'rish Modali (Direktor) */}
      <Modal
        isOpen={Boolean(viewingDirectorReceipt)}
        onClose={() => setViewingDirectorReceipt(null)}
        title={viewingDirectorReceipt?.title ? `To'lov cheki: ${viewingDirectorReceipt.title}` : "To'lov cheki rasmi"}
        maxWidth="max-w-2xl"
      >
        {viewingDirectorReceipt?.receipt_image ? (
          <div className="space-y-3">
            <div className="max-h-[75vh] overflow-auto rounded-md bg-stone-900 flex items-center justify-center p-2">
              <img
                src={viewingDirectorReceipt.receipt_image}
                alt="To'lov cheki rasmi"
                className="max-h-[70vh] max-w-full object-contain rounded"
              />
            </div>
            <div className="flex items-center justify-between text-xs text-stone-500 pt-2 border-t border-stone-100">
              <span>
                {viewingDirectorReceipt.metaText ? (
                  viewingDirectorReceipt.metaText
                ) : (
                  <>Mas'ul: <strong>{viewingDirectorReceipt.paid_by || 'Direktor'}</strong></>
                )}
              </span>
              <a
                href={viewingDirectorReceipt.receipt_image}
                download={`chek-${viewingDirectorReceipt.id || 'xarajat'}.jpg`}
                className="text-xs text-[#1B4332] font-semibold hover:underline cursor-pointer"
              >
                Rasmni yuklab olish
              </a>
            </div>
          </div>
        ) : (
          <div className="py-8 text-center text-xs text-stone-500">
            Chek rasmi topilmadi.
          </div>
        )}
      </Modal>

      {/* Xarajatni O'chirish Tasdiqlash Modali (Direktor) */}
      <Modal
        isOpen={Boolean(deleteExpenseTarget)}
        onClose={() => setDeleteExpenseTarget(null)}
        title="Xarajatni O'chirish"
        maxWidth="max-w-sm"
      >
        <p className="text-xs text-stone-600 leading-relaxed">
          Rostdan ham ushbu xarajat yozuvini (<strong className="text-stone-900 font-semibold">{deleteExpenseTarget?.title}</strong>, {new Intl.NumberFormat('uz-UZ').format(deleteExpenseTarget?.amount || 0)} so'm) o'chirmoqchimisiz?
        </p>

        <div className="mt-5 pt-3 border-t border-stone-100 flex items-center justify-end gap-2">
          <button
            onClick={() => setDeleteExpenseTarget(null)}
            className="px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 rounded-md border border-stone-200 cursor-pointer"
          >
            Bekor qilish
          </button>
          <button
            onClick={handleDeleteExpense}
            disabled={deletingExpense}
            className="px-3 py-1.5 text-xs font-medium text-white bg-rose-600 hover:bg-rose-700 rounded-md shadow-xs transition-colors cursor-pointer disabled:opacity-50"
          >
            {deletingExpense ? 'O\'chirilmoqda...' : 'O\'chirish'}
          </button>
        </div>
      </Modal>
      {/* Filial Qo'shish / Tahrirlash Modali */}
      <Modal
        isOpen={isBranchModalOpen}
        onClose={() => {
          setIsBranchModalOpen(false);
          setBranchFormError('');
        }}
        title={editingBranch ? "Filial Ma'lumotlarini Tahrirlash" : "Yangi Filial Qo'shish"}
        maxWidth="max-w-md"
      >
        <p className="text-xs text-stone-500 mb-4 leading-relaxed">
          Yangi filial qo'shilgach, u alohida manzilga ega bo'ladi va adminlar unga biriktiriladi.
        </p>

        {branchFormError && (
          <div className="mb-4 p-2.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-md flex items-center gap-2">
            <AlertCircle className="w-3.5 h-3.5 shrink-0 text-rose-500" strokeWidth={1.5} />
            <span>{branchFormError}</span>
          </div>
        )}

        <form onSubmit={handleSaveBranch} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">
              Filial Nomi <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="Masalan: Chilonzor filiali yoki 2-O'quv binosi"
              value={branchFormData.name}
              onChange={(e) => setBranchFormData({ ...branchFormData, name: e.target.value })}
              className="w-full px-3 py-2 bg-white border border-stone-200 rounded-md text-xs focus:outline-none focus:border-[#1B4332] text-stone-900"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">
              Filial Manzili (ixtiyoriy)
            </label>
            <input
              type="text"
              placeholder="Masalan: Chilonzor tumani, 9-mavze, 14-uy"
              value={branchFormData.address}
              onChange={(e) => setBranchFormData({ ...branchFormData, address: e.target.value })}
              className="w-full px-3 py-2 bg-white border border-stone-200 rounded-md text-xs focus:outline-none focus:border-[#1B4332] text-stone-900"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">
              Aloqa telefoni (ixtiyoriy)
            </label>
            <input
              type="text"
              placeholder="+998 90 123 45 67"
              value={branchFormData.phone}
              onChange={(e) => setBranchFormData({ ...branchFormData, phone: e.target.value })}
              className="w-full px-3 py-2 bg-white border border-stone-200 rounded-md text-xs focus:outline-none focus:border-[#1B4332] text-stone-900"
            />
          </div>

          <div className="pt-3 border-t border-stone-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsBranchModalOpen(false)}
              className="px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 rounded-md cursor-pointer border border-stone-200"
            >
              Bekor qilish
            </button>
            <button
              type="submit"
              disabled={branchSubmitting}
              className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#1B4332] hover:bg-[#143326] rounded-md shadow-xs transition-colors cursor-pointer disabled:opacity-50"
            >
              {branchSubmitting ? 'Saqlanmoqda...' : editingBranch ? 'O\'zgarishlarni Saqlash' : 'Filialni Qo\'shish'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Filialni O'chirish Tasdiqlash Modali */}
      <Modal
        isOpen={Boolean(deleteBranchTarget)}
        onClose={() => setDeleteBranchTarget(null)}
        title="Filialni O'chirish"
        maxWidth="max-w-sm"
      >
        <p className="text-xs text-stone-600 leading-relaxed">
          Rostdan ham <strong className="text-stone-900 font-semibold">{deleteBranchTarget?.name}</strong> filialini o'chirmoqchimisiz?
        </p>
        <p className="text-[11px] text-amber-700 bg-amber-50 p-2 rounded mt-2 border border-amber-200/60">
          Ushbu filialdagi o'quvchi va guruhlar o'chirilmaydi, ammo filial biriktirilishi bekor qilinadi.
        </p>

        <div className="mt-5 pt-3 border-t border-stone-100 flex items-center justify-end gap-2">
          <button
            onClick={() => setDeleteBranchTarget(null)}
            className="px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 rounded-md border border-stone-200 cursor-pointer"
          >
            Bekor qilish
          </button>
          <button
            onClick={handleDeleteBranch}
            disabled={deletingBranch}
            className="px-3 py-1.5 text-xs font-medium text-white bg-rose-600 hover:bg-rose-700 rounded-md shadow-xs transition-colors cursor-pointer disabled:opacity-50"
          >
            {deletingBranch ? 'O\'chirilmoqda...' : 'O\'chirish'}
          </button>
        </div>
      </Modal>
    </div>
  );
}
