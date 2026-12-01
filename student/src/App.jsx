import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { 
  GraduationCap, 
  Layers, 
  CalendarCheck, 
  CreditCard, 
  User, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  RefreshCw, 
  Phone, 
  MapPin, 
  Key, 
  Eye, 
  EyeOff, 
  LogOut, 
  Calendar, 
  Check, 
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  TrendingUp,
  Sparkles,
  Award,
  Lock,
  Flame,
  DoorOpen,
  Users,
  Trophy,
  Medal,
  Crown,
  Star,
  Info,
  Target,
  Zap,
  ChevronUp,
  ChevronDown
} from 'lucide-react';
import { 
  studentLogin, 
  fetchStudentDashboardData,
  fetchGroupLeaderboard
} from './lib/supabase';
import { 
  isSessionExpired, 
  touchSession, 
  clearSession, 
  setupSessionHeartbeat, 
  saveCredentialToBrowser 
} from './lib/session';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import BottomNav from './components/BottomNav';
import ChangePasswordModal from './components/ChangePasswordModal';

const STORAGE_KEY = 'student_session_last_active';

export default function App() {
  const [currentStudent, setCurrentStudent] = useState(() => {
    const saved = localStorage.getItem('student_user');
    if (!saved) return null;

    if (isSessionExpired(STORAGE_KEY)) {
      localStorage.removeItem('student_user');
      clearSession(STORAGE_KEY);
      return null;
    }

    try {
      return JSON.parse(saved);
    } catch {
      localStorage.removeItem('student_user');
      return null;
    }
  });

  const location = useLocation();
  const navigate = useNavigate();

  // Kirish formasi holatlari
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // O'quvchi ma'lumotlari
  const [data, setData] = useState(null);
  const [loadingData, setLoadingData] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Davomat filtri
  const [selectedAttendanceGroup, setSelectedAttendanceGroup] = useState('all');

  // Parol modallari
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [isForcedPassword, setIsForcedPassword] = useState(false);

  // Sessiya nazorati (2 kun)
  useEffect(() => {
    if (!currentStudent) return;
    const cleanup = setupSessionHeartbeat(STORAGE_KEY, handleLogout);
    return cleanup;
  }, [currentStudent]);

  // Ma'lumotlarni yuklash
  const loadData = async (studentId, showRefresh = false) => {
    if (!studentId) return;
    if (showRefresh) setRefreshing(true);
    else setLoadingData(true);

    try {
      const res = await fetchStudentDashboardData(studentId);
      setData(res);
    } catch (err) {
      console.error('Data fetch error:', err);
    } finally {
      setLoadingData(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (currentStudent?.id) {
      loadData(currentStudent.id);
    }
  }, [currentStudent]);

  // Kirish funksiyasi
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);

    try {
      const student = await studentLogin(loginIdentifier, password);

      touchSession(STORAGE_KEY);
      localStorage.setItem('student_user', JSON.stringify(student));
      setCurrentStudent(student);

      saveCredentialToBrowser(loginIdentifier, password, student.name);

      if (student.must_change_password) {
        setIsForcedPassword(true);
        setIsPasswordModalOpen(true);
      }
      navigate('/dashboard');
    } catch (err) {
      setLoginError(err.message || 'Kirishda xatolik yuz berdi');
    } finally {
      setLoginLoading(false);
    }
  };

  // Chiqish
  const handleLogout = () => {
    localStorage.removeItem('student_user');
    clearSession(STORAGE_KEY);
    setCurrentStudent(null);
    setData(null);
    navigate('/login');
  };

  const handlePasswordSuccess = (updatedStudent) => {
    if (updatedStudent) {
      const merged = { ...currentStudent, ...updatedStudent, must_change_password: false };
      setCurrentStudent(merged);
      localStorage.setItem('student_user', JSON.stringify(merged));
    }
    setIsForcedPassword(false);
    if (currentStudent?.id) loadData(currentStudent.id);
  };

  // Kirish sahifasi
  if (!currentStudent) {
    if (location.pathname !== '/login') {
      return <Navigate to="/login" replace />;
    }
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-4 font-sans text-stone-900">
        <div className="w-full max-w-sm">
          {/* Logo va Sarlavha */}
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#1B4332] text-white mb-3 shadow-xs">
              <GraduationCap className="w-5 h-5" strokeWidth={1.5} />
            </div>
            <h1 className="text-base font-semibold text-stone-900 tracking-tight">
              student
            </h1>
            <p className="text-xs text-stone-500 mt-1">
              Kelajak Ta'lim — Shaxsiy ta'lim monitoringi
            </p>
          </div>

          {/* Forma kartasi */}
          <div className="bg-white rounded-lg border border-stone-200/90 p-6 shadow-xs">
            {loginError && (
              <div className="mb-4 p-3 bg-rose-50 border border-rose-200/60 text-rose-800 rounded-md text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" strokeWidth={1.5} />
                <span>{loginError}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Telefon raqam yoki Login
                </label>
                <div className="relative">
                  <User className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-2.5" strokeWidth={1.5} />
                  <input
                    type="text"
                    required
                    placeholder="+998 90 123 45 67 yoki login"
                    value={loginIdentifier}
                    onChange={(e) => setLoginIdentifier(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-white border border-stone-200 rounded-md text-xs focus:outline-none focus:border-[#1B4332] focus:ring-1 focus:ring-[#1B4332]/20 text-stone-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Parol
                </label>
                <div className="relative">
                  <Lock className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-2.5" strokeWidth={1.5} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="Parol"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-9 pr-8 py-2 bg-white border border-stone-200 rounded-md text-xs focus:outline-none focus:border-[#1B4332] focus:ring-1 focus:ring-[#1B4332]/20 text-stone-900 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-2.5 text-stone-400 hover:text-stone-600 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loginLoading}
                className="w-full mt-2 py-2 px-4 bg-[#1B4332] hover:bg-[#143326] text-white text-xs font-medium rounded-md shadow-xs transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {loginLoading ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Kirilmoqda...</span>
                  </>
                ) : (
                  <>
                    <span>Kabinetga kirish</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-4 pt-3 border-t border-stone-100 text-center">
              <p className="text-[11px] text-stone-400">
                Kirish ma'lumotlarini o'quv markaz ma'muriyatidan olishingiz mumkin
              </p>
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

  const stats = data?.stats || {
    totalGroups: 0,
    totalLessons: 0,
    attendedLessons: 0,
    missedLessons: 0,
    excusedLessons: 0,
    attendancePercentage: 100,
    totalMonthlyCost: 0,
    currentMonthPayments: 0,
    currentMonthBalance: 0,
    allTimePaid: 0
  };

  const groupsList = data?.groups || [];
  const attendanceList = data?.attendance || [];
  const paymentsList = data?.payments || [];

  // Bugungi darslar
  const todayDayIndex = new Date().getDay();
  const dayNamesUz = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];
  const todayName = dayNamesUz[todayDayIndex];

  const todayClasses = groupsList.filter((g) => {
    if (!g.days) return false;
    const dLower = g.days.toLowerCase();
    if (todayDayIndex === 1 || todayDayIndex === 3 || todayDayIndex === 5) {
      if (dLower.includes('toq') || dLower.includes('du') || dLower.includes('chor') || dLower.includes('juma')) return true;
    }
    if (todayDayIndex === 2 || todayDayIndex === 4 || todayDayIndex === 6) {
      if (dLower.includes('juft') || dLower.includes('se') || dLower.includes('pay') || dLower.includes('shan')) return true;
    }
    return dLower.includes(todayName.toLowerCase().slice(0, 3));
  });

  const filteredAttendance = selectedAttendanceGroup === 'all'
    ? attendanceList
    : attendanceList.filter(a => String(a.group_id) === String(selectedAttendanceGroup));

  // Sahifa sarlavhasi
  const getPageTitle = () => {
    const path = location.pathname;
    if (path === '/dashboard' || path === '/') return 'Boshqaruv Paneli';
    if (path.startsWith('/groups/')) {
      const gId = path.split('/groups/')[1]?.split('/')[0];
      const grp = groupsList.find(g => String(g.group_id) === String(gId));
      return grp ? `${grp.name} — Guruh ma'lumotlari & Reyting` : "Guruh Tafsilotlari";
    }
    if (path === '/groups') return 'Mening Guruhlarim & Dars Jadvali';
    if (path === '/attendance') return 'Mening Davomatim';
    if (path === '/payments') return "To'lovlar Tarixi & Balans";
    if (path === '/profile') return 'Mening Shaxsiy Profilim';
    return 'student';
  };

  // 1. DASHBOARD VIEW
  const renderDashboard = () => (
    <div className="space-y-4">
      {/* Salomlashish banneri */}
      <div className="bg-white border border-stone-200/90 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-medium text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200/60 inline-flex items-center gap-1.5">
              <Calendar className="w-3 h-3 text-emerald-700" />
              <span>{todayName}, {new Date().toLocaleDateString('uz-UZ')}</span>
            </span>
          </div>
          <h2 className="text-base font-semibold text-stone-900">
            Assalomu alaykum, {currentStudent.name}!
          </h2>
          <p className="text-xs text-stone-500 mt-0.5">
            Bugun rejalashtirilgan darslaringiz: {todayClasses.length} ta mashg'ulot
          </p>
        </div>

        <div className="flex items-center gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-stone-100">
          <div className="p-2.5 bg-[#FAF9F6] rounded-md border border-stone-200/60 text-right">
            <span className="text-[10px] text-stone-400 block mb-0.5">Davomat ko'rsatkichi</span>
            <span className="text-xs font-semibold text-emerald-700 font-mono inline-flex items-center gap-1.5 justify-end">
              <Flame className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span>{stats.attendancePercentage}% a'lo intizom</span>
            </span>
          </div>
        </div>
      </div>

      {/* 4 ta Minimalist Asosiy Ko'rsatkich Kartochkalari */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div 
          onClick={() => navigate('/groups')}
          className="bg-white rounded-lg p-3.5 border border-stone-200/90 shadow-2xs space-y-1 hover:border-stone-400 cursor-pointer transition-colors"
        >
          <div className="flex items-center justify-between text-stone-400">
            <span className="text-[11px]">Mening guruhlarim</span>
            <div className="w-6 h-6 rounded bg-stone-100 flex items-center justify-center text-stone-600">
              <Layers className="w-3.5 h-3.5" />
            </div>
          </div>
          <p className="text-lg font-semibold text-stone-900 font-mono">{stats.totalGroups}</p>
          <p className="text-[10px] text-stone-500">Faol ta'lim kurslari</p>
        </div>

        <div 
          onClick={() => navigate('/attendance')}
          className="bg-white rounded-lg p-3.5 border border-stone-200/90 shadow-2xs space-y-1 hover:border-stone-400 cursor-pointer transition-colors"
        >
          <div className="flex items-center justify-between text-stone-400">
            <span className="text-[11px]">Qatnashilgan darslar</span>
            <div className="w-6 h-6 rounded bg-emerald-50 flex items-center justify-center text-emerald-700 border border-emerald-200/60">
              <CalendarCheck className="w-3.5 h-3.5" />
            </div>
          </div>
          <p className="text-lg font-semibold text-emerald-700 font-mono">
            {stats.attendedLessons} <span className="text-xs text-stone-400 font-normal">/ {stats.totalLessons}</span>
          </p>
          <p className="text-[10px] text-stone-500">{stats.attendancePercentage}% ishtirok darajasi</p>
        </div>

        <div 
          onClick={() => navigate('/payments')}
          className="bg-white rounded-lg p-3.5 border border-stone-200/90 shadow-2xs space-y-1 hover:border-stone-400 cursor-pointer transition-colors"
        >
          <div className="flex items-center justify-between text-stone-400">
            <span className="text-[11px]">Joriy oy to'lovi</span>
            <div className={`w-6 h-6 rounded flex items-center justify-center ${
              stats.currentMonthBalance < 0 
                ? 'bg-rose-50 text-rose-600 border border-rose-200/60' 
                : 'bg-emerald-50 text-emerald-700 border border-emerald-200/60'
            }`}>
              <CreditCard className="w-3.5 h-3.5" />
            </div>
          </div>
          <p className={`text-xs font-semibold font-mono ${
            stats.currentMonthBalance < 0 ? 'text-rose-600' : 'text-emerald-700'
          }`}>
            {stats.currentMonthBalance < 0 
              ? `-${Math.abs(stats.currentMonthBalance).toLocaleString()} so'm qarz`
              : "To'langan (Qarz yo'q)"
            }
          </p>
          <p className="text-[10px] text-stone-400">{stats.currentMonth}</p>
        </div>

        <div className="bg-white rounded-lg p-3.5 border border-stone-200/90 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-stone-400">
            <span className="text-[11px]">Jami to'langan</span>
            <div className="w-6 h-6 rounded bg-stone-100 flex items-center justify-center text-stone-600">
              <TrendingUp className="w-3.5 h-3.5" />
            </div>
          </div>
          <p className="text-sm font-semibold text-stone-900 font-mono">
            {stats.allTimePaid.toLocaleString()} so'm
          </p>
          <p className="text-[10px] text-stone-500">Tizimdagi umumiy to'lovlar</p>
        </div>
      </div>

      {/* Bugungi darslar jadvali */}
      <div className="bg-white border border-stone-200/90 rounded-lg p-4 sm:p-5 shadow-2xs">
        <div className="flex items-center justify-between pb-3 border-b border-stone-100">
          <div>
            <h3 className="text-sm font-semibold text-stone-900">Bugungi Darslaringiz</h3>
            <p className="text-xs text-stone-500 mt-0.5">{todayName} kuni uchun reja</p>
          </div>
          <span className="text-xs font-mono text-stone-500 bg-stone-100 px-2 py-0.5 rounded">
            {todayClasses.length} ta dars
          </span>
        </div>

        {todayClasses.length === 0 ? (
          <div className="py-8 text-center text-xs text-stone-400">
            Bugun uchun rejalashtirilgan darslar yo'q
          </div>
        ) : (
          <div className="divide-y divide-stone-100">
            {todayClasses.map((cls) => (
              <div 
                key={cls.group_id} 
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-stone-50 px-2 rounded cursor-pointer transition-colors"
                onClick={() => navigate(`/groups/${cls.group_id}`)}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] bg-stone-100 text-stone-700 px-1.5 py-0.5 rounded font-mono">
                      {cls.course_name}
                    </span>
                    <h4 className="text-sm font-semibold text-stone-900">{cls.name}</h4>
                  </div>
                  <p className="text-xs text-stone-500 mt-1 flex items-center gap-3">
                    <span className="flex items-center gap-1 font-mono">
                      <Clock className="w-3 h-3 text-stone-400" />
                      {cls.time}
                    </span>
                    <span className="flex items-center gap-1">
                      <DoorOpen className="w-3 h-3 text-stone-400" />
                      Xona: {cls.room}
                    </span>
                    <span className="flex items-center gap-1">
                      <User className="w-3 h-3 text-stone-400" />
                      {cls.teacher_name}
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-auto">
                  <span className="text-xs font-semibold text-[#1B4332] flex items-center gap-1">
                    <span>Guruh ma'lumotlari & Reyting</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  // 2. GROUPS LIST VIEW (/groups)
  const renderGroups = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between pb-2 border-b border-stone-200/90">
        <div>
          <h3 className="text-sm font-semibold text-stone-900">Mening Guruhlarim</h3>
          <p className="text-xs text-stone-500">Siz biriktirilgan ta'lim yo'nalishlari va guruh umumiy ballari. Reytingni ko'rish uchun kartochkani bosing.</p>
        </div>
        <span className="text-xs font-mono text-stone-600 bg-stone-100 px-2 py-0.5 rounded">
          {groupsList.length} ta guruh
        </span>
      </div>

      {groupsList.length === 0 ? (
        <div className="bg-white rounded-lg border border-stone-200/90 p-8 text-center text-xs text-stone-400">
          Siz hali hech bir guruhga a'zo qilinmagansiz.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {groupsList.map((grp) => (
            <div 
              key={grp.group_id}
              onClick={() => navigate(`/groups/${grp.group_id}`)}
              className="bg-white rounded-xl border border-stone-200/90 p-5 shadow-2xs space-y-3.5 hover:border-[#1B4332] hover:shadow-md transition-all cursor-pointer group"
            >
              <div className="flex items-start justify-between pb-2 border-b border-stone-100">
                <div>
                  <span className="text-[10px] font-medium text-stone-400 uppercase tracking-wider block">
                    {grp.course_name}
                  </span>
                  <h4 className="text-base font-bold text-stone-900 group-hover:text-[#1B4332] transition-colors mt-0.5">
                    {grp.name}
                  </h4>
                </div>
                <span className="text-xs font-semibold font-mono text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded border border-emerald-200/60">
                  {grp.course_price.toLocaleString()} so'm/oy
                </span>
              </div>

              {/* ✨ GURUH UMUMIY BALI (HAR BIR CARDDA KO'RINIB TURADI) */}
              <div className="p-3 rounded-lg bg-linear-to-r from-amber-50 to-amber-50/30 border border-amber-200/80 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-amber-100 border border-amber-300 flex items-center justify-center text-amber-700 shadow-2xs">
                    <Trophy className="w-4 h-4 text-amber-600" />
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold tracking-wider text-amber-800/80 block">
                      Guruh o'rtacha bali
                    </span>
                    <span className="text-base font-extrabold font-mono text-amber-950">
                      {(grp.avg_score !== undefined ? grp.avg_score : (grp.total_score || 0)).toLocaleString()} ball
                    </span>
                  </div>
                </div>
                <span className="text-[11px] font-bold text-amber-800 bg-amber-100/70 border border-amber-300/80 px-2.5 py-1 rounded-md flex items-center gap-1 font-mono">
                  <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                  Reyting
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 bg-stone-50 rounded border border-stone-200/60 flex items-start gap-2">
                  <Calendar className="w-3.5 h-3.5 text-stone-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-stone-400 block text-[10px] mb-0.5">Dars kunlari</span>
                    <span className="font-medium text-stone-800">{grp.days}</span>
                  </div>
                </div>
                <div className="p-2.5 bg-stone-50 rounded border border-stone-200/60 flex items-start gap-2">
                  <Clock className="w-3.5 h-3.5 text-stone-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-stone-400 block text-[10px] mb-0.5">Dars vaqti</span>
                    <span className="font-medium font-mono text-stone-800">{grp.time}</span>
                  </div>
                </div>
                <div className="p-2.5 bg-stone-50 rounded border border-stone-200/60 flex items-start gap-2">
                  <DoorOpen className="w-3.5 h-3.5 text-stone-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-stone-400 block text-[10px] mb-0.5">Xona</span>
                    <span className="font-medium text-stone-800">{grp.room}</span>
                  </div>
                </div>
                <div className="p-2.5 bg-stone-50 rounded border border-stone-200/60 flex items-start gap-2">
                  <CalendarCheck className="w-3.5 h-3.5 text-stone-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-stone-400 block text-[10px] mb-0.5">Boshlangan sana</span>
                    <span className="font-medium font-mono text-stone-800">{grp.enrollment_start || '—'}</span>
                  </div>
                </div>
              </div>

              {/* Ustoz */}
              <div className="p-2.5 bg-[#FAF9F6] rounded border border-stone-200/60 flex items-center justify-between text-xs">
                <div>
                  <span className="text-[10px] text-stone-400 block">O'qituvchi</span>
                  <span className="font-medium text-stone-900">{grp.teacher_name}</span>
                </div>
                {grp.teacher_phone && grp.teacher_phone !== '—' && (
                  <a 
                    href={`tel:${grp.teacher_phone}`}
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-white text-stone-700 font-medium rounded border border-stone-200 text-xs hover:bg-stone-50"
                  >
                    <Phone className="w-3 h-3 text-stone-400" />
                    <span>Aloqa</span>
                  </a>
                )}
              </div>

              <div className="pt-1 flex items-center justify-between text-xs font-semibold text-[#1B4332] group-hover:translate-x-0.5 transition-transform">
                <span>Guruh ma'lumotlari va to'liq reytingi</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  // 3. GROUP DETAIL & LEADERBOARD ROUTE (/groups/:groupId)
  function StudentGroupDetailRoute() {
    const { groupId } = useParams();
    const numId = Number(groupId);
    const grp = groupsList.find(g => Number(g.group_id) === numId);

    const [grpLeaderboard, setGrpLeaderboard] = useState([]);
    const [loadingGrpLeaderboard, setLoadingGrpLeaderboard] = useState(true);

    const loadGrpLeaderboard = async () => {
      if (!numId) return;
      try {
        setLoadingGrpLeaderboard(true);
        const res = await fetchGroupLeaderboard(numId);
        setGrpLeaderboard(res || []);
      } catch (e) {
        console.warn('loadGrpLeaderboard error:', e);
      } finally {
        setLoadingGrpLeaderboard(false);
      }
    };

    useEffect(() => {
      if (numId) {
        loadGrpLeaderboard();
      }
    }, [numId]);

    if (loadingData && !grp) {
      return (
        <div className="py-24 text-center space-y-2">
          <RefreshCw className="w-5 h-5 text-[#1B4332] animate-spin mx-auto" />
          <p className="text-xs text-stone-400">Guruh ma'lumotlari yuklanmoqda...</p>
        </div>
      );
    }

    if (!grp) {
      return (
        <div className="bg-white rounded-lg border border-stone-200/90 p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-stone-800">Bunday guruh topilmadi yoki siz unga a'zo emassiz</p>
          <button
            onClick={() => navigate('/groups')}
            className="px-3.5 py-1.5 bg-[#1B4332] text-white rounded-md text-xs font-medium cursor-pointer"
          >
            Barcha guruhlar ro'yxatiga qaytish
          </button>
        </div>
      );
    }

    const top1 = grpLeaderboard[0];
    const top2 = grpLeaderboard[1];
    const top3 = grpLeaderboard[2];
    const myItem = grpLeaderboard.find(st => st.student_id === currentStudent?.id);
    const myRank = myItem?.rank || null;
    const nextRankItem = myRank && myRank > 1 ? grpLeaderboard.find(st => st.rank === myRank - 1) : null;
    const pointsToNext = nextRankItem ? Math.max(1, (nextRankItem.total_score - (myItem?.total_score || 0)) + 1) : 0;
    const avgAtt = grpLeaderboard.length > 0 
      ? Math.round(grpLeaderboard.reduce((acc, s) => acc + Number(s.attendance_rate || 0), 0) / grpLeaderboard.length) 
      : 100;
    const avgScore = grpLeaderboard.length > 0
      ? Math.round(grpLeaderboard.reduce((acc, s) => acc + Number(s.total_score || 0), 0) / grpLeaderboard.length)
      : (grp.avg_score || 0);

    return (
      <div className="space-y-4">
        {/* Yuqori boshqaruv va qaytish paneli */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-stone-200/90 rounded-xl p-3.5 shadow-2xs">
          <button
            onClick={() => navigate('/groups')}
            className="inline-flex items-center gap-2 px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold rounded-lg transition-colors cursor-pointer self-start sm:self-auto"
          >
            <ArrowLeft className="w-4 h-4 text-stone-600" />
            <span>Barcha guruhlarimga qaytish</span>
          </button>

          <div className="flex items-center gap-2.5 self-end sm:self-auto">
            <span className="text-xs text-stone-500 hidden sm:inline">Guruhni almashtirish:</span>
            <select
              value={grp.group_id}
              onChange={(e) => navigate(`/groups/${e.target.value}`)}
              className="px-3 py-1.5 bg-stone-50 border border-stone-200 rounded-lg text-xs font-semibold text-stone-900 focus:outline-none focus:border-[#1B4332]"
            >
              {groupsList.map(g => (
                <option key={g.group_id} value={g.group_id}>
                  {g.name} ({g.course_name})
                </option>
              ))}
            </select>

            <button
              onClick={loadGrpLeaderboard}
              className="p-1.5 text-stone-600 hover:bg-stone-100 rounded-lg border border-stone-200 cursor-pointer transition-colors"
              title="Yangilash"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingGrpLeaderboard ? 'animate-spin text-[#1B4332]' : ''}`} strokeWidth={1.5} />
            </button>
          </div>
        </div>

        {/* Guruh ma'lumotlari kartasi */}
        <div className="bg-white border border-stone-200/90 rounded-xl p-5 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[11px] font-medium text-stone-700 bg-stone-100 border border-stone-200 px-2 py-0.5 rounded">
                  {grp.course_name}
                </span>
                <span className="text-xs text-stone-400">•</span>
                <span className="text-xs font-mono text-stone-500">ID: #{grp.group_id}</span>
              </div>
              <h2 className="text-xl font-bold text-stone-900">{grp.name}</h2>
            </div>
            <span className="text-xs font-semibold font-mono text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded border border-emerald-200/60 self-start sm:self-auto">
              {grp.course_price.toLocaleString()} so'm/oy
            </span>
          </div>

          {/* 4 ta Statistika kartochkasi */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-3.5 bg-linear-to-br from-amber-50 to-amber-100/40 rounded-xl border border-amber-200/80 flex items-center justify-between shadow-2xs">
              <div>
                <span className="text-[11px] font-semibold text-amber-900/80 uppercase tracking-wider block mb-0.5">Guruh o'rtacha bali</span>
                <span className="text-lg sm:text-xl font-extrabold text-amber-950 font-mono">
                  {avgScore.toLocaleString()} ball
                </span>
              </div>
              <div className="w-10 h-10 rounded-xl bg-amber-100 border border-amber-300 flex items-center justify-center text-amber-700 shadow-2xs">
                <Trophy className="w-5 h-5 text-amber-600" />
              </div>
            </div>

            <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200/70 flex items-center justify-between shadow-2xs">
              <div>
                <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider block mb-0.5">Jami o'quvchilar</span>
                <span className="text-lg sm:text-xl font-bold text-stone-900 font-mono">
                  {grpLeaderboard.length} nafar
                </span>
              </div>
              <div className="w-10 h-10 rounded-xl bg-stone-200/70 flex items-center justify-center text-stone-700 shadow-2xs">
                <Users className="w-5 h-5" />
              </div>
            </div>

            <div className="p-3.5 bg-emerald-50/70 rounded-xl border border-emerald-200/70 flex items-center justify-between shadow-2xs">
              <div>
                <span className="text-[11px] font-semibold text-emerald-900/80 uppercase tracking-wider block mb-0.5">O'rtacha davomat</span>
                <span className="text-lg sm:text-xl font-bold text-emerald-950 font-mono">
                  {avgAtt}%
                </span>
              </div>
              <div className="w-10 h-10 rounded-xl bg-emerald-100 border border-emerald-200 flex items-center justify-center text-emerald-700 shadow-2xs">
                <CheckCircle2 className="w-5 h-5" />
              </div>
            </div>

            <div className="p-3.5 bg-amber-50/60 rounded-xl border border-amber-200/60 flex items-center justify-between shadow-2xs">
              <div className="min-w-0 pr-2">
                <span className="text-[11px] font-semibold text-amber-900/80 uppercase tracking-wider block mb-0.5">Guruh peshqadami</span>
                <span className="text-xs sm:text-sm font-bold text-amber-950 truncate block">
                  {top1 ? top1.student_name : 'Mavjud emas'}
                </span>
                {top1 && (
                  <span className="text-[11px] text-amber-700 font-mono font-semibold">
                    {top1.total_score} ball
                  </span>
                )}
              </div>
              <div className="w-10 h-10 rounded-xl bg-amber-100/90 border border-amber-200 flex items-center justify-center text-amber-600 shrink-0 shadow-2xs">
                <Crown className="w-5 h-5" />
              </div>
            </div>
          </div>

          {/* Dars jadvali, xona va o'qituvchi */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 border-t border-stone-100 text-xs text-stone-600">
            <div className="flex items-center gap-2 p-2.5 bg-stone-50/60 rounded-lg border border-stone-100">
              <Calendar className="w-4 h-4 text-stone-400 shrink-0" strokeWidth={1.5} />
              <div>
                <span className="text-[10px] text-stone-400 block">Dars kunlari:</span>
                <span className="font-semibold text-stone-800">{grp.days}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 p-2.5 bg-stone-50/60 rounded-lg border border-stone-100">
              <Clock className="w-4 h-4 text-stone-400 shrink-0" strokeWidth={1.5} />
              <div>
                <span className="text-[10px] text-stone-400 block">Dars vaqti:</span>
                <span className="font-semibold font-mono text-stone-900">{grp.time} (Xona: {grp.room})</span>
              </div>
            </div>

            <div className="flex items-center justify-between p-2.5 bg-stone-50/60 rounded-lg border border-stone-100">
              <div className="min-w-0">
                <span className="text-[10px] text-stone-400 block">O'qituvchi:</span>
                <span className="font-semibold text-stone-800 truncate block">{grp.teacher_name}</span>
              </div>
              {grp.teacher_phone && grp.teacher_phone !== '—' && (
                <a 
                  href={`tel:${grp.teacher_phone}`}
                  className="inline-flex items-center gap-1 px-2 py-0.5 bg-white text-stone-700 font-medium rounded border border-stone-200 text-xs hover:bg-stone-50"
                >
                  <Phone className="w-3 h-3 text-stone-400" />
                  <span>Aloqa</span>
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Sizning Shaxsiy Natijangiz Banneri */}
        {myItem && (
          <div className="bg-gradient-to-r from-emerald-900 via-[#1B4332] to-teal-900 rounded-xl p-4 sm:p-5 text-white shadow-xs border border-emerald-700/40 relative overflow-hidden">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-full bg-white/10 border-2 border-amber-400/80 flex items-center justify-center font-bold text-amber-300 text-base shadow-xs shrink-0 font-mono">
                  #{myRank}
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-amber-400/25 text-amber-300 px-2 py-0.5 rounded border border-amber-300/30 inline-flex items-center gap-1">
                      <Zap className="w-3 h-3 text-amber-300" />
                      Sizning O'rningiz
                    </span>
                    <span className="text-xs text-emerald-200/80 font-mono">
                      {grpLeaderboard.length} nafar o'quvchi orasida
                    </span>
                  </div>
                  <h4 className="text-base font-bold text-white">
                    {myItem.student_name}
                  </h4>
                  <div className="mt-1 flex items-center gap-2 text-xs text-emerald-100/80">
                    {myRank === 1 ? (
                      <span className="text-amber-300 font-semibold flex items-center gap-1">
                        <Crown className="w-3.5 h-3.5 text-amber-300" />
                        Tabriklaymiz, siz ushbu guruhda 1-o'rindasiz!
                      </span>
                    ) : (
                      <span className="flex items-center gap-1.5">
                        <Target className="w-3.5 h-3.5 text-amber-300" />
                        Keyingi #{myRank - 1}-o'ringa chiqish uchun yana <strong className="text-amber-300 font-mono font-bold">+{pointsToNext} ball</strong> kerak
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:gap-3 pt-3 md:pt-0 border-t md:border-t-0 border-white/10 shrink-0">
                <div className="px-3 py-2 bg-white/10 rounded-lg text-center border border-white/10 min-w-[90px]">
                  <span className="text-[10px] text-emerald-200/80 block">Davomat</span>
                  <span className="text-xs sm:text-sm font-bold text-white font-mono">{myItem.attendance_rate}%</span>
                  <span className="text-[9px] text-emerald-200/60 block">{myItem.attended_count} dars</span>
                </div>
                <div className="px-3 py-2 bg-white/10 rounded-lg text-center border border-white/10 min-w-[90px]">
                  <span className="text-[10px] text-emerald-200/80 block">To'plangan Ball</span>
                  <span className="text-xs sm:text-sm font-bold text-amber-300 font-mono">{myItem.total_score} ball</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Top 3 Peshqadamlar — 3D Shohsupa (Podium) */}
        {grpLeaderboard.length > 0 && (
          <div className="bg-white border border-stone-200/90 rounded-xl p-5 shadow-2xs">
            <div className="text-center mb-6">
              <span className="text-[10px] font-bold uppercase tracking-widest text-amber-600 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200/80">
                ⭐ Guruh Shohsupasi ⭐
              </span>
              <h3 className="text-base font-extrabold text-stone-900 mt-1.5">
                Top 3 Peshqadam O'quvchilar
              </h3>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:gap-4 items-end max-w-lg mx-auto pt-6">
              {/* 2-O'RIN */}
              <div className="flex flex-col items-center">
                {top2 ? (
                  <>
                    <div className="relative mb-2 flex flex-col items-center">
                      <div className="w-12 sm:w-14 h-12 sm:h-14 rounded-full bg-gradient-to-tr from-slate-200 to-slate-100 border-2 border-slate-300 flex items-center justify-center text-slate-700 font-bold text-sm shadow-xs ring-4 ring-slate-100">
                        {top2.student_name?.charAt(0).toUpperCase()}
                      </div>
                      <div className="absolute -bottom-2 bg-slate-500 text-white rounded-full p-1 shadow-xs border border-white">
                        <Medal className="w-3.5 h-3.5 text-slate-100" />
                      </div>
                    </div>
                    <span className="font-bold text-xs sm:text-sm text-stone-900 text-center truncate max-w-[95px] sm:max-w-[130px] block mt-1">
                      {top2.student_name}
                    </span>
                    <span className="text-[11px] font-mono font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-full mt-0.5 mb-2 border border-slate-200">
                      {top2.total_score} ball
                    </span>
                  </>
                ) : (
                  <div className="h-20 flex items-center text-xs text-stone-300">Bo'sh</div>
                )}
                <div className="w-full h-28 sm:h-36 bg-gradient-to-b from-slate-200 via-slate-300 to-slate-400 rounded-t-xl flex flex-col items-center justify-between py-3 shadow-sm border-t-2 border-slate-100">
                  <span className="text-3xl sm:text-4xl font-black text-slate-500/70 font-mono">2</span>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-700 bg-white/70 px-2 py-0.5 rounded shadow-2xs">
                    Kumush
                  </span>
                </div>
              </div>

              {/* 1-O'RIN */}
              <div className="flex flex-col items-center">
                {top1 ? (
                  <>
                    <div className="relative mb-2 flex flex-col items-center">
                      <div className="animate-bounce mb-1">
                        <Crown className="w-6 h-6 text-amber-500 fill-amber-400 drop-shadow-md" />
                      </div>
                      <div className="w-16 sm:w-18 h-16 sm:h-18 rounded-full bg-gradient-to-tr from-amber-400 via-yellow-300 to-amber-500 border-3 border-amber-300 flex items-center justify-center text-amber-950 font-extrabold text-lg sm:text-xl shadow-md ring-4 ring-amber-300/40">
                        {top1.student_name?.charAt(0).toUpperCase()}
                      </div>
                      <div className="absolute -bottom-2 bg-amber-500 text-white rounded-full p-1.5 shadow-md border-2 border-white">
                        <Trophy className="w-4 h-4 text-white" />
                      </div>
                    </div>
                    <span className="font-extrabold text-xs sm:text-base text-stone-900 text-center truncate max-w-[110px] sm:max-w-[150px] block mt-1">
                      {top1.student_name}
                    </span>
                    <span className="text-xs sm:text-sm font-mono font-extrabold text-amber-900 bg-amber-100 px-3 py-0.5 rounded-full mt-0.5 mb-2 border border-amber-300 shadow-2xs flex items-center gap-1">
                      <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                      {top1.total_score} ball
                    </span>
                  </>
                ) : (
                  <div className="h-20 flex items-center text-xs text-stone-300">Bo'sh</div>
                )}
                <div className="w-full h-38 sm:h-48 bg-gradient-to-b from-amber-300 via-amber-400 to-amber-500 rounded-t-xl flex flex-col items-center justify-between py-3 shadow-md border-t-2 border-amber-200">
                  <span className="text-4xl sm:text-5xl font-black text-amber-800/60 font-mono">1</span>
                  <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider text-amber-950 bg-white/80 px-2.5 py-0.5 rounded shadow-xs flex items-center gap-1">
                    <Award className="w-3 h-3 text-amber-700" />
                    Peshqadam
                  </span>
                </div>
              </div>

              {/* 3-O'RIN */}
              <div className="flex flex-col items-center">
                {top3 ? (
                  <>
                    <div className="relative mb-2 flex flex-col items-center">
                      <div className="w-12 sm:w-14 h-12 sm:h-14 rounded-full bg-gradient-to-tr from-amber-700/30 to-orange-200 border-2 border-amber-700/60 flex items-center justify-center text-amber-900 font-bold text-sm shadow-xs ring-4 ring-orange-100">
                        {top3.student_name?.charAt(0).toUpperCase()}
                      </div>
                      <div className="absolute -bottom-2 bg-amber-800 text-white rounded-full p-1 shadow-xs border border-white">
                        <Medal className="w-3.5 h-3.5 text-amber-200" />
                      </div>
                    </div>
                    <span className="font-bold text-xs sm:text-sm text-stone-900 text-center truncate max-w-[95px] sm:max-w-[130px] block mt-1">
                      {top3.student_name}
                    </span>
                    <span className="text-[11px] font-mono font-bold text-amber-900 bg-amber-50 px-2 py-0.5 rounded-full mt-0.5 mb-2 border border-amber-200">
                      {top3.total_score} ball
                    </span>
                  </>
                ) : (
                  <div className="h-20 flex items-center text-xs text-stone-300">Bo'sh</div>
                )}
                <div className="w-full h-20 sm:h-28 bg-gradient-to-b from-orange-200 via-amber-200 to-amber-300 rounded-t-xl flex flex-col items-center justify-between py-3 shadow-sm border-t-2 border-orange-100">
                  <span className="text-2xl sm:text-3xl font-black text-amber-800/50 font-mono">3</span>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-900 bg-white/70 px-2 py-0.5 rounded shadow-2xs">
                    Bronza
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* To'liq Reyting Ro'yxati */}
        <div className="bg-white border border-stone-200/90 rounded-xl shadow-2xs overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-stone-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h4 className="text-xs font-bold text-stone-900 uppercase tracking-wider flex items-center gap-2">
                <Users className="w-4 h-4 text-[#1B4332]" />
                <span>Guruh O'quvchilari To'liq Reytingi</span>
              </h4>
              <p className="text-xs text-stone-400 mt-0.5">
                Davomat va o'qituvchi baholari asosida tartiblangan
              </p>
            </div>
            <span className="text-xs font-mono font-semibold text-stone-600 bg-stone-100 px-3 py-1 rounded-md self-start sm:self-auto">
              Jami: {grpLeaderboard.length} nafar o'quvchi
            </span>
          </div>

          {loadingGrpLeaderboard ? (
            <div className="py-16 text-center text-xs text-stone-400">
              <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-[#1B4332]" />
              Reyting ma'lumotlari hisoblanmoqda...
            </div>
          ) : grpLeaderboard.length === 0 ? (
            <div className="py-16 text-center text-xs text-stone-400">
              Ushbu guruh bo'yicha o'quvchilar topilmadi
            </div>
          ) : (
            <div className="divide-y divide-stone-100">
              {grpLeaderboard.map((st) => {
                const isMe = st.student_id === currentStudent?.id;
                const isTop1 = st.rank === 1;
                const isTop2 = st.rank === 2;
                const isTop3 = st.rank === 3;

                return (
                  <div 
                    key={st.student_id}
                    className={`p-3.5 sm:p-4 flex items-center justify-between gap-3 transition-colors ${
                      isMe 
                        ? 'bg-emerald-50/70 border-l-4 border-l-[#1B4332] shadow-2xs' 
                        : 'hover:bg-stone-50/70'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="shrink-0 w-8 h-8 flex items-center justify-center">
                        {isTop1 ? (
                          <div className="w-8 h-8 rounded-full bg-amber-100 border border-amber-300 flex items-center justify-center shadow-xs">
                            <Trophy className="w-4 h-4 text-amber-600" />
                          </div>
                        ) : isTop2 ? (
                          <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-300 flex items-center justify-center shadow-xs">
                            <Medal className="w-4 h-4 text-slate-600" />
                          </div>
                        ) : isTop3 ? (
                          <div className="w-8 h-8 rounded-full bg-orange-100 border border-orange-300 flex items-center justify-center shadow-xs">
                            <Medal className="w-4 h-4 text-orange-700" />
                          </div>
                        ) : (
                          <span className="w-7 h-7 rounded-full bg-stone-100 text-stone-600 font-mono font-bold text-xs flex items-center justify-center">
                            #{st.rank}
                          </span>
                        )}
                      </div>

                      <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full font-bold text-xs sm:text-sm flex items-center justify-center shrink-0 border ${
                        isMe
                          ? 'bg-[#1B4332] text-white border-emerald-700 shadow-xs'
                          : 'bg-stone-100 text-stone-700 border-stone-200'
                      }`}>
                        {st.student_name?.charAt(0).toUpperCase()}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-xs sm:text-sm text-stone-900 truncate">
                            {st.student_name}
                          </span>
                          {isMe && (
                            <span className="text-[10px] bg-[#1B4332] text-white px-2 py-0.2 rounded-full font-semibold font-mono">
                              Siz
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-0.5 text-[11px] text-stone-500">
                          <span>{st.group_name || grp.name}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 sm:gap-6 shrink-0">
                      {st.avg_grade !== undefined && (
                        <div className="hidden sm:flex flex-col items-end min-w-[70px]">
                          <span className="text-xs font-mono font-bold text-stone-800">
                            {st.avg_grade}
                          </span>
                          <span className="text-[10px] text-stone-400 font-normal">
                            o'rtacha baho
                          </span>
                        </div>
                      )}

                      <div className="hidden sm:flex flex-col items-end min-w-[110px]">
                        <div className="flex items-center gap-1.5 text-xs font-mono font-semibold text-stone-700">
                          <span>{st.attendance_rate}%</span>
                          <span className="text-[10px] text-stone-400 font-normal">({st.attended_count}/{st.total_lessons} dars)</span>
                        </div>
                        <div className="w-24 h-1.5 bg-stone-100 rounded-full overflow-hidden mt-1">
                          <div 
                            className={`h-full rounded-full ${
                              st.attendance_rate >= 80 ? 'bg-emerald-500' :
                              st.attendance_rate >= 50 ? 'bg-amber-500' : 'bg-rose-500'
                            }`}
                            style={{ width: `${Math.min(100, Math.max(0, st.attendance_rate))}%` }}
                          />
                        </div>
                      </div>

                      <div className="text-right">
                        <span className="px-2.5 sm:px-3 py-1 bg-amber-50 border border-amber-200/80 text-amber-900 rounded-lg text-xs sm:text-sm font-extrabold font-mono inline-flex items-center gap-1 shadow-2xs">
                          <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                          <span>{st.total_score}</span>
                          <span className="text-[10px] font-normal text-amber-700 hidden sm:inline">ball</span>
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Ballar qanday hisoblanadi yo'riqnomasi */}
        <div className="bg-[#FAF9F6] border border-stone-200/80 rounded-xl p-4 sm:p-5">
          <div className="flex items-center gap-2 mb-3">
            <span className="p-1 rounded-md bg-stone-200/60 text-stone-700">
              <Info className="w-4 h-4" />
            </span>
            <h4 className="text-xs font-bold text-stone-900 uppercase tracking-wider">
              Reyting va ballar qanday hisoblanadi?
            </h4>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="p-3 bg-white rounded-lg border border-stone-200/60">
              <div className="flex items-center gap-2 font-semibold text-emerald-800 mb-1">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Dars Davomati</span>
              </div>
              <p className="text-[11px] text-stone-500 leading-relaxed">
                Darsga qatnashishingiz davomat foizida (<strong className="text-stone-800 font-mono">%</strong>) va hisobotlarda hisoblanadi.
              </p>
            </div>

            <div className="p-3 bg-white rounded-lg border border-stone-200/60">
              <div className="flex items-center gap-2 font-semibold text-blue-800 mb-1">
                <Zap className="w-4 h-4 text-blue-600 shrink-0" />
                <span>Darsdagi Faollik</span>
              </div>
              <p className="text-[11px] text-stone-500 leading-relaxed">
                Darsdagi faol javoblar uchun <strong className="text-stone-800 font-mono">+5 - +15 ball</strong>.
              </p>
            </div>

            <div className="p-3 bg-white rounded-lg border border-stone-200/60">
              <div className="flex items-center gap-2 font-semibold text-purple-800 mb-1">
                <Award className="w-4 h-4 text-purple-600 shrink-0" />
                <span>Uy Vazifasi</span>
              </div>
              <p className="text-[11px] text-stone-500 leading-relaxed">
                To'liq bajarilgan amaliy vazifalar uchun <strong className="text-stone-800 font-mono">+10 - +20 ball</strong>.
              </p>
            </div>

            <div className="p-3 bg-white rounded-lg border border-stone-200/60">
              <div className="flex items-center gap-2 font-semibold text-amber-800 mb-1">
                <Trophy className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Imtihon & Testlar</span>
              </div>
              <p className="text-[11px] text-stone-500 leading-relaxed">
                Oylik test va oraliq imtihonlar uchun <strong className="text-stone-800 font-mono">+20 - +50 ball</strong>.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 4. ATTENDANCE VIEW (/attendance)
  const renderAttendance = () => (
    <div className="space-y-4">
      <div className="bg-white rounded-lg border border-stone-200/90 p-5 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100">
          <div>
            <h3 className="text-sm font-semibold text-stone-900">Mening Davomatim</h3>
            <p className="text-xs text-stone-500">Barcha guruhlar bo'yicha to'liq dars ishtiroki</p>
          </div>

          {groupsList.length > 1 && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-stone-400">Guruh:</span>
              <select
                value={selectedAttendanceGroup}
                onChange={(e) => setSelectedAttendanceGroup(e.target.value)}
                className="px-2.5 py-1 bg-white border border-stone-200 rounded text-xs font-medium text-stone-800 focus:outline-none focus:border-[#1B4332]"
              >
                <option value="all">Barcha guruhlar</option>
                {groupsList.map(g => (
                  <option key={g.group_id} value={g.group_id}>{g.name}</option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* 3 ta Mini Ko'rsatkich */}
        <div className="grid grid-cols-3 gap-3">
          <div className="p-3 bg-emerald-50/60 rounded border border-emerald-200/60 text-center">
            <span className="text-[10px] text-emerald-800 font-medium block mb-0.5">Qatnashgan</span>
            <span className="text-base font-semibold text-emerald-800 font-mono">{stats.attendedLessons} ta</span>
          </div>
          <div className="p-3 bg-rose-50/60 rounded border border-rose-200/60 text-center">
            <span className="text-[10px] text-rose-800 font-medium block mb-0.5">Qatnashmagan</span>
            <span className="text-base font-semibold text-rose-800 font-mono">{stats.missedLessons} ta</span>
          </div>
          <div className="p-3 bg-amber-50/60 rounded border border-amber-200/60 text-center">
            <span className="text-[10px] text-amber-800 font-medium block mb-0.5">Sababli</span>
            <span className="text-base font-semibold text-amber-800 font-mono">{stats.excusedLessons} ta</span>
          </div>
        </div>

        {/* Davomat jadvali */}
        {filteredAttendance.length === 0 ? (
          <div className="py-12 text-center text-xs text-stone-400 bg-stone-50/50 rounded border border-dashed border-stone-200">
            Hozircha davomat yozuvlari topilmadi
          </div>
        ) : (
          <div className="border border-stone-200/80 rounded-md overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[500px]">
              <thead className="bg-stone-50/60 text-stone-500 font-medium uppercase tracking-wider border-b border-stone-200/80">
                <tr>
                  <th className="px-4 py-2.5">Sana</th>
                  <th className="px-4 py-2.5">Guruh</th>
                  <th className="px-4 py-2.5 text-center">Holat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-stone-700">
                {filteredAttendance.map((att) => {
                  const statusMap = {
                    keldi: { label: 'Keldi', bg: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
                    kelmadi: { label: 'Kelmadi', bg: 'bg-rose-50 text-rose-700 border-rose-200' },
                    sababli: { label: 'Sababli', bg: 'bg-amber-50 text-amber-700 border-amber-200' }
                  };
                  const s = statusMap[att.status] || statusMap.keldi;

                  return (
                    <tr key={att.id} className="hover:bg-stone-50/60 transition-colors">
                      <td className="px-4 py-2.5 font-mono text-stone-800">{att.date}</td>
                      <td className="px-4 py-2.5 font-medium text-stone-900">{att.group_name}</td>
                      <td className="px-4 py-2.5 text-center">
                        <span className={`inline-block px-2.5 py-0.5 text-[11px] font-medium rounded border ${s.bg}`}>
                          {s.label}
                        </span>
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

  // 5. PAYMENTS VIEW (/payments)
  const renderPayments = () => (
    <div className="space-y-4">
      {/* Balans kartasi */}
      <div className="bg-white rounded-lg border border-stone-200/90 p-5 shadow-2xs space-y-3">
        <div className="flex items-center justify-between pb-3 border-b border-stone-100">
          <div>
            <span className="text-[10px] font-medium text-stone-400 uppercase tracking-wider block">
              Joriy Oy Balansi ({stats.currentMonth})
            </span>
            <p className={`text-xl font-bold font-mono mt-0.5 ${
              stats.currentMonthBalance < 0 ? 'text-rose-600' : 'text-emerald-700'
            }`}>
              {stats.currentMonthBalance.toLocaleString()} so'm
            </p>
          </div>

          <span className={`text-xs px-2.5 py-1 rounded font-medium border ${
            stats.currentMonthBalance < 0
              ? 'bg-rose-50 text-rose-700 border-rose-200'
              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
          }`}>
            {stats.currentMonthBalance < 0 ? "Qarzdorlik mavjud" : "To'langan"}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs pt-1">
          <div className="p-2.5 bg-stone-50 rounded border border-stone-200/60">
            <span className="text-stone-400 block text-[10px] mb-0.5">Oylik hisoblangan to'lov</span>
            <span className="font-semibold text-stone-900 font-mono">
              {stats.totalMonthlyCost.toLocaleString()} so'm
            </span>
          </div>
          <div className="p-2.5 bg-stone-50 rounded border border-stone-200/60">
            <span className="text-stone-400 block text-[10px] mb-0.5">Bu oy to'langan summa</span>
            <span className="font-semibold text-emerald-700 font-mono">
              {stats.currentMonthPayments.toLocaleString()} so'm
            </span>
          </div>
        </div>
      </div>

      {/* To'lovlar tarixi jadvali */}
      <div className="bg-white rounded-lg border border-stone-200/90 p-5 shadow-2xs space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-stone-100">
          <div>
            <h3 className="text-sm font-semibold text-stone-900">To'lovlar Tarixi</h3>
            <p className="text-xs text-stone-500">Kvitansiyalar va qilingan to'lovlar</p>
          </div>
          <span className="text-xs font-mono text-stone-500 bg-stone-100 px-2 py-0.5 rounded">
            {paymentsList.length} ta kvitansiya
          </span>
        </div>

        {paymentsList.length === 0 ? (
          <div className="py-12 text-center text-xs text-stone-400 bg-stone-50/50 rounded border border-dashed border-stone-200">
            Hozircha to'lovlar yozuvlari topilmadi
          </div>
        ) : (
          <div className="border border-stone-200/80 rounded-md overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[550px]">
              <thead className="bg-stone-50/60 text-stone-500 font-medium uppercase tracking-wider border-b border-stone-200/80">
                <tr>
                  <th className="px-4 py-2.5">Sana</th>
                  <th className="px-4 py-2.5">To'lov Turi</th>
                  <th className="px-4 py-2.5">Guruh / Izoh</th>
                  <th className="px-4 py-2.5 text-right">Summa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-stone-700">
                {paymentsList.map((p) => (
                  <tr key={p.id} className="hover:bg-stone-50/60 transition-colors">
                    <td className="px-4 py-2.5 font-mono text-stone-800">{p.date}</td>
                    <td className="px-4 py-2.5 font-medium text-stone-900">{p.type}</td>
                    <td className="px-4 py-2.5 text-stone-500">{p.group_name || p.notes || '—'}</td>
                    <td className="px-4 py-2.5 text-right font-semibold font-mono text-emerald-700">
                      +{p.amount.toLocaleString()} so'm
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

  // 6. PROFILE VIEW (/profile)
  const renderProfile = () => (
    <div className="space-y-4 max-w-2xl">
      <div className="bg-white rounded-lg border border-stone-200/90 p-5 shadow-2xs space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-stone-100">
          <div className="w-10 h-10 rounded-full bg-[#1B4332] text-white flex items-center justify-center font-semibold text-sm shadow-xs">
            {currentStudent.name?.charAt(0).toUpperCase()}
          </div>
          <div>
            <h3 className="text-sm font-semibold text-stone-900">{currentStudent.name}</h3>
            <p className="text-xs text-stone-400 font-mono">ID: #{currentStudent.id} • Faol o'quvchi</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3 bg-stone-50 rounded border border-stone-200/60 flex items-start gap-2.5">
            <Phone className="w-3.5 h-3.5 text-stone-400 shrink-0 mt-0.5" />
            <div>
              <span className="text-stone-400 block text-[10px] mb-0.5">Telefon raqam</span>
              <span className="font-mono font-medium text-stone-900">{currentStudent.phone}</span>
            </div>
          </div>

          <div className="p-3 bg-stone-50 rounded border border-stone-200/60 flex items-start gap-2.5">
            <Users className="w-3.5 h-3.5 text-stone-400 shrink-0 mt-0.5" />
            <div>
              <span className="text-stone-400 block text-[10px] mb-0.5">Ota-ona telefoni</span>
              <span className="font-mono font-medium text-stone-900">
                {currentStudent.parent_phone || '—'}
              </span>
            </div>
          </div>

          <div className="p-3 bg-stone-50 rounded border border-stone-200/60 flex items-start gap-2.5">
            <Key className="w-3.5 h-3.5 text-stone-400 shrink-0 mt-0.5" />
            <div>
              <span className="text-stone-400 block text-[10px] mb-0.5">Login</span>
              <span className="font-mono font-medium text-emerald-800">
                {currentStudent.login || currentStudent.phone}
              </span>
            </div>
          </div>

          <div className="p-3 bg-stone-50 rounded border border-stone-200/60 flex items-start gap-2.5">
            <Layers className="w-3.5 h-3.5 text-stone-400 shrink-0 mt-0.5" />
            <div>
              <span className="text-stone-400 block text-[10px] mb-0.5">Guruhlar soni</span>
              <span className="font-semibold text-stone-900">{groupsList.length} ta guruh</span>
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-stone-100 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-stone-800">Shaxsiy parol</p>
            <span className="text-[10px] text-stone-400">Xavfsizlik uchun parolni yangilab turing</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setIsForcedPassword(false);
              setIsPasswordModalOpen(true);
            }}
            className="px-3 py-1.5 bg-white border border-stone-200 text-stone-700 font-medium text-xs rounded hover:bg-stone-50 cursor-pointer"
          >
            Parolni yangilash
          </button>
        </div>

        <div className="pt-2 border-t border-stone-100 flex items-center justify-between text-xs">
          <span className="text-stone-400 text-[11px]">Sessiya muddati: 2 kun</span>
          <button
            onClick={handleLogout}
            className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-medium rounded border border-rose-200 transition-colors cursor-pointer"
          >
            Chiqish
          </button>
        </div>
      </div>
    </div>
  );

  function StudentLeaderboardRedirect() {
    const { groupId } = useParams();
    return <Navigate to={groupId ? `/groups/${groupId}` : '/groups'} replace />;
  }

  return (
    <div className="flex h-screen bg-[#FAF9F6] font-sans overflow-hidden text-stone-900">
      {/* 1. Yon panel (Sidebar) */}
      <Sidebar stats={stats} />

      {/* 2. Asosiy Kontent hududi */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Navbar
          pageTitle={getPageTitle()}
          student={currentStudent}
          onLogout={handleLogout}
          onOpenChangePassword={() => {
            setIsForcedPassword(false);
            setIsPasswordModalOpen(true);
          }}
        />

        <main className="flex-1 overflow-y-auto p-3.5 sm:p-6 pb-20 md:pb-6">
          <div className="max-w-5xl w-full mx-auto space-y-5">
            {loadingData ? (
              <div className="py-24 text-center space-y-2">
                <RefreshCw className="w-5 h-5 text-[#1B4332] animate-spin mx-auto" />
                <p className="text-xs text-stone-400">Ma'lumotlar yuklanmoqda...</p>
              </div>
            ) : (
              <Routes>
                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                <Route path="/dashboard" element={renderDashboard()} />
                <Route path="/groups" element={renderGroups()} />
                <Route path="/groups/:groupId" element={<StudentGroupDetailRoute />} />
                <Route path="/attendance" element={renderAttendance()} />
                <Route path="/payments" element={renderPayments()} />
                <Route path="/profile" element={renderProfile()} />
                <Route path="/leaderboard" element={<Navigate to="/groups" replace />} />
                <Route path="/leaderboard/:groupId" element={<StudentLeaderboardRedirect />} />
                <Route path="*" element={<Navigate to="/dashboard" replace />} />
              </Routes>
            )}
          </div>
        </main>
      </div>

      {/* 3. Mobil pastki menyu (Bottom Navigation) */}
      <BottomNav stats={stats} />

      {/* 4. Parol o'zgartirish modali */}
      <ChangePasswordModal
        isOpen={isPasswordModalOpen}
        onClose={() => setIsPasswordModalOpen(false)}
        studentId={currentStudent.id}
        isForced={isForcedPassword}
        onSuccess={handlePasswordSuccess}
      />
    </div>
  );
}