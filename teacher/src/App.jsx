import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { 
  GraduationCap, 
  Layers, 
  Users, 
  Clock, 
  Calendar, 
  BookOpen, 
  LogOut, 
  ArrowRight,
  ArrowLeft,
  ClipboardCheck,
  Lock,
  User,
  Key,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  Search,
  RefreshCw,
  Check,
  X,
  Phone,
  DoorOpen,
  Award,
  Trophy,
  Medal,
  Crown,
  Star,
  Plus,
  Info,
  Zap,
  Target
} from 'lucide-react';
import { 
  supabase, 
  fetchTeacherGroupsWithStudents,
  fetchGroupLeaderboard,
  saveStudentGrade,
  getLocalDateString
} from './lib/supabase';
import { isSessionExpired, touchSession, clearSession, setupSessionHeartbeat, saveCredentialToBrowser } from './lib/session';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import Modal from './components/Modal';

const STORAGE_KEY = 'teacher_session_last_active';

/**
 * Guruh dars kunini bugungi kunga to'g'ri moslashtirish yordamchisi
 * "Du-Chor-Jum", "Dush", "Toq", "Juft", "Har kuni" kabi barcha formatlarni qamrab oladi
 */
function isGroupOnDay(daysStr, dayName) {
  if (!daysStr) return false;
  const d = daysStr.toLowerCase();
  if (d.includes('har kun')) return true;
  if (dayName === 'Dushanba') return d.includes('toq') || d.includes('du') || d.includes('mon');
  if (dayName === 'Seshanba') return d.includes('juft') || d.includes('se') || d.includes('tue');
  if (dayName === 'Chorshanba') return d.includes('toq') || d.includes('chor') || d.includes('wed');
  if (dayName === 'Payshanba') return d.includes('juft') || d.includes('pay') || d.includes('thu');
  if (dayName === 'Juma') return d.includes('toq') || d.includes('jum') || d.includes('fri');
  if (dayName === 'Shanba') return d.includes('juft') || d.includes('shan') || d.includes('sat');
  if (dayName === 'Yakshanba') return d.includes('yak') || d.includes('sun');
  return false;
}

