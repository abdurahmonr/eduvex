import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || localStorage.getItem('supabase_url') || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || localStorage.getItem('supabase_anon_key') || '';

export const supabase = (supabaseUrl && supabaseAnonKey && !supabaseUrl.includes('sizning-loyihangiz'))
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

export function getSupabaseConfig() {
  const url = localStorage.getItem('supabase_url') || import.meta.env.VITE_SUPABASE_URL || '';
  const key = localStorage.getItem('supabase_anon_key') || import.meta.env.VITE_SUPABASE_ANON_KEY || '';
  const isConfigured = Boolean(url && key && !url.includes('sizning-loyihangiz') && !url.includes('your-project'));
  return { url, key, isConfigured };
}

export function saveSupabaseConfig(url, key) {
  if (url) localStorage.setItem('supabase_url', url.trim());
  if (key) localStorage.setItem('supabase_anon_key', key.trim());
  window.location.reload();
}

// O'zbekiston / Mahalliy vaqt bo'yicha YYYY-MM oyini olish (UTC siljishi xatolarini bartaraf qiladi)
export function getLocalMonthString(d = new Date()) {
  const dt = (d instanceof Date && !isNaN(d)) ? d : new Date();
  const year = dt.getFullYear();
  const month = String(dt.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

/**
 * O'quvchi autentifikatsiyasi (Login yoki Telefon raqami va Parol orqali)
 * Xavfsiz server RPC funksiyasi orqali ishlaydi (barcha o'quvchilar brauzerga yuklanmaydi)
 */
export async function studentLogin(identifier, password) {
  if (!supabase) throw new Error("Supabase ulanishi mavjud emas. Sozlamalarni tekshiring!");

  const rawIdent = (identifier || '').trim();
  const cleanPass = (password || '').trim();

  if (!rawIdent || !cleanPass) {
    throw new Error("Login va parolni kiriting!");
  }

  // 1. Xavfsiz server RPC orqali tekshirish
  try {
    const { data: studentRpc, error: rpcErr } = await supabase.rpc('student_login', {
      p_identifier: rawIdent,
      p_password: cleanPass
    });

    if (!rpcErr && studentRpc) {
      return studentRpc;
    }

    if (rpcErr && rpcErr.message && !rpcErr.message.includes('function') && !rpcErr.message.includes('does not exist')) {
      throw new Error(rpcErr.message);
    }
  } catch (err) {
    if (err.message && !err.message.includes('function') && !err.message.includes('does not exist')) {
      throw err;
    }
  }

  // 2. Xavfsiz Fallback (faqat RPC bazada hali o'rnatilmagan bo'lsa):
  // Diqqat: Barcha o'quvchilarni yuklamaydi, faqat mos kelgan bitta o'quvchini qidiradi
  const cleanQuery = rawIdent.replace(/[,.()]/g, '');
  const { data: matchedStudent, error: qError } = await supabase
    .from('students')
    .select('*')
    .or(`login.eq.${cleanQuery},phone.eq.${cleanQuery}`)
    .eq('password', cleanPass)
    .maybeSingle();

  if (qError) {
    throw new Error("Kirishda xatolik yuz berdi: " + qError.message);
  }

  if (!matchedStudent) {
    throw new Error("Login yoki parol noto'g'ri! Iltimos, ma'lumotlarni tekshirib qayta kiriting.");
  }

  if (matchedStudent.status && matchedStudent.status === 'inactive') {
    throw new Error("Ushbu o'quvchi hisobi faol emas (to'xtatilgan). Markaz ma'muriyatiga murojaat qiling.");
  }

  return matchedStudent;
}

/**
 * O'quvchining parolini yangilash (birinchi kirganda yoki profil orqali)
 */
export async function updateStudentPassword(studentId, newPassword) {
  if (!supabase) throw new Error("Supabase ulanishi mavjud emas!");
  if (!newPassword || newPassword.trim().length < 4) {
    throw new Error("Yangi parol kamida 4 ta belgidan iborat bo'lishi kerak!");
  }

  // 1. Xavfsiz RPC orqali yangilash
  try {
    const { data: rpcRes, error: rpcErr } = await supabase.rpc('update_student_password', {
      p_student_id: Number(studentId),
      p_new_password: newPassword.trim()
    });

    if (!rpcErr && rpcRes) {
      return rpcRes;
    }
  } catch (e) {}

  // 2. Fallback to'g'ridan-to'g'ri yangilash
  const { data, error } = await supabase
    .from('students')
    .update({
      password: newPassword.trim(),
      must_change_password: false
    })
    .eq('id', studentId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

/**
 * O'quvchining barcha ma'lumotlarini yuklash (guruhlari, dars jadvali, davomati, to'lovlari)
 */
export async function fetchStudentDashboardData(studentId) {
  if (!supabase || !studentId) return null;

  try {
    // 1. O'quvchi profili
    const { data: student, error: stErr } = await supabase
      .from('students')
      .select('*')
      .eq('id', studentId)
      .single();

    if (stErr) throw stErr;

    // 2. Biriktirilgan guruhlar (enrollments + groups + courses + teachers)
    const { data: enrData, error: enrErr } = await supabase
      .from('enrollments')
      .select(`
        id, start_date, status,
        groups (
          id, name, days, time, room, status, course_id,
          courses (id, name, price),
          teachers (id, name, phone, subject)
        )
      `)
      .eq('student_id', studentId)
      .order('id', { ascending: false });

    if (enrErr) throw enrErr;

    const groupIds = (enrData || []).filter(e => e.groups).map(e => e.groups.id);

    // Baholar yig'indisini olish (grades)
    let groupGradesData = [];
    try {
      if (groupIds.length > 0) {
        const { data: gScores } = await supabase
          .from('grades')
          .select('group_id, score')
          .in('group_id', groupIds);
        groupGradesData = gScores || [];
      }
    } catch (e) {
      console.warn('student groups grades fetch error:', e);
    }

    // Davomat ma'lumotlarini olish
    let groupAttData = [];
    try {
      if (groupIds.length > 0) {
        const { data: aRecords } = await supabase
          .from('attendance')
          .select('group_id, status')
          .in('group_id', groupIds)
          .eq('status', 'keldi');
        groupAttData = aRecords || [];
      }
    } catch (e) {
      console.warn('student groups attData fetch error:', e);
    }

    // Guruhlar talabalar sonini olish (o'rtacha ballni to'g'ri hisoblash uchun)
    let groupStudentCounts = {};
    try {
      if (groupIds.length > 0) {
        const { data: allGrpEnrs } = await supabase
          .from('enrollments')
          .select('group_id, students(status)')
          .in('group_id', groupIds);
        (allGrpEnrs || []).forEach(ge => {
          if (ge.students && ge.students.status !== 'inactive') {
            groupStudentCounts[ge.group_id] = (groupStudentCounts[ge.group_id] || 0) + 1;
          }
        });
      }
    } catch (e) {
      console.warn('student groups count fetch error:', e);
    }

    const groups = (enrData || [])
      .filter(e => e.groups)
      .map(e => {
        const grpGradeScore = groupGradesData
          .filter(gr => gr.group_id === e.groups.id)
          .reduce((sum, gr) => sum + Number(gr.score || 0), 0);
        const totalScore = grpGradeScore;
        const stCount = groupStudentCounts[e.groups.id] || 1;
        const avgScore = stCount > 0 ? Math.round(totalScore / stCount) : 0;

        return {
          enrollment_id: e.id,
          enrollment_start: e.start_date,
          group_id: e.groups.id,
          name: e.groups.name,
          days: e.groups.days,
          time: e.groups.time,
          room: e.groups.room || 'Asosiy xona',
          course_id: e.groups.course_id || e.groups.courses?.id,
          course_name: e.groups.courses?.name || 'Asosiy kurs',
          course_price: Number(e.groups.courses?.price) || 0,
          teacher_name: e.groups.teachers?.name || 'Tayinlanmagan',
          teacher_phone: e.groups.teachers?.phone || '—',
          teacher_subject: e.groups.teachers?.subject || '—',
          total_score: totalScore,
          avg_score: avgScore,
          student_count: stCount
        };
      });

    // 3. Davomat tarixi (attendance)
    const { data: attData, error: attErr } = await supabase
      .from('attendance')
      .select(`
        id, date, status, group_id,
        groups (name)
      `)
      .eq('student_id', studentId)
      .order('date', { ascending: false });

    if (attErr) throw attErr;

    const attendanceRecords = (attData || []).map(a => ({
      id: a.id,
      date: a.date,
      status: a.status, // 'keldi' | 'kelmadi' | 'sababli'
      group_id: a.group_id,
      group_name: a.groups?.name || 'Guruh'
    }));

    // 4. To'lovlar tarixi (payments)
    const { data: payData, error: payErr } = await supabase
      .from('payments')
      .select('*')
      .eq('student_id', studentId)
      .order('date', { ascending: false });

    if (payErr) throw payErr;

    const payments = payData || [];

    // Hisob-kitoblar (Statistika)
    const totalLessons = attendanceRecords.length;
    const attendedLessons = attendanceRecords.filter(a => a.status === 'keldi').length;
    const missedLessons = attendanceRecords.filter(a => a.status === 'kelmadi').length;
    const excusedLessons = attendanceRecords.filter(a => a.status === 'sababli').length;
    const attendancePercentage = totalLessons > 0 ? Math.round((attendedLessons / totalLessons) * 100) : 100;

    // Joriy oy hisob-kitobi (YYYY-MM)
    const currentMonth = getLocalMonthString();
    const totalMonthlyCost = groups.reduce((sum, g) => sum + g.course_price, 0);

    const currentMonthPayments = payments
      .filter(p => p.month === currentMonth || (p.date && p.date.startsWith(currentMonth)))
      .reduce((sum, p) => sum + Number(p.amount || 0), 0);

    const allTimePaid = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const currentMonthBalance = currentMonthPayments - totalMonthlyCost; // agar manfiy bo'lsa qarzdorlik

    return {
      student,
      groups,
      attendance: attendanceRecords,
      payments,
      stats: {
        totalGroups: groups.length,
        totalLessons,
        attendedLessons,
        missedLessons,
        excusedLessons,
        attendancePercentage,
        currentMonth,
        totalMonthlyCost,
        currentMonthPayments,
        currentMonthBalance,
        allTimePaid
      }
    };
  } catch (err) {
    console.error('fetchStudentDashboardData error:', err);
    throw err;
  }
}

/**
 * Guruh bo'yicha reytingni olish (Group Leaderboard)
 * 1-o'rinda Supabase RPC 'get_group_leaderboard' ni chaqiradi.
 * Agar RPC hali o'rnatilmagan bo'lsa (fallback), client-side hisoblaydi.
 */
export async function fetchGroupLeaderboard(groupId) {
  if (!supabase || !groupId) return [];

  // 1. Supabase RPC orqali
  try {
    const { data, error } = await supabase.rpc('get_group_leaderboard', {
      p_group_id: Number(groupId)
    });
    if (!error && Array.isArray(data) && data.length > 0) {
      return data;
    }
  } catch (rpcErr) {
    console.warn('get_group_leaderboard RPC error, falling back to client calculation:', rpcErr);
  }

  // 2. Fallback: Client-side calculation
  try {
    const { data: enrData } = await supabase
      .from('enrollments')
      .select('student_id, students(id, name, phone, status)')
      .eq('group_id', groupId);

    const validStudents = (enrData || [])
      .filter(e => e.students && e.students.status !== 'inactive')
      .map(e => e.students);

    if (validStudents.length === 0) return [];

    const studentIds = validStudents.map(s => s.id);

    // Attendance
    const { data: attData } = await supabase
      .from('attendance')
      .select('student_id, status')
      .eq('group_id', groupId)
      .in('student_id', studentIds);

    // Grades (if table exists)
    let gradesData = [];
    try {
      const { data: gData } = await supabase
        .from('grades')
        .select('student_id, score')
        .eq('group_id', groupId)
        .in('student_id', studentIds);
      gradesData = gData || [];
    } catch (e) {}

    const calculated = validStudents.map(st => {
      const stAtt = (attData || []).filter(a => a.student_id === st.id);
      const totalLessons = stAtt.length;
      const attendedCount = stAtt.filter(a => a.status === 'keldi').length;
      const attendanceRate = totalLessons > 0 ? Math.round((attendedCount / totalLessons) * 100) : 100;

      const stGrades = gradesData.filter(g => g.student_id === st.id);
      const totalGradePoints = stGrades.reduce((sum, g) => sum + Number(g.score || 0), 0);
      const avgGrade = stGrades.length > 0 ? Math.round((totalGradePoints / stGrades.length) * 10) / 10 : 0;

      const totalScore = totalGradePoints;

      return {
        student_id: st.id,
        student_name: st.name,
        phone: st.phone,
        group_id: Number(groupId),
        total_score: totalScore,
        avg_grade: avgGrade,
        grade_count: stGrades.length,
        attendance_rate: attendanceRate,
        attended_count: attendedCount,
        total_lessons: totalLessons,
        grades_count: stGrades.length
      };
    });

    calculated.sort((a, b) => b.total_score - a.total_score || b.attendance_rate - a.attendance_rate || a.student_name.localeCompare(b.student_name));

    return calculated.map((item, index) => ({
      ...item,
      rank: index + 1
    }));
  } catch (err) {
    console.error('fetchGroupLeaderboard error:', err);
    return [];
  }
}

/**
 * Yo'nalish (kurs) bo'yicha reytingni olish (Course Leaderboard)
 */
export async function fetchCourseLeaderboard(courseId) {
  if (!supabase || !courseId) return [];

  // 1. Supabase RPC orqali
  try {
    const { data, error } = await supabase.rpc('get_course_leaderboard', {
      p_course_id: Number(courseId)
    });
    if (!error && Array.isArray(data) && data.length > 0) {
      return data;
    }
  } catch (rpcErr) {
    console.warn('get_course_leaderboard RPC error, falling back:', rpcErr);
  }

  // 2. Fallback: Client-side calculation across groups of this course
  try {
    const { data: groups } = await supabase
      .from('groups')
      .select('id, name, course_id, courses(name)')
      .eq('course_id', courseId);

    if (!groups || groups.length === 0) return [];
    const groupIds = groups.map(g => g.id);
    const courseName = groups[0]?.courses?.name || 'Kurs';

    const { data: enrData } = await supabase
      .from('enrollments')
      .select('student_id, group_id, students(id, name, phone, status)')
      .in('group_id', groupIds);

    const studentMap = new Map();
    (enrData || []).forEach(e => {
      if (e.students && e.students.status !== 'inactive' && !studentMap.has(e.students.id)) {
        const grp = groups.find(g => g.id === e.group_id);
        studentMap.set(e.students.id, {
          ...e.students,
          group_name: grp?.name || 'Guruh'
        });
      }
    });

    const students = Array.from(studentMap.values());
    if (students.length === 0) return [];

    const studentIds = students.map(s => s.id);

    const { data: attData } = await supabase
      .from('attendance')
      .select('student_id, status')
      .in('group_id', groupIds)
      .in('student_id', studentIds);

    let gradesData = [];
    try {
      const { data: gData } = await supabase
        .from('grades')
        .select('student_id, score')
        .in('group_id', groupIds)
        .in('student_id', studentIds);
      gradesData = gData || [];
    } catch (e) {}

    const calculated = students.map(st => {
      const stAtt = (attData || []).filter(a => a.student_id === st.id);
      const totalLessons = stAtt.length;
      const attendedCount = stAtt.filter(a => a.status === 'keldi').length;
      const attendanceRate = totalLessons > 0 ? Math.round((attendedCount / totalLessons) * 100) : 100;

      const stGrades = gradesData.filter(g => g.student_id === st.id);
      const totalGradePoints = stGrades.reduce((sum, g) => sum + Number(g.score || 0), 0);
      const avgGrade = stGrades.length > 0 ? Math.round((totalGradePoints / stGrades.length) * 10) / 10 : 0;

      const totalScore = totalGradePoints;

      return {
        student_id: st.id,
        student_name: st.name,
        phone: st.phone,
        group_name: st.group_name,
        course_name: courseName,
        total_score: totalScore,
        avg_grade: avgGrade,
        grade_count: stGrades.length,
        attendance_rate: attendanceRate,
        attended_count: attendedCount,
        total_lessons: totalLessons,
        grades_count: stGrades.length
      };
    });

    calculated.sort((a, b) => b.total_score - a.total_score || b.attendance_rate - a.attendance_rate || a.student_name.localeCompare(b.student_name));

    return calculated.map((item, index) => ({
      ...item,
      rank: index + 1
    }));
  } catch (err) {
    console.error('fetchCourseLeaderboard error:', err);
    return [];
  }
}

/**
 * O'quvchining o'z guruh va yo'nalishlaridagi o'rinlarini olish (Student Rank Summary)
 */
export async function fetchStudentRankSummary(studentId, groups = []) {
  if (!studentId) return null;

  try {
    const { data, error } = await supabase.rpc('get_student_rank_summary', {
      p_student_id: Number(studentId)
    });
    if (!error && data && (data.group_ranks?.length > 0 || data.course_ranks?.length > 0)) {
      return data;
    }
  } catch (e) {}

  // Fallback calculation using groups
  try {
    const groupRanks = [];
    const courseRanks = [];
    const processedCourses = new Set();

    for (const g of groups) {
      const gBoard = await fetchGroupLeaderboard(g.group_id);
      const myGRank = gBoard.find(item => Number(item.student_id) === Number(studentId));
      if (myGRank) {
        groupRanks.push({
          group_id: g.group_id,
          group_name: g.name,
          course_name: g.course_name,
          rank: myGRank.rank,
          total_score: myGRank.total_score,
          attendance_rate: myGRank.attendance_rate,
          total_students: gBoard.length
        });
      }

      if (g.course_id && !processedCourses.has(g.course_id)) {
        processedCourses.add(g.course_id);
        const cBoard = await fetchCourseLeaderboard(g.course_id);
        const myCRank = cBoard.find(item => Number(item.student_id) === Number(studentId));
        if (myCRank) {
          courseRanks.push({
            course_id: g.course_id,
            course_name: g.course_name,
            rank: myCRank.rank,
            total_score: myCRank.total_score,
            attendance_rate: myCRank.attendance_rate,
            total_students: cBoard.length
          });
        }
      }
    }

    return {
      student_id: studentId,
      group_ranks: groupRanks,
      course_ranks: courseRanks
    };
  } catch (err) {
    console.error('fetchStudentRankSummary error:', err);
    return null;
  }
}
