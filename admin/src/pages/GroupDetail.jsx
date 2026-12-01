import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api, getLocalDateString } from '../api/client';
import Modal from '../components/Modal';
import { 
  ArrowLeft, 
  RefreshCw, 
  Users, 
  Clock, 
  BookOpen, 
  GraduationCap, 
  Trophy, 
  Star, 
  UserPlus, 
  UserMinus, 
  AlertCircle, 
  CheckCircle, 
  Calendar,
  Layers
} from 'lucide-react';

export default function GroupDetail() {
  const { groupId } = useParams();
  const navigate = useNavigate();

  const [group, setGroup] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [alertMsg, setAlertMsg] = useState(null);

  // O'quvchi biriktirish modal
  const [isAddStudentOpen, setIsAddStudentOpen] = useState(false);
  const [allStudents, setAllStudents] = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [enrollStartDate, setEnrollStartDate] = useState(getLocalDateString());
  const [enrollError, setEnrollError] = useState('');
  const [enrolling, setEnrolling] = useState(false);

  const showAlert = (message, type = 'success') => {
    setAlertMsg({ message, type });
    setTimeout(() => setAlertMsg(null), 4000);
  };

  const fetchGroupData = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getGroup(groupId);
      setGroup(data);
    } catch (err) {
      setError(err.message || 'Guruh ma\'lumotlarini yuklashda xatolik');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (groupId) {
      fetchGroupData();
    }
  }, [groupId]);

  const openAddStudentModal = async () => {
    try {
      const studs = await api.getStudents();
      setAllStudents(studs || []);
      if (studs && studs.length > 0) {
        setSelectedStudentId(String(studs[0].id));
      }
      setEnrollStartDate(getLocalDateString());
      setEnrollError('');
      setIsAddStudentOpen(true);
    } catch (err) {
      showAlert(err.message || 'O\'quvchilarni yuklashda xatolik', 'error');
    }
  };

  const handleEnrollStudent = async (e) => {
    e.preventDefault();
    if (!selectedStudentId || !groupId) return;

    setEnrolling(true);
    setEnrollError('');
    try {
      await api.enrollStudent({
        student_id: selectedStudentId,
        group_id: groupId,
        start_date: enrollStartDate
      });
      showAlert('O\'quvchi guruhga biriktirildi');
      setIsAddStudentOpen(false);
      fetchGroupData();
    } catch (err) {
      setEnrollError(err.message || 'Biriktirishda xatolik');
    } finally {
      setEnrolling(false);
    }
  };

  const handleRemoveStudent = async (enrollmentId) => {
    if (!window.confirm("Rostdan ham ushbu o'quvchini guruhdan chiqarmoqchimisiz?")) return;
    try {
      await api.removeEnrollment(enrollmentId);
      showAlert('O\'quvchi guruhdan chiqarildi');
      fetchGroupData();
    } catch (err) {
      showAlert(err.message || 'Chiqarishda xatolik', 'error');
    }
  };

  if (loading) {
    return (
      <div className="p-16 text-center text-xs text-stone-400 bg-white rounded-lg border border-stone-200/90">
        <div className="inline-block w-5 h-5 border-2 border-stone-600 border-t-transparent rounded-full animate-spin mb-2" />
        <p>Guruh ma'lumotlari va to'liq reyting ballari yuklanmoqda...</p>
      </div>
    );
  }

  if (error || !group) {
    return (
      <div className="p-8 bg-white rounded-lg border border-stone-200/90 text-center space-y-3">
        <p className="text-xs text-rose-600 font-medium">{error || 'Guruh topilmadi'}</p>
        <button
          onClick={() => navigate('/groups')}
          className="px-3.5 py-1.5 bg-[#1B4332] text-white text-xs font-medium rounded-md hover:bg-[#143326] cursor-pointer"
        >
          ← Guruhlarga qaytish
        </button>
      </div>
    );
  }

  const students = group.students || [];
  const topStudents = group.topStudents || [];
  const avgScore = students.length > 0 ? Math.round(group.total_score / students.length) : 0;

  return (
    <div className="space-y-5">
      {/* Toast Alert */}
      {alertMsg && (
        <div className={`p-3.5 rounded-md flex items-center gap-2.5 text-xs animate-fadeIn ${
          alertMsg.type === 'error' ? 'bg-rose-50 text-rose-800 border border-rose-200/60' : 'bg-emerald-50 text-emerald-800 border border-emerald-200/60'
        }`}>
          {alertMsg.type === 'error' ? <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" strokeWidth={1.5} /> : <CheckCircle className="w-4 h-4 shrink-0 text-emerald-600" strokeWidth={1.5} />}
          <span className="font-medium">{alertMsg.message}</span>
        </div>
      )}

      {/* Sarlavha va Navigatsiya */}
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
                Faol Guruh
              </span>
            </div>
            <p className="text-xs text-stone-500 mt-0.5">
              {group.course_name} • O'qituvchi: {group.teacher_name} ({group.teacher_phone || '—'})
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={openAddStudentModal}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1B4332] hover:bg-[#143326] text-white text-xs font-medium rounded-md shadow-xs transition-colors cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>O'quvchi biriktirish</span>
          </button>
          <button
            onClick={fetchGroupData}
            className="p-1.5 rounded-md border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 transition-colors cursor-pointer"
            title="Yangilash"
          >
            <RefreshCw className="w-3.5 h-3.5 text-stone-500" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* 4 ta Asosiy ko'rsatkichlar kartasi */}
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
            {group.student_count || 0} nafar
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
          <span className="text-[11px] font-mono text-stone-500">{group.time}</span>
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

      {/* O'quvchilar ro'yxati va to'liq Reyting jadvali */}
      <div className="bg-white border border-stone-200/90 rounded-lg p-5">
        <div className="pb-3 border-b border-stone-100 mb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-stone-900">
              Guruh Reytingi & Ballar Jurnali ({students.length} o'quvchi)
            </h3>
            <p className="text-xs text-stone-500 mt-0.5">
              Darsdagi baholar asosida shakllangan umumiy ballar va davomat ko'rsatkichlari
            </p>
          </div>
        </div>

        {students.length === 0 ? (
          <div className="py-8 text-center text-xs text-stone-400 bg-stone-50/50 rounded border border-dashed border-stone-200">
            Ushbu guruhda hozircha o'quvchilar biriktirilmagan. "O'quvchi biriktirish" tugmasini bosing.
          </div>
        ) : (
          <div className="border border-stone-200/80 rounded-md overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[700px]">
              <thead className="bg-stone-50/60 text-stone-500 font-medium uppercase tracking-wider border-b border-stone-200/80 whitespace-nowrap">
                <tr>
                  <th className="px-3.5 py-2.5">O'rin</th>
                  <th className="px-3.5 py-2.5">O'quvchi ismi</th>
                  <th className="px-3.5 py-2.5">Telefon</th>
                  <th className="px-3.5 py-2.5">Ota-ona</th>
                  <th className="px-3.5 py-2.5 text-center">O'rtacha Baho</th>
                  <th className="px-3.5 py-2.5 text-center">Baholar Yig'indisi</th>
                  <th className="px-3.5 py-2.5 text-center">Davomat (Qatnashgan)</th>
                  <th className="px-3.5 py-2.5 text-center">Umumiy Ball</th>
                  <th className="px-3.5 py-2.5 text-right">Chiqarish</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-stone-700">
                {students.map((st) => (
                  <tr key={st.enrollment_id} className="hover:bg-stone-50/60 transition-colors">
                    <td className="px-3.5 py-3 font-mono tabular-nums whitespace-nowrap">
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
                    <td className="px-3.5 py-3 font-medium text-stone-900 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-stone-100 text-stone-600 font-medium text-[11px] flex items-center justify-center border border-stone-200/60 shrink-0">
                          {st.name?.charAt(0).toUpperCase()}
                        </div>
                        <span>{st.name}</span>
                      </div>
                    </td>
                    <td className="px-3.5 py-3 font-mono text-stone-600 tabular-nums whitespace-nowrap">{st.phone}</td>
                    <td className="px-3.5 py-3 font-mono text-stone-500 tabular-nums whitespace-nowrap">{st.parent_phone || '—'}</td>
                    <td className="px-3.5 py-3 font-mono text-center tabular-nums text-stone-900 whitespace-nowrap">
                      <span className="font-semibold text-stone-900">{st.avg_grade > 0 ? st.avg_grade + ' ball' : '—'}</span>
                      <span className="block text-[10px] text-stone-400 font-sans">({st.grade_count || 0} ta baho)</span>
                    </td>
                    <td className="px-3.5 py-3 font-mono text-center tabular-nums text-stone-700 whitespace-nowrap">
                      {st.grade_sum || 0} ball
                    </td>
                    <td className="px-3.5 py-3 font-mono text-center tabular-nums text-stone-700 whitespace-nowrap">
                      {st.attended_count || 0} dars
                    </td>
                    <td className="px-3.5 py-3 text-center whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded font-mono font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs">
                        ⭐ {st.total_score || 0} ball
                      </span>
                    </td>
                    <td className="px-3.5 py-3 text-right whitespace-nowrap">
                      <button
                        onClick={() => handleRemoveStudent(st.enrollment_id)}
                        title="Guruhdan chiqarish"
                        className="p-1 text-stone-400 hover:text-rose-600 hover:bg-stone-100 rounded transition-colors cursor-pointer"
                      >
                        <UserMinus className="w-3.5 h-3.5" strokeWidth={1.5} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Guruhga o'quvchi biriktirish Modali */}
      {isAddStudentOpen && (
        <Modal
          isOpen={isAddStudentOpen}
          onClose={() => setIsAddStudentOpen(false)}
          title={`Guruhga o'quvchi biriktirish`}
          maxWidth="max-w-md"
        >
          <form onSubmit={handleEnrollStudent} className="space-y-3.5">
            {enrollError && (
              <div className="p-2.5 bg-rose-50 border border-rose-200/60 text-rose-800 text-xs rounded-md flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" strokeWidth={1.5} />
                <span>{enrollError}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                O'quvchini tanlang *
              </label>
              <select
                required
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-stone-200 rounded-md text-xs focus:outline-none focus:border-[#1B4332] text-stone-900 cursor-pointer"
              >
                {allStudents.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.phone})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Darsni boshlash sanasi *
              </label>
              <input
                type="date"
                required
                value={enrollStartDate}
                onChange={(e) => setEnrollStartDate(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-stone-200 rounded-md text-xs font-mono tabular-nums focus:outline-none focus:border-[#1B4332] text-stone-900"
              />
            </div>

            <div className="pt-3 border-t border-stone-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsAddStudentOpen(false)}
                className="px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 rounded-md cursor-pointer border border-stone-200 transition-colors"
              >
                Bekor qilish
              </button>
              <button
                type="submit"
                disabled={enrolling}
                className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#1B4332] hover:bg-[#143326] rounded-md shadow-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                {enrolling ? 'Biriktirilmoqda...' : 'Guruhga qo\'shish'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
