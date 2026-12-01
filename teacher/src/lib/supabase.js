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

// O'zbekiston / Mahalliy vaqt bo'yicha YYYY-MM-DD sanasini olish (UTC siljishi xatolarini bartaraf qiladi)
export function getLocalDateString(d = new Date()) {
  const dt = (d instanceof Date && !isNaN(d)) ? d : new Date();
  const year = dt.getFullYear();
  const month = String(dt.getMonth() + 1).padStart(2, '0');
  const day = String(dt.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * O'qituvchiga tegishli barcha guruhlar va ularga biriktirilgan o'quvchilarni olish
 */
export async function fetchTeacherGroupsWithStudents(teacherId) {
  if (!supabase || !teacherId) return [];

  try {
    const { data: gData, error: gError } = await supabase
      .from('groups')
      .select('*, courses(name, price)')
      .eq('teacher_id', teacherId)
      .order('id', { ascending: false });

    if (gError) throw gError;
    if (!gData || gData.length === 0) return [];

    const groupIds = gData.map(g => g.id);
    const { data: enrData } = await supabase
      .from('enrollments')
      .select('*, students(*)')
      .in('group_id', groupIds);

    // Baholar yig'indisini olish (grades)
    let gradesData = [];
    try {
      const { data: gScores } = await supabase
        .from('grades')
        .select('group_id, score')
        .in('group_id', groupIds);
      gradesData = gScores || [];
    } catch (e) {
      console.warn('gradesData fetch error:', e);
    }

    // Davomat ma'lumotlarini olish
    let attData = [];
    try {
      const { data: aRecords } = await supabase
        .from('attendance')
        .select('group_id, status')
        .in('group_id', groupIds)
        .eq('status', 'keldi');
      attData = aRecords || [];
    } catch (e) {
      console.warn('attData fetch error:', e);
    }

    return gData.map(g => {
      const grStudents = (enrData || [])
        .filter(e => e.group_id === g.id && e.students)
        .map(e => ({
          id: e.students.id,
          name: e.students.name,
          phone: e.students.phone,
          parent_phone: e.students.parent_phone,
          notes: e.students.notes,
          start_date: e.start_date,
          group_id: g.id,
          group_name: g.name
        }));

      // Har bir guruhning umumiy bali va o'rtacha bali (baholar asosida)
      const groupGradeScore = gradesData
        .filter(gr => gr.group_id === g.id)
        .reduce((sum, gr) => sum + Number(gr.score || 0), 0);
      const totalScore = groupGradeScore;
      const studentCount = grStudents.length;
      const avgScore = studentCount > 0 ? Math.round(totalScore / studentCount) : 0;

      return {
        id: g.id,
        teacher_id: g.teacher_id,
        name: g.name,
        course_name: g.courses?.name || "Asosiy kurs",
        course_price: g.courses?.price || 0,
        days: g.days,
        time: g.time,
        room: g.room || '—',
        students: grStudents,
        total_score: totalScore,
        avg_score: avgScore
      };
    });
  } catch (err) {
    console.error('fetchTeacherGroupsWithStudents error:', err);
    throw err;
  }
}

/**
 * Tanlangan guruh va sana bo'yicha davomat ma'lumotlarini olish
 */
export async function fetchGroupAttendance(groupId, date) {
  if (!supabase || !groupId || !date) return [];
  try {
    const { data, error } = await supabase
      .from('attendance')
      .select('*')
      .eq('group_id', groupId)
      .eq('date', date);
    if (error) throw error;
    return data || [];
  } catch (err) {
    console.error('fetchGroupAttendance error:', err);
    throw err;
  }
}

/**
 * Davomatni saqlash (Upsert)
 */
export async function saveGroupAttendance(records) {
  if (!supabase || !records || records.length === 0) return [];
  try {
    const { data, error } = await supabase
      .from('attendance')
      .upsert(records, { onConflict: 'student_id,group_id,date' });
    if (error) throw error;
    return data;
  } catch (err) {
    console.error('saveGroupAttendance error:', err);
    throw err;
  }
}

/**
 * Guruh bo'yicha reytingni olish (Teacher)
 */
export async function fetchGroupLeaderboard(groupId) {
  if (!supabase || !groupId) return [];

  // 1. Supabase RPC
  try {
    const { data, error } = await supabase.rpc('get_group_leaderboard', {
      p_group_id: Number(groupId)
    });
    if (!error && Array.isArray(data) && data.length > 0) {
      return data;
    }
  } catch (rpcErr) {
    console.warn('get_group_leaderboard RPC error, falling back:', rpcErr);
  }

  // 2. Client-side fallback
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

    const { data: attData } = await supabase
      .from('attendance')
      .select('student_id, status')
      .eq('group_id', groupId)
      .in('student_id', studentIds);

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
 * O'quvchiga ball qo'yish (Teacher / Admin)
 */
export async function saveStudentGrade({ studentId, groupId, score, type = 'dars', comment = '', date }) {
  if (!supabase || !studentId || !groupId) throw new Error("O'quvchi va guruh tanlanishi shart!");

  const gradeDate = date || getLocalDateString();
  const numScore = Number(score) || 0;

  // 1. Supabase RPC orqali
  try {
    const { data: rpcRes, error: rpcErr } = await supabase.rpc('save_student_grade', {
      p_student_id: Number(studentId),
      p_group_id: Number(groupId),
      p_score: numScore,
      p_type: type,
      p_comment: comment || null,
      p_date: gradeDate
    });
    if (!rpcErr && rpcRes) {
      return rpcRes;
    }
  } catch (rpcErr) {
    console.warn('save_student_grade RPC error, falling back:', rpcErr);
  }

  // 2. Direct insert fallback
  const { data, error } = await supabase
    .from('grades')
    .insert([{
      student_id: Number(studentId),
      group_id: Number(groupId),
      score: numScore,
      type: type,
      comment: comment || null,
      date: gradeDate
    }])
    .select()
    .single();

  if (error) throw error;
  return data;
}

export default supabase;