// --------------------------------------------------------------------------
// 1. GURUH BATAfSIL VA REYTING SAHIFASI (/groups/:groupId)
// --------------------------------------------------------------------------
function GroupDetailRoute({ groupsList, loading, onScoreUpdated }) {
  const { groupId } = useParams();
  const navigate = useNavigate();
  const numId = Number(groupId);

  const group = groupsList.find(g => g.id === numId);

  const [leaderboardList, setLeaderboardList] = useState([]);
  const [loadingLeaderboard, setLoadingLeaderboard] = useState(false);
  const [gradingModalStudent, setGradingModalStudent] = useState(null);
  const [gradeScore, setGradeScore] = useState('10');
  const [gradeType, setGradeType] = useState('dars');
  const [gradeComment, setGradeComment] = useState('');
  const [savingGrade, setSavingGrade] = useState(false);
  const [gradeSuccess, setGradeSuccess] = useState('');
  const [gradeError, setGradeError] = useState('');

  const loadLeaderboardForGroup = async (gId) => {
    if (!gId) return;
    try {
      setLoadingLeaderboard(true);
      const board = await fetchGroupLeaderboard(gId);
      setLeaderboardList(board || []);
    } catch (err) {
      console.error('loadLeaderboardForGroup error:', err);
    } finally {
      setLoadingLeaderboard(false);
    }
  };

  useEffect(() => {
    if (groupId) {
      loadLeaderboardForGroup(numId);
    }
  }, [groupId]);

  const handleSaveGrade = async (e) => {
    if (e) e.preventDefault();
    if (!gradingModalStudent) return;
    const targetGroupId = gradingModalStudent.group_id || numId;
    if (!targetGroupId) return;

    try {
      setSavingGrade(true);
      setGradeError('');
      await saveStudentGrade({
        studentId: gradingModalStudent.student_id || gradingModalStudent.id,
        groupId: targetGroupId,
        score: Number(gradeScore),
        type: gradeType,
        comment: gradeComment
      });

      setGradeSuccess(`${gradingModalStudent.student_name || gradingModalStudent.name}ga ${gradeScore} ball qo'shildi!`);
      setGradingModalStudent(null);
      setGradeScore('10');
      setGradeComment('');
      loadLeaderboardForGroup(targetGroupId);
      if (onScoreUpdated) onScoreUpdated();
      setTimeout(() => setGradeSuccess(''), 4000);
    } catch (err) {
      setGradeError(err.message || 'Ball saqlashda xatolik');
    } finally {
      setSavingGrade(false);
    }
  };

  if (loading && !group) {
    return (
      <div className="bg-white border border-stone-200/90 rounded-xl p-12 text-center text-xs text-stone-400">
        <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-[#1B4332]" />
        Guruh ma'lumotlari yuklanmoqda...
      </div>
    );
  }

  if (!group) {
    return (
      <div className="bg-white border border-stone-200/90 rounded-xl p-8 text-center space-y-3">
        <p className="text-sm font-semibold text-stone-800">Bunday guruh topilmadi yoki sizga biriktirilmagan</p>
        <button
          onClick={() => navigate('/groups')}
          className="px-3.5 py-1.5 bg-[#1B4332] text-white rounded-md text-xs font-medium cursor-pointer"
        >
          Barcha guruhlar ro'yxatiga qaytish
        </button>
      </div>
    );
  }

  const totalStudentsInGrp = leaderboardList.length || (group.students ? group.students.length : 0);
  const avgAtt = totalStudentsInGrp > 0 
    ? Math.round(leaderboardList.reduce((acc, s) => acc + Number(s.attendance_rate || 0), 0) / totalStudentsInGrp)
    : 100;
  const topStudent = leaderboardList[0];
  const groupTotalPoints = leaderboardList.length > 0
    ? leaderboardList.reduce((sum, s) => sum + Number(s.total_score || 0), 0)
    : (group.total_score || 0);
  const avgScore = totalStudentsInGrp > 0 ? Math.round(groupTotalPoints / totalStudentsInGrp) : 0;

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
            value={group.id}
            onChange={(e) => navigate(`/groups/${e.target.value}`)}
            className="px-3 py-1.5 bg-stone-50 border border-stone-200 rounded-lg text-xs font-semibold text-stone-900 focus:outline-none focus:border-[#1B4332]"
          >
            {groupsList.map(g => (
              <option key={g.id} value={g.id}>
                {g.name} ({g.course_name})
              </option>
            ))}
          </select>

          <button
            onClick={() => loadLeaderboardForGroup(group.id)}
            className="p-1.5 text-stone-600 hover:bg-stone-100 rounded-lg border border-stone-200 cursor-pointer transition-colors"
            title="Yangilash"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingLeaderboard ? 'animate-spin text-[#1B4332]' : ''}`} strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* Guruh haqidagi batafsil ma'lumotlar kartasi */}
      <div className="bg-white border border-stone-200/90 rounded-xl p-5 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-stone-100">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-stone-700 bg-stone-100 border border-stone-200 px-2.5 py-0.5 rounded-md">
                {group.course_name}
              </span>
              <span className="text-xs text-stone-400">•</span>
              <span className="text-xs font-mono text-stone-500">
                ID: #{group.id}
              </span>
            </div>
            <h2 className="text-xl font-bold text-stone-900 mt-1.5">{group.name}</h2>
          </div>
        </div>

        {/* 4 ta Asosiy ko'rsatkich kartochkalari (Stats Bar) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {/* 1. Guruh o'rtacha bali */}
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

          {/* 2. Jami o'quvchilar */}
          <div className="p-3.5 bg-stone-50 rounded-xl border border-stone-200/70 flex items-center justify-between shadow-2xs">
            <div>
              <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider block mb-0.5">Jami o'quvchilar</span>
              <span className="text-lg sm:text-xl font-bold text-stone-900 font-mono">
                {totalStudentsInGrp} nafar
              </span>
            </div>
            <div className="w-10 h-10 rounded-xl bg-stone-200/70 flex items-center justify-center text-stone-700 shadow-2xs">
              <Users className="w-5 h-5" />
            </div>
          </div>

          {/* 3. O'rtacha davomat */}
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

          {/* 4. Guruh peshqadami */}
          <div className="p-3.5 bg-amber-50/60 rounded-xl border border-amber-200/60 flex items-center justify-between shadow-2xs">
            <div className="min-w-0 pr-2">
              <span className="text-[11px] font-semibold text-amber-900/80 uppercase tracking-wider block mb-0.5">Guruh peshqadami</span>
              <span className="text-xs sm:text-sm font-bold text-amber-950 truncate block">
                {topStudent ? topStudent.student_name : 'Mavjud emas'}
              </span>
              {topStudent && (
                <span className="text-[11px] text-amber-700 font-mono font-semibold">
                  {topStudent.total_score} ball
                </span>
              )}
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-100/90 border border-amber-200 flex items-center justify-center text-amber-600 shrink-0 shadow-2xs">
              <Crown className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Dars jadvali va xona ma'lumotlari */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 border-t border-stone-100 text-xs text-stone-600">
          <div className="flex items-center gap-2 p-2.5 bg-stone-50/60 rounded-lg border border-stone-100">
            <Calendar className="w-4 h-4 text-stone-400 shrink-0" strokeWidth={1.5} />
            <div>
              <span className="text-[10px] text-stone-400 block">Dars kunlari:</span>
              <span className="font-semibold text-stone-800">{group.days}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 p-2.5 bg-stone-50/60 rounded-lg border border-stone-100">
            <Clock className="w-4 h-4 text-stone-400 shrink-0" strokeWidth={1.5} />
            <div>
              <span className="text-[10px] text-stone-400 block">Dars vaqti:</span>
              <span className="font-semibold font-mono text-stone-900">{group.time}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 p-2.5 bg-stone-50/60 rounded-lg border border-stone-100">
            <DoorOpen className="w-4 h-4 text-stone-400 shrink-0" strokeWidth={1.5} />
            <div>
              <span className="text-[10px] text-stone-400 block">Dars xonasi:</span>
              <span className="font-semibold text-stone-800">{group.room}</span>
            </div>
          </div>
        </div>
      </div>

      {/* GURUH REYTINGI VA BALLAR BO'LIMI */}
      <div className="bg-white border border-stone-200/90 rounded-xl p-5 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-amber-500/10 text-amber-600 border border-amber-500/20 inline-flex shadow-2xs">
              <Trophy className="w-5 h-5 text-amber-600" />
            </span>
            <div>
              <h3 className="text-base font-bold text-stone-900">Guruh Reytingi va Baholash Jurnali</h3>
              <p className="text-xs text-stone-500">
                O'quvchilarning umumiy ballari, davomati va tezkor ball qo'yish
              </p>
            </div>
          </div>

          <button
            onClick={() => loadLeaderboardForGroup(group.id)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-stone-50 hover:bg-stone-100 border border-stone-200 text-stone-700 text-xs font-semibold rounded-lg transition-colors cursor-pointer self-start sm:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingLeaderboard ? 'animate-spin text-[#1B4332]' : ''}`} />
            <span>Reytingni Yangilash</span>
          </button>
        </div>

        {/* Bildirishnomalar */}
        {gradeSuccess && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-semibold">{gradeSuccess}</span>
          </div>
        )}

        {/* O'quvchilar reyting ro'yxati */}
        {loadingLeaderboard ? (
          <div className="py-16 text-center text-xs text-stone-400">
            <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-[#1B4332]" />
            Reyting hisoblanmoqda...
          </div>
        ) : leaderboardList.length === 0 ? (
          <div className="py-16 text-center text-stone-400 text-xs bg-stone-50/50 rounded-xl border border-dashed border-stone-200">
            Tanlangan guruhda faol o'quvchilar topilmadi
          </div>
        ) : (
          <div className="border border-stone-200/80 rounded-xl overflow-hidden divide-y divide-stone-100">
            {leaderboardList.map((st) => {
              const isTop1 = st.rank === 1;
              const isTop2 = st.rank === 2;
              const isTop3 = st.rank === 3;

              return (
                <div 
                  key={st.student_id}
                  className="p-3.5 sm:p-4 flex items-center justify-between gap-3 hover:bg-stone-50/70 transition-colors"
                >
                  {/* Chap: O'rin + Avatar + Ism */}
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

                    <div className="w-9 h-9 rounded-full bg-stone-100 text-stone-700 font-bold text-xs flex items-center justify-center shrink-0 border border-stone-200">
                      {st.student_name?.charAt(0).toUpperCase()}
                    </div>

                    <div className="min-w-0">
                      <span className="font-bold text-xs sm:text-sm text-stone-900 block truncate">
                        {st.student_name}
                      </span>
                      <span className="text-[11px] text-stone-400 font-mono">{st.phone}</span>
                    </div>
                  </div>

                  {/* O'ng: Davomat + Ball + Ball qo'yish tugmasi */}
                  <div className="flex items-center gap-3 sm:gap-6 shrink-0">
                    {/* Davomat indikatori */}
                    <div className="hidden sm:flex flex-col items-end min-w-[100px]">
                      <div className="flex items-center gap-1.5 text-xs font-mono font-semibold text-stone-700">
                        <span>{st.attendance_rate}%</span>
                        <span className="text-[10px] text-stone-400 font-normal">({st.attended_count}/{st.total_lessons} dars)</span>
                      </div>
                      <div className="w-20 h-1.5 bg-stone-100 rounded-full overflow-hidden mt-1">
                        <div 
                          className={`h-full rounded-full ${
                            st.attendance_rate >= 80 ? 'bg-emerald-500' :
                            st.attendance_rate >= 50 ? 'bg-amber-500' : 'bg-rose-500'
                          }`}
                          style={{ width: `${Math.min(100, Math.max(0, st.attendance_rate))}%` }}
                        />
                      </div>
                    </div>

                    {/* O'rtacha baho */}
                    {st.avg_grade !== undefined && st.avg_grade > 0 && (
                      <div className="hidden md:flex flex-col items-end">
                        <span className="text-[10px] text-stone-400">O'rtacha baho:</span>
                        <span className="text-xs font-mono font-bold text-stone-800">{st.avg_grade} ball</span>
                      </div>
                    )}

                    {/* Jami ball */}
                    <div className="text-right">
                      <span className="px-2.5 py-1 bg-amber-50 border border-amber-200/80 text-amber-900 rounded-lg text-xs sm:text-sm font-extrabold font-mono inline-flex items-center gap-1 shadow-2xs">
                        <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                        <span>{st.total_score}</span>
                      </span>
                    </div>

                    {/* Ball qo'yish tugmasi */}
                    <button
                      onClick={() => {
                        setGradingModalStudent({
                          ...st,
                          group_id: group.id
                        });
                        setGradeError('');
                      }}
                      className="px-3 py-1.5 bg-[#1B4332] hover:bg-[#143326] text-white rounded-lg text-xs font-semibold shadow-xs transition-colors cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Ball qo'yish</span>
                      <span className="sm:hidden">Ball</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Guruh o'quvchilari ma'lumotlari jadvali */}
      <div className="bg-white border border-stone-200/90 rounded-xl p-5 shadow-2xs space-y-3">
        <div className="flex items-center justify-between pb-3 border-b border-stone-100">
          <div>
            <h4 className="text-sm font-bold text-stone-900">Guruh o'quvchilari ro'yxati va kontaktlari</h4>
            <p className="text-xs text-stone-500">Telefon raqamlari va ota-onalar kontaktlari</p>
          </div>
          <span className="text-xs font-mono font-semibold text-stone-600 bg-stone-100 px-2.5 py-1 rounded-md">
            Jami: {group.students?.length || 0} nafar
          </span>
        </div>

        {!group.students || group.students.length === 0 ? (
          <p className="text-xs text-center text-stone-400 py-6">Ushbu guruhda o'quvchilar ro'yxatga olinmagan</p>
        ) : (
          <div className="border border-stone-200/80 rounded-lg overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[500px]">
              <thead className="bg-stone-50/70 text-stone-500 font-semibold uppercase tracking-wider border-b border-stone-200/80 whitespace-nowrap">
                <tr>
                  <th className="px-3.5 py-2.5">№</th>
                  <th className="px-3.5 py-2.5">O'quvchi F.I.SH</th>
                  <th className="px-3.5 py-2.5">Telefon</th>
                  <th className="px-3.5 py-2.5">Ota-ona</th>
                  <th className="px-3.5 py-2.5 text-right">Tezkor amal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-stone-700">
                {group.students.map((st, i) => (
                  <tr key={st.id} className="hover:bg-stone-50/60 transition-colors">
                    <td className="px-3.5 py-2.5 text-stone-400 font-mono tabular-nums whitespace-nowrap">{i + 1}</td>
                    <td className="px-3.5 py-2.5 font-bold text-stone-900 whitespace-nowrap">{st.name}</td>
                    <td className="px-3.5 py-2.5 font-mono text-stone-600 tabular-nums whitespace-nowrap">{st.phone}</td>
                    <td className="px-3.5 py-2.5 font-mono text-stone-500 tabular-nums whitespace-nowrap">{st.parent_phone || '—'}</td>
                    <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                      <button
                        onClick={() => {
                          setGradingModalStudent({
                            student_id: st.id,
                            student_name: st.name,
                            group_id: group.id
                          });
                          setGradeError('');
                        }}
                        className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200/80 rounded font-semibold text-xs transition-colors cursor-pointer inline-flex items-center gap-1 shadow-2xs"
                      >
                        <Plus className="w-3 h-3 text-amber-600" />
                        <span>Ball qo'yish</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Ball qo'yish modali */}
      {gradingModalStudent && (
        <Modal
          isOpen={Boolean(gradingModalStudent)}
          onClose={() => setGradingModalStudent(null)}
          title="O'quvchiga ball qo'yish"
          maxWidth="max-w-md"
        >
          <form onSubmit={handleSaveGrade} className="space-y-4">
            <div className="p-3 bg-stone-50 rounded-lg border border-stone-200/80">
              <span className="text-[11px] text-stone-400 block mb-0.5">Tanlangan o'quvchi:</span>
              <h4 className="text-sm font-bold text-stone-900">{gradingModalStudent.student_name || gradingModalStudent.name}</h4>
            </div>

            {gradeError && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 rounded text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{gradeError}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Ball miqdori (+ ball)
              </label>
              <input
                type="number"
                required
                min="1"
                max="500"
                placeholder="Masalan: 10, 20, 50"
                value={gradeScore}
                onChange={(e) => setGradeScore(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-stone-200 rounded-lg text-sm font-mono font-bold text-stone-900 focus:outline-none focus:border-[#1B4332]"
              />

              {/* Tezkor preset tugmalari */}
              <div className="mt-2 flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => { setGradeScore('5'); setGradeType('faollik'); }}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer border ${
                    gradeScore === '5' && gradeType === 'faollik'
                      ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                      : 'bg-blue-50 text-blue-700 border-blue-200/80 hover:bg-blue-100'
                  }`}
                >
                  +5 Faollik
                </button>
                <button
                  type="button"
                  onClick={() => { setGradeScore('10'); setGradeType('uy_vazifa'); }}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer border ${
                    gradeScore === '10' && gradeType === 'uy_vazifa'
                      ? 'bg-purple-600 text-white border-purple-600 shadow-2xs'
                      : 'bg-purple-50 text-purple-700 border-purple-200/80 hover:bg-purple-100'
                  }`}
                >
                  +10 Uy vazifasi
                </button>
                <button
                  type="button"
                  onClick={() => { setGradeScore('20'); setGradeType('oylik_test'); }}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer border ${
                    gradeScore === '20' && gradeType === 'oylik_test'
                      ? 'bg-amber-600 text-white border-amber-600 shadow-2xs'
                      : 'bg-amber-50 text-amber-700 border-amber-200/80 hover:bg-amber-100'
                  }`}
                >
                  +20 Oylik test
                </button>
                <button
                  type="button"
                  onClick={() => { setGradeScore('50'); setGradeType('imtihon'); }}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer border ${
                    gradeScore === '50' && gradeType === 'imtihon'
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                      : 'bg-emerald-50 text-emerald-700 border-emerald-200/80 hover:bg-emerald-100'
                  }`}
                >
                  +50 Imtihon
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Baholash turi
              </label>
              <select
                value={gradeType}
                onChange={(e) => setGradeType(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-stone-200 rounded-lg text-xs font-medium text-stone-900 focus:outline-none focus:border-[#1B4332]"
              >
                <option value="dars">Darsdagi faollik (+5 ~ +15)</option>
                <option value="uy_vazifa">Uy vazifasi (+10 ~ +20)</option>
                <option value="faollik">Qo'shimcha faollik (+5)</option>
                <option value="imtihon">Oraliq / Yakuniy imtihon (+50)</option>
                <option value="oylik_test">Oylik monitoring testi (+20 ~ +30)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Izoh / Sabab (ixtiyoriy)
              </label>
              <input
                type="text"
                placeholder="Masalan: Uy vazifasini a'lo darajada bajardi"
                value={gradeComment}
                onChange={(e) => setGradeComment(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-stone-200 rounded-md text-xs text-stone-900 focus:outline-none focus:border-[#1B4332]"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setGradingModalStudent(null)}
                className="px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-md text-xs font-medium cursor-pointer"
              >
                Bekor qilish
              </button>
              <button
                type="submit"
                disabled={savingGrade}
                className="px-4 py-1.5 bg-[#1B4332] hover:bg-[#143326] text-white rounded-md text-xs font-medium shadow-xs disabled:opacity-50 cursor-pointer"
              >
                {savingGrade ? 'Saqlanmoqda...' : 'Ballni Saqlash'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

// --------------------------------------------------------------------------
// 2. REYTINGDAN GURUHLARGA YO'NALTIRISH
// --------------------------------------------------------------------------
function LeaderboardRedirect() {
  const { groupId } = useParams();
  return <Navigate to={groupId ? `/groups/${groupId}` : '/groups'} replace />;
}

// --------------------------------------------------------------------------
// ASOSIY APP KOMPONENTI
// --------------------------------------------------------------------------
export default function App() {
  const [currentTeacher, setCurrentTeacher] = useState(() => {
    const saved = localStorage.getItem('teacher_user');
    if (!saved) return null;

    if (isSessionExpired(STORAGE_KEY)) {
      localStorage.removeItem('teacher_user');
      clearSession(STORAGE_KEY);
      return null;
    }

    try {
      return JSON.parse(saved);
    } catch {
      localStorage.removeItem('teacher_user');
      return null;
    }
  });

  // Kirish formasi holatlari
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Guruhlar va O'quvchilar
  const [groupsList, setGroupsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedGroupModal, setSelectedGroupModal] = useState(null);

  // O'quvchilar qidiruvi
  const [studentSearch, setStudentSearch] = useState('');

  // O'qituvchi guruhlari va o'quvchilarini yuklash
  const loadTeacherData = async () => {
    if (!currentTeacher?.id || !supabase) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);

      // O'qituvchi statusini tekshirish
      const { data: freshTeacher } = await supabase
        .from('teachers')
        .select('*')
        .eq('id', currentTeacher.id)
        .maybeSingle();

      if (freshTeacher && freshTeacher.status === 'inactive') {
        handleLogout();
        return;
      }

      if (freshTeacher) {
        setCurrentTeacher(freshTeacher);
        localStorage.setItem('teacher_user', JSON.stringify(freshTeacher));
      }

      const groups = await fetchTeacherGroupsWithStudents(currentTeacher.id);
      setGroupsList(groups);
    } catch (err) {
      console.warn('Teacher data fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTeacherData();
  }, [currentTeacher?.id]);

  // Faollikni kuzatish (2 kun)
  useEffect(() => {
    if (!currentTeacher?.id) return;
    const cleanup = setupSessionHeartbeat(STORAGE_KEY, () => {
      handleLogout();
    });
    return () => cleanup();
  }, [currentTeacher?.id]);

  // Kirish amali
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);

    try {
      if (!supabase) {
        throw new Error('Tizim ulanishi topilmadi! Administratorga murojaat qiling.');
      }

      const query = loginIdentifier.trim();
      const pass = password.trim();

      if (!query || !pass) {
        throw new Error('Login va parolni kiriting');
      }

      try {
        const { data: teacherData, error: rpcError } = await supabase.rpc('teacher_login', {
          p_identifier: query,
          p_password: pass
        });

        const authTeacher = Array.isArray(teacherData) ? teacherData[0] : teacherData;
        if (!rpcError && authTeacher && authTeacher.id) {
          localStorage.setItem('teacher_user', JSON.stringify(authTeacher));
          touchSession(STORAGE_KEY);
          saveCredentialToBrowser(loginIdentifier, password, authTeacher.name || 'Ustoz');
          setCurrentTeacher(authTeacher);
          navigate('/dashboard');
          return;
        }
      } catch (rpcErr) {
        console.warn('RPC login fallback:', rpcErr);
      }

      const cleanQ = query.replace(/[,.()]/g, '');
      const { data: matchedTeacher, error: qError } = await supabase
        .from('teachers')
        .select('*')
        .or(`phone.eq.${cleanQ},login.eq.${cleanQ}`)
        .eq('password', pass)
        .eq('status', 'active')
        .maybeSingle();

      if (qError) {
        throw new Error('Tizim bilan bog\'lanishda xatolik: ' + qError.message);
      }

      if (!matchedTeacher) {
        throw new Error("Login yoki parol noto'g'ri! Iltimos, ma'lumotlarni tekshirib kiring.");
      }

      localStorage.setItem('teacher_user', JSON.stringify(matchedTeacher));
      touchSession(STORAGE_KEY);
      saveCredentialToBrowser(loginIdentifier, password, matchedTeacher.name || 'Ustoz');
      setCurrentTeacher(matchedTeacher);
      navigate('/dashboard');
    } catch (err) {
      setLoginError(err.message || 'Kirishda xatolik yuz berdi');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('teacher_user');
    clearSession(STORAGE_KEY);
    setCurrentTeacher(null);
    setSelectedGroupModal(null);
    setGroupsList([]);
    navigate('/login');
  };

  // Kirish sahifasi
  if (!currentTeacher) {
    if (location.pathname !== '/login') {
      return <Navigate to="/login" replace />;
    }
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-4 font-sans text-stone-900">
        <div className="w-full max-w-sm">
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#1B4332] text-white mb-3 shadow-xs">
              <GraduationCap className="w-5 h-5" strokeWidth={1.5} />
            </div>
            <h1 className="text-lg font-semibold text-stone-900 tracking-tight">teacher</h1>
            <p className="text-xs text-stone-500 mt-0.5 font-mono">ustoz.sayt.uz</p>
          </div>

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
                    placeholder="+998901234567 yoki ustoz1"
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
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-9 pr-9 py-2 bg-white border border-stone-200 rounded-md text-xs focus:outline-none focus:border-[#1B4332] focus:ring-1 focus:ring-[#1B4332]/20 text-stone-900"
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
                className="w-full py-2 px-4 bg-[#1B4332] hover:bg-[#143326] active:bg-[#0f271d] text-white text-xs font-medium rounded-md shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <span>{loginLoading ? 'Tekshirilmoqda...' : 'Kabinetga kirish'}</span>
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
            </form>

            <div className="mt-4 pt-3 border-t border-stone-100 text-center text-[11px] text-stone-400">
              <span>Kelajak Ta'lim • Ustoz Portali</span>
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

  // Hisoblangan umumiy ma'lumotlar
  const totalStudents = groupsList.reduce((acc, g) => acc + (g.students?.length || 0), 0);

  // Barcha o'quvchilar ro'yxati
  const allStudents = [];
  groupsList.forEach(g => {
    (g.students || []).forEach(st => {
      allStudents.push({ ...st, group_name: g.name, course_name: g.course_name });
    });
  });

  // Bugungi darslar
  const todayNameMap = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];
  const todayDayName = todayNameMap[new Date().getDay()];
  const todayGroups = groupsList.filter(g => isGroupOnDay(g.days, todayDayName));

  // Dinamik Sahifa sarlavhalari (URL route bo'yicha)
  const getPageTitle = () => {
    const path = location.pathname;
    if (path === '/dashboard' || path === '/') return "Ustoz Dashboard & Asosiy ko'rsatkichlar";
    if (path.startsWith('/groups/')) {
      const gId = path.split('/groups/')[1]?.split('/')[0];
      const g = groupsList.find(item => String(item.id) === String(gId));
      return g ? `${g.name} — Guruh ma'lumotlari, Reyting & Ballar` : "Guruh ma'lumotlari";
    }
    if (path === '/groups') return "Mening biriktirilgan guruhlarim";
    if (path === '/students') return "Mening barcha o'quvchilarim";
    if (path === '/schedule') return "Haftalik dars jadvali";
    if (path === '/profile') return "O'qituvchi shaxsiy profili";
    return "Ustoz Kabineti";
  };

  // 1. DASHBOARD VIEW
  const renderDashboard = () => (
    <div className="space-y-5">
      {/* Xush kelibsiz paneli */}
      <div className="bg-white border border-stone-200/90 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-stone-900">
            Xush kelibsiz, {currentTeacher.name}
          </h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Bugun: <strong className="text-stone-800">{todayDayName}</strong>. Sizning faol guruhlaringiz va o'quvchilaringiz boshqaruvi.
          </p>
        </div>
        <button
          onClick={() => navigate('/groups')}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1B4332] hover:bg-[#143326] text-white text-xs font-medium rounded-md shadow-xs transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Layers className="w-3.5 h-3.5" strokeWidth={1.5} />
          <span>Mening Guruhlarim</span>
        </button>
      </div>

      {/* 3 ta Statistika kartochkasi */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div 
          onClick={() => navigate('/groups')}
          className="bg-white p-4 rounded-lg border border-stone-200/90 hover:border-stone-400 transition-all cursor-pointer shadow-2xs"
        >
          <div className="flex items-center justify-between mb-1">
            <p className="text-xs font-medium text-stone-500">Mening guruhlarim</p>
            <Layers className="w-4 h-4 text-stone-400" strokeWidth={1.5} />
          </div>
          <p className="text-2xl font-semibold text-stone-900 tabular-nums font-mono">{groupsList.length} ta</p>
          <p className="text-[11px] text-stone-400 mt-2 pt-2 border-t border-stone-100 flex items-center justify-between">
            <span>Biriktirilgan guruhlar</span>
            <span className="font-medium text-stone-700">Ko'rish &rarr;</span>
          </p>
        </div>

        <div 
          onClick={() => navigate('/students')}
          className="bg-white p-4 rounded-lg border border-stone-200/90 hover:border-stone-400 transition-all cursor-pointer shadow-2xs"
        >
          <div className="flex items-center justify-between mb-1">
            <p className="text-xs font-medium text-stone-500">Jami o'quvchilarim</p>
            <Users className="w-4 h-4 text-stone-400" strokeWidth={1.5} />
          </div>
          <p className="text-2xl font-semibold text-stone-900 tabular-nums font-mono">{totalStudents} nafar</p>
          <p className="text-[11px] text-stone-400 mt-2 pt-2 border-t border-stone-100 flex items-center justify-between">
            <span>Barcha o'quvchilar</span>
            <span className="font-medium text-stone-700">Ro'yxat &rarr;</span>
          </p>
        </div>

        <div className="bg-white p-4 rounded-lg border border-stone-200/90 shadow-2xs">
          <div className="flex items-center justify-between mb-1">
            <p className="text-xs font-medium text-stone-500">Bugungi darslarim</p>
            <Clock className="w-4 h-4 text-stone-400" strokeWidth={1.5} />
          </div>
          <p className="text-2xl font-semibold text-stone-900 tabular-nums font-mono">{todayGroups.length} ta</p>
          <p className="text-[11px] text-stone-400 mt-2 pt-2 border-t border-stone-100">
            {todayDayName} kunidagi darslar
          </p>
        </div>
      </div>

      {/* Bugungi dars jadvali */}
      <div className="bg-white border border-stone-200/90 rounded-lg p-5 shadow-2xs">
        <div className="flex items-center justify-between pb-3 border-b border-stone-100">
          <div>
            <h3 className="text-sm font-semibold text-stone-900">Bugungi Darslar Jadvali ({todayDayName})</h3>
            <p className="text-xs text-stone-500 mt-0.5">Bugun darsi rejalashtirilgan guruhlar</p>
          </div>
          <span className="px-2 py-0.5 bg-stone-100 text-stone-700 text-xs font-mono font-medium rounded">
            {todayGroups.length} ta dars
          </span>
        </div>

        {todayGroups.length === 0 ? (
          <div className="py-8 text-center text-stone-400 text-xs">
            Bugun rejalashtirilgan darslar yo'q
          </div>
        ) : (
          <div className="mt-3 divide-y divide-stone-100">
            {todayGroups.map(group => (
              <div key={group.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-semibold text-stone-900">{group.name}</h4>
                    <span className="text-[11px] bg-stone-100 text-stone-600 px-2 py-0.5 rounded font-medium">
                      {group.course_name}
                    </span>
                  </div>
                  <p className="text-xs text-stone-500 mt-1 flex items-center gap-3">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-stone-400" />
                      {group.time}
                    </span>
                    <span className="flex items-center gap-1">
                      <DoorOpen className="w-3.5 h-3.5 text-stone-400" />
                      Xona: {group.room}
                    </span>
                    <span className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-stone-400" />
                      {group.students.length} o'quvchi
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-auto">
                  <button
                    onClick={() => navigate(`/groups/${group.id}`)}
                    className="px-2.5 py-1 text-xs font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 rounded transition-colors cursor-pointer"
                  >
                    Guruhga o'tish
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  // 2. GROUPS LIST VIEW (/groups)
  const renderGroupsList = () => (
    <div className="space-y-4">
      <div className="bg-white border border-stone-200/90 rounded-xl p-5 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100">
          <div>
            <h3 className="text-sm font-semibold text-stone-900">Mening Guruhlarim ({groupsList.length} ta)</h3>
            <p className="text-xs text-stone-500 mt-0.5">
              Sizga biriktirilgan faol guruhlar, dars vaqtlari, xonalar va umumiy ballar. Batafsil ma'lumot va reytingni ochish uchun kartochkani bosing.
            </p>
          </div>
          <button
            onClick={loadTeacherData}
            className="p-1.5 text-stone-600 hover:bg-stone-100 rounded-md border border-stone-200 cursor-pointer self-start sm:self-auto"
            title="Yangilash"
          >
            <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>
        </div>

        {loading ? (
          <div className="py-12 text-center text-stone-400 text-xs">Guruhlar yuklanmoqda...</div>
        ) : groupsList.length === 0 ? (
          <div className="py-12 text-center text-stone-400 text-xs bg-stone-50/50 rounded-md border border-dashed border-stone-200">
            Sizga hozircha guruhlar biriktirilmagan
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            {groupsList.map(group => (
              <div
                key={group.id}
                onClick={() => navigate(`/groups/${group.id}`)}
                className="bg-white border border-stone-200/90 rounded-xl p-5 hover:border-[#1B4332] hover:shadow-md transition-all cursor-pointer flex flex-col justify-between group"
              >
                <div>
                  {/* Guruh sarlavhasi */}
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <span className="text-[11px] font-medium text-stone-700 bg-stone-100 border border-stone-200/80 px-2 py-0.5 rounded">
                      {group.course_name}
                    </span>
                    <span className="px-2 py-0.5 bg-stone-50 text-stone-700 text-xs font-medium rounded border border-stone-200 tabular-nums flex items-center gap-1 font-mono">
                      <Users className="w-3.5 h-3.5 text-stone-400" strokeWidth={1.5} />
                      {group.students.length} o'quvchi
                    </span>
                  </div>

                  <h4 className="text-base font-bold text-stone-900 group-hover:text-[#1B4332] transition-colors mt-1">
                    {group.name}
                  </h4>

                  {/* Guruhning o'rtacha bali */}
                  <div className="mt-3 mb-3 p-3 rounded-lg bg-linear-to-r from-amber-50 to-amber-50/30 border border-amber-200/80 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-amber-100 border border-amber-300 flex items-center justify-center text-amber-700 shadow-2xs">
                        <Trophy className="w-4 h-4 text-amber-600" />
                      </div>
                      <div>
                        <span className="text-[10px] uppercase font-bold tracking-wider text-amber-800/80 block">
                          Guruh o'rtacha bali
                        </span>
                        <span className="text-base font-extrabold font-mono text-amber-950">
                          {(group.avg_score !== undefined ? group.avg_score : (group.students?.length ? Math.round((group.total_score || 0) / group.students.length) : 0)).toLocaleString()} ball
                        </span>
                      </div>
                    </div>
                    <span className="text-[11px] font-bold text-amber-800 bg-amber-100/70 border border-amber-300/80 px-2.5 py-1 rounded-md flex items-center gap-1 font-mono">
                      <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                      O'rtacha
                    </span>
                  </div>

                  {/* Dars jadvali va xona ma'lumotlari */}
                  <div className="space-y-1.5 py-2.5 border-y border-stone-100 text-xs text-stone-600">
                    <div className="flex items-center justify-between">
                      <span className="text-stone-400 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5" strokeWidth={1.5} />
                        Dars kunlari:
                      </span>
                      <span className="font-medium text-stone-800">{group.days}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-stone-400 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" strokeWidth={1.5} />
                        Dars vaqti:
                      </span>
                      <span className="font-medium text-stone-900 font-mono tabular-nums bg-stone-100 px-1.5 py-0.5 rounded text-[11px]">
                        {group.time}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-stone-400 flex items-center gap-1.5">
                        <DoorOpen className="w-3.5 h-3.5" strokeWidth={1.5} />
                        Xona:
                      </span>
                      <span className="font-medium text-stone-800">{group.room}</span>
                    </div>
                  </div>
                </div>

                {/* Tugmalar */}
                <div className="mt-4 pt-2 flex items-center justify-between gap-2.5">
                  <button
                    onClick={() => navigate(`/groups/${group.id}`)}
                    className="flex-1 py-1.5 px-3 bg-stone-100 hover:bg-stone-200 text-stone-800 font-semibold text-xs rounded-md transition-colors cursor-pointer text-center flex items-center justify-center gap-1.5"
                  >
                    <span>Guruh ma'lumotlari & Reyting</span>
                    <ArrowRight className="w-3.5 h-3.5 text-stone-500" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  // 3. STUDENTS VIEW (/students)
  const renderStudents = () => {
    const filteredStudents = allStudents.filter(st => 
      (st.name || '').toLowerCase().includes(studentSearch.toLowerCase()) ||
      (st.phone || '').includes(studentSearch) ||
      (st.group_name || '').toLowerCase().includes(studentSearch.toLowerCase())
    );

    return (
      <div className="space-y-4">
        <div className="bg-white border border-stone-200/90 rounded-lg p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-100">
            <div>
              <h3 className="text-sm font-semibold text-stone-900">Mening Barcha O'quvchilarim ({allStudents.length} nafar)</h3>
              <p className="text-xs text-stone-500 mt-0.5">
                Barcha biriktirilgan guruhlardagi o'quvchilar ro'yxati va telefon kontaktlari
              </p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-2.5" strokeWidth={1.5} />
              <input
                type="text"
                placeholder="Ism, telefon yoki guruh bo'yicha..."
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-stone-50 border border-stone-200 rounded-md text-xs focus:outline-none focus:border-[#1B4332] text-stone-900"
              />
            </div>
          </div>

          {filteredStudents.length === 0 ? (
            <div className="py-12 text-center text-stone-400 text-xs bg-stone-50/50 rounded-md border border-dashed border-stone-200 mt-4">
              O'quvchilar topilmadi
            </div>
          ) : (
            <div className="mt-4 border border-stone-200/80 rounded-md overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[700px]">
                <thead className="bg-stone-50/60 text-stone-500 font-medium uppercase tracking-wider border-b border-stone-200/80 whitespace-nowrap">
                  <tr>
                    <th className="px-4 py-2.5">№</th>
                    <th className="px-4 py-2.5">O'quvchi</th>
                    <th className="px-4 py-2.5">Guruh / Kurs</th>
                    <th className="px-4 py-2.5">Shaxsiy Tel</th>
                    <th className="px-4 py-2.5">Ota-ona Tel</th>
                    <th className="px-4 py-2.5 text-right">Amal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-stone-700">
                  {filteredStudents.map((st, i) => (
                    <tr key={`${st.id}-${st.group_id}-${i}`} className="hover:bg-stone-50/60 transition-colors">
                      <td className="px-4 py-3 text-stone-400 font-mono tabular-nums whitespace-nowrap">{i + 1}</td>
                      <td className="px-4 py-3 font-medium text-stone-900 flex items-center gap-2 whitespace-nowrap">
                        <div className="w-7 h-7 rounded-full bg-stone-100 text-stone-700 font-medium text-[11px] flex items-center justify-center border border-stone-200/60">
                          {st.name?.charAt(0).toUpperCase()}
                        </div>
                        <span>{st.name}</span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <button
                          onClick={() => navigate(`/groups/${st.group_id}`)}
                          className="font-semibold text-stone-800 hover:text-[#1B4332] hover:underline cursor-pointer text-left block"
                        >
                          {st.group_name}
                        </button>
                        <span className="block text-[10px] text-stone-400">{st.course_name}</span>
                      </td>
                      <td className="px-4 py-3 font-mono text-stone-600 tabular-nums whitespace-nowrap">{st.phone}</td>
                      <td className="px-4 py-3 font-mono text-stone-600 tabular-nums whitespace-nowrap">{st.parent_phone || '—'}</td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          onClick={() => navigate(`/groups/${st.group_id}`)}
                          className="text-xs text-[#1B4332] hover:underline font-medium cursor-pointer"
                        >
                          Guruhga o'tish
                        </button>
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
  };

  // 4. SCHEDULE VIEW (/schedule)
  const renderSchedule = () => {
    const oddDays = groupsList.filter(g => {
      const d = (g.days || '').toLowerCase();
      return d.includes('toq') || d.includes('du') || d.includes('chor') || d.includes('jum') || d.includes('har kun');
    });

    const evenDays = groupsList.filter(g => {
      const d = (g.days || '').toLowerCase();
      return d.includes('juft') || d.includes('se') || d.includes('pay') || d.includes('shan') || d.includes('har kun');
    });

    return (
      <div className="space-y-4">
        <div className="bg-white border border-stone-200/90 rounded-lg p-5">
          <div className="pb-3 border-b border-stone-100">
            <h3 className="text-sm font-semibold text-stone-900">Haftalik Dars Jadvali</h3>
            <p className="text-xs text-stone-500 mt-0.5">
              Dars kunlari bo'yicha guruhlar taqvimi va dars soatlari
            </p>
          </div>

          <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Toq kunlar */}
            <div className="border border-stone-200/90 rounded-lg overflow-hidden bg-white">
              <div className="p-3 bg-stone-50 border-b border-stone-200 flex items-center justify-between">
                <h4 className="text-xs font-semibold text-stone-900 uppercase tracking-wider">
                  Dushanba • Chorshanba • Juma (Toq kunlar)
                </h4>
                <span className="text-[10px] bg-stone-200/70 text-stone-700 px-2 py-0.5 rounded font-mono">
                  {oddDays.length} ta dars
                </span>
              </div>

              <div className="p-3 divide-y divide-stone-100">
                {oddDays.length === 0 ? (
                  <p className="py-6 text-center text-xs text-stone-400">Ushbu kunlarda darslar yo'q</p>
                ) : (
                  oddDays.map(g => (
                    <div 
                      key={g.id} 
                      onClick={() => navigate(`/groups/${g.id}`)}
                      className="py-3 flex items-center justify-between text-xs hover:bg-stone-50 px-2 rounded cursor-pointer transition-colors"
                    >
                      <div>
                        <span className="font-semibold text-stone-900">{g.name}</span>
                        <span className="block text-[11px] text-stone-500">{g.course_name} • Xona: {g.room}</span>
                      </div>
                      <div className="text-right">
                        <span className="font-mono text-xs font-semibold text-stone-900 bg-stone-100 px-2 py-0.5 rounded">
                          {g.time}
                        </span>
                        <span className="block text-[10px] text-stone-400 mt-0.5">{(g.students || []).length} o'quvchi</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Juft kunlar */}
            <div className="border border-stone-200/90 rounded-lg overflow-hidden bg-white">
              <div className="p-3 bg-stone-50 border-b border-stone-200 flex items-center justify-between">
                <h4 className="text-xs font-semibold text-stone-900 uppercase tracking-wider">
                  Seshanba • Payshanba • Shanba (Juft kunlar)
                </h4>
                <span className="text-[10px] bg-stone-200/70 text-stone-700 px-2 py-0.5 rounded font-mono">
                  {evenDays.length} ta dars
                </span>
              </div>

              <div className="p-3 divide-y divide-stone-100">
                {evenDays.length === 0 ? (
                  <p className="py-6 text-center text-xs text-stone-400">Ushbu kunlarda darslar yo'q</p>
                ) : (
                  evenDays.map(g => (
                    <div 
                      key={g.id} 
                      onClick={() => navigate(`/groups/${g.id}`)}
                      className="py-3 flex items-center justify-between text-xs hover:bg-stone-50 px-2 rounded cursor-pointer transition-colors"
                    >
                      <div>
                        <span className="font-semibold text-stone-900">{g.name}</span>
                        <span className="block text-[11px] text-stone-500">{g.course_name} • Xona: {g.room}</span>
                      </div>
                      <div className="text-right">
                        <span className="font-mono text-xs font-semibold text-stone-900 bg-stone-100 px-2 py-0.5 rounded">
                          {g.time}
                        </span>
                        <span className="block text-[10px] text-stone-400 mt-0.5">{(g.students || []).length} o'quvchi</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // 5. PROFILE VIEW (/profile)
  const renderProfile = () => (
    <div className="space-y-4 max-w-2xl">
      <div className="bg-white border border-stone-200/90 rounded-lg p-5 space-y-4">
        <div className="pb-3 border-b border-stone-100 flex items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-[#1B4332] text-white flex items-center justify-center font-semibold text-base shadow-xs">
            {currentTeacher.name?.charAt(0).toUpperCase()}
          </div>
          <div>
            <h3 className="text-sm font-semibold text-stone-900">{currentTeacher.name}</h3>
            <p className="text-xs text-stone-500">{currentTeacher.subject || "Fan o'qituvchisi"}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="p-3 bg-stone-50 rounded-md border border-stone-200/60">
            <span className="text-stone-400 block mb-1">Telefon raqam (Login)</span>
            <span className="font-medium font-mono text-stone-900 tabular-nums">{currentTeacher.phone}</span>
          </div>

          <div className="p-3 bg-stone-50 rounded-md border border-stone-200/60">
            <span className="text-stone-400 block mb-1">Mutaxassislik yo'nalishi</span>
            <span className="font-medium text-stone-900">{currentTeacher.subject || "Fan o'qituvchisi"}</span>
          </div>

          <div className="p-3 bg-stone-50 rounded-md border border-stone-200/60">
            <span className="text-stone-400 block mb-1">Biriktirilgan guruhlar</span>
            <span className="font-semibold text-stone-900 font-mono">{groupsList.length} ta guruh</span>
          </div>

          <div className="p-3 bg-stone-50 rounded-md border border-stone-200/60">
            <span className="text-stone-400 block mb-1">Hisob holati</span>
            <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
              Faol o'qituvchi
            </span>
          </div>
        </div>

        <div className="pt-3 border-t border-stone-100 flex items-center justify-between">
          <span className="text-xs text-stone-400">Akkaunt xavfsizligi va sessiya</span>
          <button
            onClick={handleLogout}
            className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-medium rounded-md border border-rose-200 transition-colors cursor-pointer"
          >
            Chiqish
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-[#FAF9F6] font-sans overflow-hidden text-stone-900">
      {/* Chap Boshqaruv Paneli (Sidebar) */}
      <Sidebar 
        mobileOpen={mobileMenuOpen}
        setMobileOpen={setMobileMenuOpen}
      />

      {/* Asosiy Ish Maydoni */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Navbar 
          pageTitle={getPageTitle()} 
          teacher={currentTeacher} 
          onLogout={handleLogout} 
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="flex-1 overflow-y-auto p-3.5 sm:p-6">
          <div className="max-w-6xl mx-auto space-y-4">
            <Routes>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={renderDashboard()} />
              <Route path="/groups" element={renderGroupsList()} />
              <Route path="/groups/:groupId" element={<GroupDetailRoute groupsList={groupsList} loading={loading} onScoreUpdated={loadTeacherData} />} />
              <Route path="/attendance" element={<Navigate to="/groups" replace />} />
              <Route path="/attendance/:groupId" element={<Navigate to="/groups" replace />} />
              <Route path="/students" element={renderStudents()} />
              <Route path="/schedule" element={renderSchedule()} />
              <Route path="/profile" element={renderProfile()} />
              <Route path="/leaderboard" element={<Navigate to="/groups" replace />} />
              <Route path="/leaderboard/:groupId" element={<LeaderboardRedirect />} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </div>
        </main>
      </div>

      {/* Guruh O'quvchilari Ro'yxati Modali */}
      <Modal
        isOpen={Boolean(selectedGroupModal)}
        onClose={() => setSelectedGroupModal(null)}
        title={selectedGroupModal ? `${selectedGroupModal.name} o'quvchilari` : "Guruh o'quvchilari"}
        maxWidth="max-w-lg"
      >
        {selectedGroupModal && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-stone-500 pb-2 border-b border-stone-100">
              <span>Kurs: <strong className="text-stone-800">{selectedGroupModal.course_name}</strong></span>
              <span>Jami: <strong className="text-stone-800 font-mono">{(selectedGroupModal.students || []).length} nafar</strong></span>
            </div>

            {(!selectedGroupModal.students || selectedGroupModal.students.length === 0) ? (
              <p className="text-xs text-center text-stone-400 py-6">Ushbu guruhda hali o'quvchilar yo'q</p>
            ) : (
              <div className="border border-stone-200/80 rounded-md overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[500px]">
                  <thead className="bg-stone-50/60 text-stone-500 font-medium uppercase tracking-wider border-b border-stone-200/80 whitespace-nowrap">
                    <tr>
                      <th className="px-3.5 py-2">№</th>
                      <th className="px-3.5 py-2">O'quvchi</th>
                      <th className="px-3.5 py-2">Telefon</th>
                      <th className="px-3.5 py-2">Ota-ona</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 text-stone-700">
                    {selectedGroupModal.students.map((st, i) => (
                      <tr key={st.id} className="hover:bg-stone-50/60 transition-colors">
                        <td className="px-3.5 py-2.5 text-stone-400 font-mono tabular-nums whitespace-nowrap">{i + 1}</td>
                        <td className="px-3.5 py-2.5 font-medium text-stone-900 whitespace-nowrap">{st.name}</td>
                        <td className="px-3.5 py-2.5 font-mono text-stone-600 tabular-nums whitespace-nowrap">{st.phone}</td>
                        <td className="px-3.5 py-2.5 font-mono text-stone-400 tabular-nums whitespace-nowrap">{st.parent_phone || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="pt-3 border-t border-stone-100 flex items-center justify-between">
              <button
                onClick={() => {
                  const gId = selectedGroupModal.id;
                  setSelectedGroupModal(null);
                  navigate(`/groups/${gId}`);
                }}
                className="px-3 py-1.5 bg-[#1B4332] text-white text-xs font-medium rounded-md shadow-xs cursor-pointer flex items-center gap-1.5"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Guruh sahifasiga o'tish</span>
              </button>
              <button
                onClick={() => setSelectedGroupModal(null)}
                className="px-3 py-1.5 border border-stone-200 text-stone-700 text-xs font-medium rounded-md hover:bg-stone-50 cursor-pointer"
              >
                Yopish
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
