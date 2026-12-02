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

function checkSupabase() {
  if (!supabase) {
    throw new Error('Supabase sozlanmagan! Iltimos, o\'ng yuqoridagi "Supabase: Sozlash" tugmasi orqali URL va Anon Keyni kiriting.');
  }
}

// O'zbekiston / Mahalliy vaqt bo'yicha YYYY-MM-DD sanasini olish (UTC siljishi xatolarini bartaraf qiladi)
export function getLocalDateString(d = new Date()) {
  const dt = (d instanceof Date && !isNaN(d)) ? d : new Date();
  const year = dt.getFullYear();
  const month = String(dt.getMonth() + 1).padStart(2, '0');
  const day = String(dt.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getLocalMonthString(d = new Date()) {
  const dt = (d instanceof Date && !isNaN(d)) ? d : new Date();
  const year = dt.getFullYear();
  const month = String(dt.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

// Xavfsiz sonlarni parse qilish yordamchi funksiyasi ("500 000" yoki "500,000" dan NaN bo'lmasligi uchun)
export function parseCleanNumber(val) {
  if (typeof val === 'number') return isNaN(val) ? 0 : val;
  if (!val) return 0;
  const cleaned = String(val).replace(/\s+/g, '').replace(/,/g, '.');
  const num = Number(cleaned);
  return isNaN(num) ? 0 : num;
}

// Joriy admin biriktirilgan filial identifikatorini olish (Filiallar ajratilishi uchun)
export function getCurrentAdminBranchId() {
  try {
    const saved = localStorage.getItem('crm_user');
    if (!saved) return null;
    const u = JSON.parse(saved);
    return u?.branch_id ? Number(u.branch_id) : null;
  } catch {
    return null;
  }
}

// ==========================================
// TO'LIQ REAL SUPABASE API (MOCKSIZ)
// ==========================================
export const api = {
  getConfig: getSupabaseConfig,
  saveConfig: saveSupabaseConfig,
  getBranchId: getCurrentAdminBranchId,

  // 1. Auth (Supabase Auth va Admins jadvali - Filial bog'liqligi bilan)
  login: async (emailOrUsername, password) => {
    checkSupabase();
    const query = emailOrUsername.trim();
    const email = query.includes('@') ? query : `${query}@markaz.uz`;

    // 1. Avval Supabase Auth orqali kirish
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password: password.trim()
    });

    if (!error && data?.user) {
      let branchId = null;
      let branchName = '';

      try {
        const { data: profile } = await supabase
          .from('profiles')
          .select('*, branches(id, name)')
          .eq('id', data.user.id)
          .maybeSingle();

        if (profile) {
          branchId = profile.branch_id || null;
          branchName = profile.branches?.name || '';
        }
      } catch (pe) {
        console.warn('Profile branch fetch warning:', pe);
      }

      // Agar profile'da branch bo'lmasa, admins jadvalidan tekshirish
      if (!branchId) {
        try {
          const { data: admRec } = await supabase
            .from('admins')
            .select('branch_id, branches(id, name)')
            .eq('email', data.user.email)
            .maybeSingle();
          if (admRec) {
            branchId = admRec.branch_id || null;
            branchName = admRec.branches?.name || '';
          }
        } catch {}
      }

      const userObj = {
        id: data.user.id,
        email: data.user.email,
        name: data.user.user_metadata?.name || 'Administrator',
        username: data.user.user_metadata?.name || 'Administrator',
        role: 'admin',
        branch_id: branchId ? Number(branchId) : null,
        branch_name: branchName
      };

      localStorage.setItem('crm_user', JSON.stringify(userObj));
      return { user: userObj, session: data.session, token: data.session?.access_token || 'admin_token' };
    }

    // 2. Agar Supabase Auth bo'lmasa, xavfsiz server RPC orqali yoki sanitizatsiyalangan admins jadvalidan tekshirish
    try {
      const { data: adminRpc, error: rpcErr } = await supabase.rpc('admin_login', {
        p_query: query,
        p_password: password.trim()
      });

      if (!rpcErr && adminRpc) {
        const userObj = {
          id: adminRpc.id,
          email: adminRpc.email,
          name: adminRpc.name,
          username: adminRpc.name,
          role: 'admin',
          branch_id: adminRpc.branch_id ? Number(adminRpc.branch_id) : null,
          branch_name: ''
        };
        localStorage.setItem('crm_user', JSON.stringify(userObj));
        return { user: userObj, token: `admin_${adminRpc.id}` };
      }
    } catch (rpcErr) {}

    // Fallback: Sanitizatsiya qilingan PostgREST so'rovi
    try {
      const cleanQ = query.replace(/[,.()]/g, '');
      const { data: adminRecord } = await supabase
        .from('admins')
        .select('*, branches(id, name)')
        .or(`email.eq.${cleanQ},login.eq.${cleanQ}`)
        .eq('password', password.trim())
        .maybeSingle();

      if (adminRecord) {
        const userObj = {
          id: adminRecord.id,
          email: adminRecord.email,
          name: adminRecord.name,
          username: adminRecord.name,
          role: 'admin',
          branch_id: adminRecord.branch_id ? Number(adminRecord.branch_id) : null,
          branch_name: adminRecord.branches?.name || ''
        };
        localStorage.setItem('crm_user', JSON.stringify(userObj));
        return { user: userObj, token: `admin_${adminRecord.id}` };
      }
    } catch (dbErr) {
      console.warn('Admins table fallback query:', dbErr);
    }

    throw new Error(`Kirishda xatolik: Login yoki parol noto'g'ri (${error?.message || 'Foydalanuvchi topilmadi'})`);
  },

  getMe: async () => {
    const saved = localStorage.getItem('crm_user');
    if (!saved) return null;
    let userObj = null;
    try {
      userObj = JSON.parse(saved);
    } catch {
      return null;
    }

    if (!supabase) {
      return userObj;
    }

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        return userObj;
      }
    } catch (e) {
      // Ignore
    }

    // Admins jadvalidan tekshirish
    try {
      const { data: adminRecord } = await supabase
        .from('admins')
        .select('*')
        .eq('id', userObj.id)
        .maybeSingle();

      if (adminRecord && adminRecord.status !== 'inactive') {
        const updated = {
          ...userObj,
          name: adminRecord.name,
          username: adminRecord.name,
          email: adminRecord.email
        };
        localStorage.setItem('crm_user', JSON.stringify(updated));
        return updated;
      }
    } catch (e) {
      return userObj;
    }

    return userObj;
  },

  logout: async () => {
    try {
      if (supabase) {
        await supabase.auth.signOut();
      }
    } catch (e) {}
    localStorage.removeItem('crm_user');
    localStorage.removeItem('crm_token');
    localStorage.removeItem('admin_session_last_active');
  },

  // 2. Teachers (O'qituvchilar)
  getTeachers: async () => {
    checkSupabase();
    const branchId = getCurrentAdminBranchId();
    let query = supabase
      .from('teachers')
      .select('*, groups(id)')
      .order('id', { ascending: false });

    if (branchId) {
      query = query.or(`branch_id.eq.${branchId},branch_id.is.null`);
    }

    const { data, error } = await query;

    if (error) throw new Error(error.message);

    return (data || []).map(t => ({
      ...t,
      groups_count: t.groups ? t.groups.length : 0
    }));
  },

  createTeacher: async ({ name, phone, subject, login, password }) => {
    checkSupabase();
    const cleanName = name.trim();
    const cleanPhone = phone.trim();
    const cleanSubject = (subject || '').trim() || null;
    const cleanLogin = (login || '').trim().toLowerCase() || null;
    const cleanPassword = (password || '').trim() || null;
    const branchId = getCurrentAdminBranchId();

    const payload = {
      name: cleanName,
      phone: cleanPhone,
      subject: cleanSubject,
      login: cleanLogin,
      password: cleanPassword,
      status: 'active'
    };
    if (branchId) payload.branch_id = branchId;

    const { data, error } = await supabase
      .from('teachers')
      .insert([payload])
      .select('*, groups(id)')
      .single();

    if (error) {
      if (error.code === '42703' || (error.message && (error.message.includes('login') || error.message.includes('password')))) {
        throw new Error(
          "Supabase 'teachers' jadvalida login/password ustunlari mavjud emas. Iltimos, Supabase SQL Editor'da ushbu kodni ishga tushiring:\n" +
          "ALTER TABLE public.teachers ADD COLUMN IF NOT EXISTS login TEXT, ADD COLUMN IF NOT EXISTS password TEXT, ADD COLUMN IF NOT EXISTS subject TEXT;"
        );
      }
      throw new Error(error.message);
    }
    return { ...data, groups_count: 0 };
  },

  updateTeacher: async (id, { name, phone, subject, login, password }) => {
    checkSupabase();
    const payload = {
      name: name.trim(),
      phone: phone.trim(),
      subject: (subject || '').trim() || null,
      status: 'active'
    };
    if (login !== undefined && login !== null) {
      payload.login = login.trim().toLowerCase() || null;
    }
    if (password && password.trim()) {
      payload.password = password.trim();
    }

    const { data, error } = await supabase
      .from('teachers')
      .update(payload)
      .eq('id', id)
      .select('*, groups(id)')
      .single();

    if (error) {
      if (error.code === '42703' || (error.message && (error.message.includes('login') || error.message.includes('password')))) {
        throw new Error(
          "Supabase 'teachers' jadvalida login/password ustunlari mavjud emas. Iltimos, Supabase SQL Editor'da ushbu kodni ishga tushiring:\n" +
          "ALTER TABLE public.teachers ADD COLUMN IF NOT EXISTS login TEXT, ADD COLUMN IF NOT EXISTS password TEXT, ADD COLUMN IF NOT EXISTS subject TEXT;"
        );
      }
      throw new Error(error.message);
    }
    return { ...data, groups_count: data.groups ? data.groups.length : 0 };
  },

  deleteTeacher: async (id) => {
    checkSupabase();
    const { data: grps } = await supabase.from('groups').select('id').eq('teacher_id', id);
    if (grps && grps.length > 0) {
      throw new Error('Ushbu o\'qituvchiga guruhlar biriktirilgan. Avval guruhlarni o\'chiring yoki boshqa o\'qituvchiga bering.');
    }

    const { error } = await supabase.from('teachers').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return { id };
  },

  // 3. Courses (Kurslar)
  getCourses: async () => {
    checkSupabase();
    const { data, error } = await supabase
      .from('courses')
      .select('*, groups(id)')
      .order('id', { ascending: false });

    if (error) throw new Error(error.message);

    return (data || []).map(c => ({
      ...c,
      groups_count: c.groups ? c.groups.length : 0
    }));
  },

  createCourse: async ({ name, price }) => {
    checkSupabase();
    const { data, error } = await supabase
      .from('courses')
      .insert([{ name: name.trim(), price: parseCleanNumber(price) }])
      .select()
      .single();

    if (error) throw new Error(error.message);
    return { ...data, groups_count: 0 };
  },

  updateCourse: async (id, { name, price }) => {
    checkSupabase();
    const { data, error } = await supabase
      .from('courses')
      .update({ name: name.trim(), price: parseCleanNumber(price) })
      .eq('id', id)
      .select('*, groups(id)')
      .single();

    if (error) throw new Error(error.message);
    return { ...data, groups_count: data.groups ? data.groups.length : 0 };
  },

  deleteCourse: async (id) => {
    checkSupabase();
    const { data: grps } = await supabase.from('groups').select('id').eq('course_id', id);
    if (grps && grps.length > 0) {
      throw new Error('Ushbu kursda faol guruhlar mavjud. Avval guruhlarni o\'chiring.');
    }

    const { error } = await supabase.from('courses').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return { id };
  },

  // 4. Groups (Guruhlar)
  getGroups: async () => {
    checkSupabase();
    const branchId = getCurrentAdminBranchId();
    let groupsQuery = supabase
      .from('groups')
      .select(`
        id, name, days, time, course_id, teacher_id, created_at,
        courses (name, price),
        teachers (name, phone),
        enrollments (id, student_id)
      `)
      .order('id', { ascending: false });

    if (branchId) {
      groupsQuery = groupsQuery.or(`branch_id.eq.${branchId},branch_id.is.null`);
    }

    const [groupsRes, gradesRes, attendanceRes] = await Promise.all([
      groupsQuery,
      supabase.from('grades').select('group_id, student_id, score'),
      supabase.from('attendance').select('group_id, student_id, status').eq('status', 'keldi')
    ]);

    if (groupsRes.error) throw new Error(groupsRes.error.message);

    const gradesList = gradesRes.data || [];
    const attList = attendanceRes.data || [];

    return (groupsRes.data || []).map(g => {
      const enrolls = g.enrollments || [];
      const grGradeScore = gradesList
        .filter(gr => gr.group_id === g.id)
        .reduce((sum, gr) => sum + Number(gr.score || 0), 0);
      const totalScore = grGradeScore;
      const studentCount = enrolls.length;
      const avgScore = studentCount > 0 ? Math.round(totalScore / studentCount) : 0;

      return {
        id: g.id,
        name: g.name,
        days: g.days,
        time: g.time,
        course_id: g.course_id,
        teacher_id: g.teacher_id,
        course_name: g.courses?.name || '',
        course_price: g.courses?.price || 0,
        teacher_name: g.teachers?.name || 'Biriktirilmagan',
        teacher_phone: g.teachers?.phone || '',
        student_count: studentCount,
        total_score: totalScore,
        avg_score: avgScore
      };
    });
  },

  getGroup: async (id) => {
    checkSupabase();
    const [groupRes, gradesRes, attendanceRes] = await Promise.all([
      supabase
        .from('groups')
        .select(`
          id, name, days, time, course_id, teacher_id, created_at,
          courses (name, price),
          teachers (name, phone),
          enrollments (
            id, start_date, student_id,
            students (id, name, phone, parent_phone)
          )
        `)
        .eq('id', id)
        .single(),
      supabase.from('grades').select('id, student_id, score, date').eq('group_id', id),
      supabase.from('attendance').select('id, student_id, status, date').eq('group_id', id).eq('status', 'keldi')
    ]);

    if (groupRes.error) throw new Error(groupRes.error.message);
    const data = groupRes.data;

    const studentStats = new Map();
    (gradesRes.data || []).forEach(g => {
      const cur = studentStats.get(g.student_id) || { gradeSum: 0, attendedCount: 0, gradeCount: 0 };
      cur.gradeSum += Number(g.score || 0);
      cur.gradeCount = (cur.gradeCount || 0) + 1;
      studentStats.set(g.student_id, cur);
    });
    (attendanceRes.data || []).forEach(a => {
      const cur = studentStats.get(a.student_id) || { gradeSum: 0, attendedCount: 0, gradeCount: 0 };
      cur.attendedCount += 1;
      studentStats.set(a.student_id, cur);
    });

    const students = (data.enrollments || []).map(e => {
      const st = e.students || {};
      const sid = st.id || e.student_id;
      const stats = studentStats.get(sid) || { gradeSum: 0, attendedCount: 0, gradeCount: 0 };
      const totalScore = stats.gradeSum;
      const avgGrade = stats.gradeCount > 0 ? Math.round((stats.gradeSum / stats.gradeCount) * 10) / 10 : 0;
      return {
        id: sid,
        name: st.name || "Noma'lum o'quvchi",
        phone: st.phone || '',
        parent_phone: st.parent_phone || '',
        start_date: e.start_date,
        enrollment_id: e.id,
        grade_sum: stats.gradeSum,
        grade_count: stats.gradeCount,
        avg_grade: avgGrade,
        attended_count: stats.attendedCount,
        total_score: totalScore
      };
    }).filter(s => s.id).sort((a, b) => b.total_score - a.total_score);

    students.forEach((s, idx) => {
      s.rank = idx + 1;
    });

    const groupTotalScore = students.reduce((acc, s) => acc + s.total_score, 0);
    const groupAvgScore = students.length > 0 ? Math.round(groupTotalScore / students.length) : 0;
    const totalGradesCount = (gradesRes.data || []).length;
    const totalGradesSum = (gradesRes.data || []).reduce((acc, g) => acc + Number(g.score || 0), 0);
    const groupAvgGrade = totalGradesCount > 0 ? Math.round((totalGradesSum / totalGradesCount) * 10) / 10 : 0;

    return {
      id: data.id,
      name: data.name,
      days: data.days,
      time: data.time,
      course_name: data.courses?.name || '',
      course_price: data.courses?.price || 0,
      teacher_name: data.teachers?.name || 'Biriktirilmagan',
      teacher_phone: data.teachers?.phone || '',
      student_count: students.length,
      total_score: groupTotalScore,
      avg_score: groupAvgScore,
      avg_grade: groupAvgGrade,
      total_grades_count: totalGradesCount,
      topStudents: students.slice(0, 3),
      students
    };
  },

  createGroup: async ({ name, course_id, teacher_id, days, time, room }) => {
    checkSupabase();
    if (!name || !name.trim()) throw new Error('Guruh nomini kiriting');
    if (!course_id) throw new Error('Kursni tanlang');

    const cleanTeacherId = (teacher_id && Number(teacher_id) > 0) ? Number(teacher_id) : null;
    const cleanDays = (days || 'Du-Chor-Jum').trim();
    const cleanTime = (time || '14:00').trim();
    const cleanRoom = (room || '').trim() || null;

    // 1. O'qituvchi vaqt to'qnashuvini tekshirish
    if (cleanTeacherId) {
      const { data: conflictTeacher } = await supabase
        .from('groups')
        .select('id, name')
        .eq('teacher_id', cleanTeacherId)
        .eq('days', cleanDays)
        .eq('time', cleanTime)
        .limit(1);

      if (conflictTeacher && conflictTeacher.length > 0) {
        throw new Error(`Ushbu o'qituvchining "${conflictTeacher[0].name}" guruhi allaqachon ${cleanDays} soat ${cleanTime} ga qo'yilgan!`);
      }
    }

    // 2. Xona to'qnashuvini tekshirish
    if (cleanRoom) {
      const { data: conflictRoom } = await supabase
        .from('groups')
        .select('id, name')
        .eq('room', cleanRoom)
        .eq('days', cleanDays)
        .eq('time', cleanTime)
        .limit(1);

      if (conflictRoom && conflictRoom.length > 0) {
        throw new Error(`"${cleanRoom}" xonasi ${cleanDays} soat ${cleanTime} da "${conflictRoom[0].name}" guruhi tomonidan band!`);
      }
    }

    const branchId = getCurrentAdminBranchId();
    const groupPayload = {
      name: name.trim(),
      course_id: Number(course_id),
      teacher_id: cleanTeacherId,
      days: cleanDays,
      time: cleanTime,
      room: cleanRoom
    };
    if (branchId) groupPayload.branch_id = branchId;

    const { data, error } = await supabase
      .from('groups')
      .insert([groupPayload])
      .select(`
        id, name, days, time, room, course_id, teacher_id,
        courses (name, price),
        teachers (name, phone)
      `)
      .single();

    if (error) throw new Error(error.message);

    return {
      id: data.id,
      name: data.name,
      days: data.days,
      time: data.time,
      room: data.room,
      course_id: data.course_id,
      teacher_id: data.teacher_id,
      course_name: data.courses?.name || '',
      course_price: data.courses?.price || 0,
      teacher_name: data.teachers?.name || 'Biriktirilmagan',
      teacher_phone: data.teachers?.phone || '',
      student_count: 0
    };
  },

  updateGroup: async (id, { name, course_id, teacher_id, days, time, room }) => {
    checkSupabase();
    if (!name || !name.trim()) throw new Error('Guruh nomini kiriting');
    if (!course_id) throw new Error('Kursni tanlang');

    const cleanTeacherId = (teacher_id && Number(teacher_id) > 0) ? Number(teacher_id) : null;
    const cleanDays = (days || 'Du-Chor-Jum').trim();
    const cleanTime = (time || '14:00').trim();
    const cleanRoom = (room || '').trim() || null;

    // 1. O'qituvchi vaqt to'qnashuvini tekshirish (boshqa guruh bilan)
    if (cleanTeacherId) {
      const { data: conflictTeacher } = await supabase
        .from('groups')
        .select('id, name')
        .eq('teacher_id', cleanTeacherId)
        .eq('days', cleanDays)
        .eq('time', cleanTime)
        .neq('id', id)
        .limit(1);

      if (conflictTeacher && conflictTeacher.length > 0) {
        throw new Error(`Ushbu o'qituvchining "${conflictTeacher[0].name}" guruhi ${cleanDays} soat ${cleanTime} da darsga ega!`);
      }
    }

    // 2. Xona to'qnashuvini tekshirish
    if (cleanRoom) {
      const { data: conflictRoom } = await supabase
        .from('groups')
        .select('id, name')
        .eq('room', cleanRoom)
        .eq('days', cleanDays)
        .eq('time', cleanTime)
        .neq('id', id)
        .limit(1);

      if (conflictRoom && conflictRoom.length > 0) {
        throw new Error(`"${cleanRoom}" xonasi ${cleanDays} soat ${cleanTime} da "${conflictRoom[0].name}" guruhi tomonidan band!`);
      }
    }

    const { data, error } = await supabase
      .from('groups')
      .update({
        name: name.trim(),
        course_id: Number(course_id),
        teacher_id: cleanTeacherId,
        days: cleanDays,
        time: cleanTime,
        room: cleanRoom
      })
      .eq('id', id)
      .select(`
        id, name, days, time, room, course_id, teacher_id,
        courses (name, price),
        teachers (name, phone),
        enrollments (id)
      `)
      .single();

    if (error) throw new Error(error.message);

    return {
      id: data.id,
      name: data.name,
      days: data.days,
      time: data.time,
      room: data.room,
      course_id: data.course_id,
      teacher_id: data.teacher_id,
      course_name: data.courses?.name || '',
      course_price: data.courses?.price || 0,
      teacher_name: data.teachers?.name || 'Biriktirilmagan',
      teacher_phone: data.teachers?.phone || '',
      student_count: data.enrollments ? data.enrollments.length : 0
    };
  },

  deleteGroup: async (id) => {
    checkSupabase();
    const { error } = await supabase.from('groups').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return { id };
  },

  // 5. Students (O'quvchilar)
  getStudents: async (search = '') => {
    checkSupabase();
    const branchId = getCurrentAdminBranchId();
    let query = supabase
      .from('students')
      .select(`
        id, name, phone, parent_phone, login, password, must_change_password, created_at,
        enrollments (
          id, start_date, group_id,
          groups (id, name, courses(price))
        )
      `)
      .order('id', { ascending: false });

    if (branchId) {
      query = query.or(`branch_id.eq.${branchId},branch_id.is.null`);
    }

    if (search && search.trim() !== '') {
      const cleanSearch = search.trim().replace(/[,.()]/g, '');
      if (cleanSearch) {
        query = query.or(`name.ilike.%${cleanSearch}%,phone.ilike.%${cleanSearch}%,parent_phone.ilike.%${cleanSearch}%,login.ilike.%${cleanSearch}%`);
      }
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);

    return (data || []).map(s => ({
      id: s.id,
      name: s.name,
      phone: s.phone,
      parent_phone: s.parent_phone,
      login: s.login || '',
      password: s.password || '',
      must_change_password: s.must_change_password ?? true,
      groups: (s.enrollments || []).map(e => ({
        id: e.groups?.id,
        name: e.groups?.name,
        price: e.groups?.courses?.price || 0,
        start_date: e.start_date,
        enrollment_id: e.id
      })).filter(g => g.id)
    }));
  },

  createStudent: async ({ name, phone, parent_phone, login, password, must_change_password = true, group_id, start_date }) => {
    checkSupabase();
    const cleanPhone = phone.trim();
    let cleanParent = parent_phone ? parent_phone.trim() : null;
    if (cleanParent && cleanParent.replace(/\D/g, '').length <= 3) {
      cleanParent = null;
    }

    const branchId = getCurrentAdminBranchId();

    // Telefon raqami bo'yicha filial doirasida yoki umumiy takrorlanishni tekshirish
    let phoneCheck = supabase
      .from('students')
      .select('id, name, phone')
      .eq('phone', cleanPhone);
    if (branchId) {
      phoneCheck = phoneCheck.eq('branch_id', branchId);
    }
    const { data: existing, error: checkErr } = await phoneCheck.maybeSingle();

    if (checkErr) throw new Error(checkErr.message);
    if (existing) {
      throw new Error(`Ushbu telefon (${cleanPhone}) bilan "${existing.name}" ismli o'quvchi allaqachon mavjud!`);
    }

    // Agar login berilgan bo'lsa, login takrorlanishini tekshirish
    const cleanLogin = login ? login.trim() : null;
    if (cleanLogin) {
      const { data: existLogin, error: loginErr } = await supabase
        .from('students')
        .select('id, name, login')
        .eq('login', cleanLogin)
        .maybeSingle();
      if (loginErr) throw new Error(loginErr.message);
      if (existLogin) {
        throw new Error(`"${cleanLogin}" logini bilan "${existLogin.name}" ismli o'quvchi allaqachon mavjud!`);
      }
    }

    const studentPayload = {
      name: name.trim(),
      phone: cleanPhone,
      parent_phone: cleanParent,
      login: cleanLogin,
      password: password ? password.trim() : null,
      must_change_password: Boolean(must_change_password)
    };
    if (branchId) {
      studentPayload.branch_id = branchId;
    }

    const { data: st, error: stErr } = await supabase
      .from('students')
      .insert([studentPayload])
      .select()
      .single();

    if (stErr) throw new Error(stErr.message);

    let groups = [];
    if (group_id) {
      const sDate = start_date || getLocalDateString();
      const { data: enr, error: enrErr } = await supabase
        .from('enrollments')
        .insert([{
          student_id: st.id,
          group_id: Number(group_id),
          start_date: sDate
        }])
        .select('id, groups(id, name, courses(price))')
        .single();

      if (enrErr) {
        console.warn('Guruhga biriktirishda xatolik:', enrErr);
      } else if (enr) {
        groups.push({
          id: enr.groups?.id,
          name: enr.groups?.name,
          price: enr.groups?.courses?.price || 0,
          start_date: sDate,
          enrollment_id: enr.id
        });
      }
    }

    return { ...st, groups };
  },

  updateStudent: async (id, { name, phone, parent_phone, login, password, must_change_password }) => {
    checkSupabase();
    const cleanPhone = phone.trim();
    let cleanParent = parent_phone ? parent_phone.trim() : null;
    if (cleanParent && cleanParent.replace(/\D/g, '').length <= 3) {
      cleanParent = null;
    }

    // Telefon raqami boshqa o'quvchida mavjudligini tekshirish
    const { data: existing, error: checkErr } = await supabase
      .from('students')
      .select('id, name')
      .eq('phone', cleanPhone)
      .neq('id', id)
      .maybeSingle();

    if (checkErr) throw new Error(checkErr.message);
    if (existing) {
      throw new Error(`Ushbu telefon (${cleanPhone}) bilan "${existing.name}" ismli boshqa o'quvchi mavjud!`);
    }

    // Agar login kiritilgan bo'lsa, boshqa o'quvchida takrorlanishini tekshirish
    const cleanLogin = login !== undefined ? (login ? login.trim() : null) : undefined;
    if (cleanLogin) {
      const { data: existLogin, error: loginErr } = await supabase
        .from('students')
        .select('id, name, login')
        .eq('login', cleanLogin)
        .neq('id', id)
        .maybeSingle();
      if (loginErr) throw new Error(loginErr.message);
      if (existLogin) {
        throw new Error(`"${cleanLogin}" logini bilan "${existLogin.name}" ismli boshqa o'quvchi mavjud!`);
      }
    }

    const updatePayload = {
      name: name.trim(),
      phone: cleanPhone,
      parent_phone: cleanParent
    };
    if (cleanLogin !== undefined) {
      updatePayload.login = cleanLogin;
    }
    if (password !== undefined) {
      updatePayload.password = password ? password.trim() : null;
    }
    if (must_change_password !== undefined) {
      updatePayload.must_change_password = Boolean(must_change_password);
    }

    const { data, error } = await supabase
      .from('students')
      .update(updatePayload)
      .eq('id', id)
      .select(`
        id, name, phone, parent_phone, login, password, must_change_password,
        enrollments (
          id, start_date, group_id,
          groups (id, name, courses(price))
        )
      `)
      .single();

    if (error) throw new Error(error.message);

    return {
      ...data,
      groups: (data.enrollments || []).map(e => ({
        id: e.groups?.id,
        name: e.groups?.name,
        price: e.groups?.courses?.price || 0,
        start_date: e.start_date,
        enrollment_id: e.id
      })).filter(g => g.id)
    };
  },

  deleteStudent: async (id) => {
    checkSupabase();
    const { error } = await supabase.from('students').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return { id };
  },

  // 6. Enrollments (Guruhga biriktirish)
  enrollStudent: async ({ student_id, group_id, start_date }) => {
    checkSupabase();
    const sDate = start_date || getLocalDateString();

    const { data, error } = await supabase
      .from('enrollments')
      .insert([{
        student_id: Number(student_id),
        group_id: Number(group_id),
        start_date: sDate
      }])
      .select('id, group_id, groups(name)')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error('O\'quvchi ushbu guruhga allaqachon biriktirilgan');
      }
      throw new Error(error.message);
    }

    return {
      id: data.id,
      student_id,
      group_id,
      group_name: data.groups?.name,
      start_date: sDate
    };
  },

  removeEnrollment: async (id) => {
    checkSupabase();
    const { error } = await supabase.from('enrollments').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return { id };
  },

  // 7. Attendance (Davomat - 2-bosqich)
  getGroupAttendance: async (groupId, date) => {
    checkSupabase();
    // 1. Guruhdagi barcha o'quvchilarni olish
    const { data: enrolls, error: enrErr } = await supabase
      .from('enrollments')
      .select(`
        student_id,
        students (id, name, phone, parent_phone)
      `)
      .eq('group_id', groupId);

    if (enrErr) throw new Error(enrErr.message);

    // 2. Shu sana uchun mavjud davomat yozuvlarini olish
    const { data: records, error: attErr } = await supabase
      .from('attendance')
      .select('*')
      .eq('group_id', groupId)
      .eq('date', date);

    if (attErr) throw new Error(attErr.message);

    const recordMap = new Map();
    (records || []).forEach(r => recordMap.set(r.student_id, r.status));

    // Birlashtirish
    return (enrolls || []).map(e => ({
      student_id: e.students?.id,
      student_name: e.students?.name,
      student_phone: e.students?.phone,
      student_parent_phone: e.students?.parent_phone || '',
      status: recordMap.get(e.students?.id) || 'keldi' // default 'keldi'
    })).filter(s => s.student_id);
  },

  saveAttendance: async (groupId, date, items) => {
    checkSupabase();
    const rows = items.map(item => ({
      student_id: item.student_id,
      group_id: Number(groupId),
      date,
      status: item.status
    }));

    if (rows.length === 0) return [];

    const { data, error } = await supabase
      .from('attendance')
      .upsert(rows, { onConflict: 'student_id,group_id,date' })
      .select();

    if (error) throw new Error(error.message);
    return data;
  },

  // 8. Payments (To'lovlar & Qarzdorlik - 2-bosqich)
  getPayments: async (selectedMonth = '') => {
    checkSupabase();
    const branchId = getCurrentAdminBranchId();

    const runQuery = async (selectFields) => {
      let query = supabase
        .from('payments')
        .select(selectFields)
        .order('date', { ascending: false });

      if (branchId) {
        query = query.or(`branch_id.eq.${branchId},branch_id.is.null`);
      }

      if (selectedMonth && selectedMonth.trim() !== '') {
        query = query.eq('month', selectedMonth.trim());
      }

      return query;
    };

    let { data, error } = await runQuery(`
      id, amount, date, month, payment_method, receipt_image, notes, created_at,
      students (id, name, phone)
    `);

    // Agar bazada receipt_image yoki notes ustuni hali mavjud bo'lmasa, xatoliksiz yuklash
    if (error && error.message) {
      const msg = error.message.toLowerCase();
      if (msg.includes('receipt_image') || msg.includes('notes')) {
        const cols = [
          'id', 'amount', 'date', 'month', 'payment_method', 'created_at',
          ...(msg.includes('receipt_image') ? [] : ['receipt_image']),
          ...(msg.includes('notes') ? [] : ['notes']),
          'students (id, name, phone)'
        ].join(', ');
        const fallbackRes = await runQuery(cols);
        if (fallbackRes.error && fallbackRes.error.message && (fallbackRes.error.message.toLowerCase().includes('receipt_image') || fallbackRes.error.message.toLowerCase().includes('notes'))) {
          const minRes = await runQuery('id, amount, date, month, payment_method, created_at, students (id, name, phone)');
          if (minRes.error) throw new Error(minRes.error.message);
          data = minRes.data;
        } else if (fallbackRes.error) {
          throw new Error(fallbackRes.error.message);
        } else {
          data = fallbackRes.data;
        }
      } else {
        throw new Error(error.message);
      }
    } else if (error) {
      throw new Error(error.message);
    }

    return (data || []).map(p => ({
      id: p.id,
      amount: Number(p.amount),
      date: p.date,
      month: p.month,
      payment_method: p.payment_method || 'naqd',
      receipt_image: p.receipt_image || '',
      notes: p.notes || '',
      student_id: p.students?.id,
      student_name: p.students?.name || 'Noma\'lum o\'quvchi',
      student_phone: p.students?.phone || ''
    }));
  },

  createPayment: async ({ student_id, amount, date, month, payment_method, receipt_image = '', notes }) => {
    checkSupabase();
    const branchId = getCurrentAdminBranchId();
    const cleanAmount = parseCleanNumber(amount);
    const cleanDate = date || getLocalDateString();
    const cleanMonth = month || getLocalMonthString(new Date(cleanDate));
    const cleanMethod = payment_method || 'naqd';
    const cleanReceipt = cleanMethod === 'karta' ? (receipt_image || '') : '';
    const cleanNotes = notes ? notes.trim() : null;

    const payload = {
      student_id: Number(student_id),
      amount: cleanAmount,
      date: cleanDate,
      month: cleanMonth,
      payment_method: cleanMethod
    };
    if (branchId) {
      payload.branch_id = branchId;
    }
    if (cleanNotes) {
      payload.notes = cleanNotes;
    }
    if (cleanReceipt) {
      payload.receipt_image = cleanReceipt;
    }

    const fullSelect = `
      id, amount, date, month, payment_method, receipt_image, notes,
      students (id, name, phone)
    `;

    let { data, error } = await supabase
      .from('payments')
      .insert([payload])
      .select(fullSelect)
      .single();

    if (error && error.message) {
      const msg = error.message.toLowerCase();
      if (msg.includes('receipt_image') && cleanReceipt) {
        throw new Error("Supabase'da payments.receipt_image ustuni yo'q. SQL Editor'da: ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS receipt_image TEXT; buyrug'ini ishga tushiring.");
      }
      if (msg.includes('receipt_image') || msg.includes('notes')) {
        const fallbackPayload = { ...payload };
        if (msg.includes('receipt_image')) delete fallbackPayload.receipt_image;
        if (msg.includes('notes')) delete fallbackPayload.notes;
        const retry = await supabase
          .from('payments')
          .insert([fallbackPayload])
          .select('id, amount, date, month, payment_method, students (id, name, phone)')
          .single();
        data = retry.data;
        error = retry.error;
      }
    }

    if (error) throw new Error(error.message);

    return {
      id: data.id,
      amount: Number(data.amount),
      date: data.date,
      month: data.month,
      payment_method: data.payment_method || 'naqd',
      receipt_image: data.receipt_image || '',
      notes: data.notes || '',
      student_id: data.students?.id,
      student_name: data.students?.name || 'Noma\'lum o\'quvchi',
      student_phone: data.students?.phone || ''
    };
  },

  deletePayment: async (id) => {
    checkSupabase();
    const { error } = await supabase.from('payments').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return { id };
  },

  // 8.1 Expenses (Xarajatlar boshqaruvi)
  getExpenses: async (selectedMonth = '') => {
    checkSupabase();
    const branchId = getCurrentAdminBranchId();
    try {
      let query = supabase
        .from('expenses')
        .select('*')
        .order('date', { ascending: false });

      if (branchId) {
        query = query.or(`branch_id.eq.${branchId},branch_id.is.null`);
      }

      if (selectedMonth && selectedMonth.trim() !== '') {
        query = query.eq('month', selectedMonth.trim());
      }

      const { data, error } = await query;
      if (error) {
        console.warn('getExpenses query error (table might not exist yet):', error.message);
        return [];
      }

      return (data || []).map(exp => ({
        id: exp.id,
        title: exp.title,
        amount: Number(exp.amount || 0),
        date: exp.date,
        month: exp.month,
        payment_method: exp.payment_method === 'karta' ? 'karta' : 'naqd',
        paid_by: exp.paid_by || '',
        receipt_image: exp.receipt_image || '',
        notes: exp.notes || '',
        created_at: exp.created_at
      }));
    } catch (err) {
      console.warn('getExpenses error:', err);
      return [];
    }
  },

  createExpense: async ({ title, amount, date, month, payment_method = 'naqd', paid_by = '', receipt_image = '', notes = '' }) => {
    checkSupabase();
    if (!title || !title.trim()) {
      throw new Error('Xarajat nomi yoki maqsadi kiritilishi shart!');
    }
    const cleanAmount = parseCleanNumber(amount);
    if (cleanAmount <= 0) {
      throw new Error('Xarajat summasi 0 dan katta bo\'lishi shart!');
    }

    const branchId = getCurrentAdminBranchId();
    const expDate = date || getLocalDateString();
    const expMonth = month || getLocalMonthString(new Date(expDate));

    // Karta to'lov bo'lsa va chek rasmi kiritilgan bo'lsa saqlanadi
    const cleanMethod = payment_method === 'karta' ? 'karta' : 'naqd';

    const payload = {
      title: title.trim(),
      amount: cleanAmount,
      date: expDate,
      month: expMonth,
      payment_method: cleanMethod,
      paid_by: paid_by?.trim() || '',
      receipt_image: cleanMethod === 'karta' ? (receipt_image || '') : '',
      notes: notes?.trim() || ''
    };
    if (branchId) {
      payload.branch_id = branchId;
    }

    const { data, error } = await supabase
      .from('expenses')
      .insert(payload)
      .select()
      .single();

    if (error) throw new Error(error.message);

    return {
      id: data.id,
      title: data.title,
      amount: Number(data.amount),
      date: data.date,
      month: data.month,
      payment_method: data.payment_method,
      paid_by: data.paid_by,
      receipt_image: data.receipt_image || '',
      notes: data.notes,
      created_at: data.created_at
    };
  },

  updateExpense: async (id, { title, amount, date, month, payment_method, paid_by, receipt_image, notes }) => {
    checkSupabase();
    if (!title || !title.trim()) {
      throw new Error('Xarajat nomi yoki maqsadi kiritilishi shart!');
    }
    const cleanAmount = parseCleanNumber(amount);
    if (cleanAmount <= 0) {
      throw new Error('Xarajat summasi 0 dan katta bo\'lishi shart!');
    }

    const expDate = date || getLocalDateString();
    const expMonth = month || getLocalMonthString(new Date(expDate));
    const cleanMethod = payment_method === 'karta' ? 'karta' : 'naqd';

    const payload = {
      title: title.trim(),
      amount: cleanAmount,
      date: expDate,
      month: expMonth,
      payment_method: cleanMethod,
      paid_by: paid_by?.trim() || '',
      receipt_image: cleanMethod === 'karta' ? (receipt_image || '') : '',
      notes: notes?.trim() || ''
    };

    const { data, error } = await supabase
      .from('expenses')
      .update(payload)
      .eq('id', id)
      .select()
      .single();

    if (error) throw new Error(error.message);

    return {
      id: data.id,
      title: data.title,
      amount: Number(data.amount),
      date: data.date,
      month: data.month,
      payment_method: data.payment_method,
      paid_by: data.paid_by,
      receipt_image: data.receipt_image || '',
      notes: data.notes,
      created_at: data.created_at
    };
  },

  deleteExpense: async (id) => {
    checkSupabase();
    const { error } = await supabase.from('expenses').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return { id };
  },

  // Qarzdorlarni hisoblash (Tanlangan oy uchun)
  getDebtors: async (targetMonth) => {
    checkSupabase();
    const branchId = getCurrentAdminBranchId();

    // 1. O'quvchilar va ularning guruhlari (kurs narxlari bilan) - Filial bo'yicha
    let studentsQuery = supabase
      .from('students')
      .select(`
        id, name, phone, parent_phone, status,
        enrollments (
          start_date, status,
          groups (id, name, status, courses(name, price))
        )
      `);
    if (branchId) {
      studentsQuery = studentsQuery.or(`branch_id.eq.${branchId},branch_id.is.null`);
    }
    const { data: students, error: stErr } = await studentsQuery;

    if (stErr) throw new Error(stErr.message);

    // 2. Shu oy uchun amalga oshirilgan to'lovlar - Filial bo'yicha
    let payQuery = supabase
      .from('payments')
      .select('student_id, amount')
      .eq('month', targetMonth);
    if (branchId) {
      payQuery = payQuery.or(`branch_id.eq.${branchId},branch_id.is.null`);
    }
    const { data: payments, error: payErr } = await payQuery;

    if (payErr) throw new Error(payErr.message);

    // To'lovlar jamlanmasi
    const paidMap = new Map();
    (payments || []).forEach(p => {
      const current = paidMap.get(p.student_id) || 0;
      paidMap.set(p.student_id, current + Number(p.amount));
    });

    const debtors = [];

    (students || []).forEach(st => {
      if (st.status === 'inactive') return;
      const enrolls = (st.enrollments || []).filter(e => {
        if (e.status === 'inactive') return false;
        if (e.groups?.status === 'inactive') return false;
        if (e.start_date && e.start_date.substring(0, 7) > targetMonth) return false;
        return true;
      });
      if (enrolls.length === 0) return; // Guruhda o'qimaydi

      // Jami talab qilinadigan oylik to'lov (barcha guruhlari narxi yig'indisi)
      let expectedTotal = 0;
      const groupNames = [];

      enrolls.forEach(e => {
        const price = Number(e.groups?.courses?.price || 0);
        expectedTotal += price;
        if (e.groups?.name) groupNames.push(e.groups.name);
      });

      const totalPaid = paidMap.get(st.id) || 0;
      const debtAmount = expectedTotal - totalPaid;

      // Agar qarz bo'lsa (to'lanmagan yoki qisman to'langan)
      if (debtAmount > 0) {
        debtors.push({
          student_id: st.id,
          name: st.name,
          phone: st.phone,
          parent_phone: st.parent_phone,
          groups: groupNames.join(', '),
          expected_amount: expectedTotal,
          paid_amount: totalPaid,
          debt_amount: debtAmount
        });
      }
    });

    return debtors;
  },

  // 9. Leads (Lidlar)
  getLeads: async () => {
    checkSupabase();
    const branchId = getCurrentAdminBranchId();
    let query = supabase
      .from('leads')
      .select('*')
      .order('id', { ascending: false });

    if (branchId) {
      query = query.or(`branch_id.eq.${branchId},branch_id.is.null`);
    }

    const { data, error } = await query;

    if (error) throw new Error(error.message);
    return data || [];
  },

  createLead: async ({ name, phone, course_name, notes, status = 'yangi' }) => {
    checkSupabase();
    const branchId = getCurrentAdminBranchId();
    const payload = {
      name: name.trim(),
      phone: phone.trim(),
      course_name: course_name ? course_name.trim() : 'Aniqlanmagan',
      notes: notes ? notes.trim() : null,
      status: status || 'yangi'
    };
    if (branchId) {
      payload.branch_id = branchId;
    }

    const { data, error } = await supabase
      .from('leads')
      .insert([payload])
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  },

  updateLead: async (id, { name, phone, course_name, notes, status }) => {
    checkSupabase();
    const updateObj = {};
    if (name !== undefined) updateObj.name = name.trim();
    if (phone !== undefined) updateObj.phone = phone.trim();
    if (course_name !== undefined) updateObj.course_name = course_name ? course_name.trim() : null;
    if (notes !== undefined) updateObj.notes = notes ? notes.trim() : null;
    if (status !== undefined) updateObj.status = status;

    const { data, error } = await supabase
      .from('leads')
      .update(updateObj)
      .eq('id', id)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  },

  updateLeadStatus: async (id, status) => {
    checkSupabase();
    const { data, error } = await supabase
      .from('leads')
      .update({ status })
      .eq('id', id)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  },

  deleteLead: async (id) => {
    checkSupabase();
    const { error } = await supabase.from('leads').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return { id };
  },

  convertLeadToStudent: async (lead) => {
    checkSupabase();
    const branchId = getCurrentAdminBranchId();
    const phone = lead.phone.trim();

    // Telefon orqali avval tekshirish
    let checkQuery = supabase
      .from('students')
      .select('id, name, phone')
      .eq('phone', phone);
    if (branchId) {
      checkQuery = checkQuery.or(`branch_id.eq.${branchId},branch_id.is.null`);
    }
    const { data: existing, error: checkErr } = await checkQuery.maybeSingle();

    if (checkErr) throw new Error(checkErr.message);
    if (existing) {
      throw new Error(`Ushbu telefon (${phone}) bilan "${existing.name}" ismli o'quvchi allaqachon mavjud!`);
    }

    const payload = {
      name: lead.name.trim(),
      phone: phone,
      notes: `Liddan aylantirildi. Kurs: ${lead.course_name || 'Aniqlanmagan'}${lead.notes ? ' | ' + lead.notes : ''}`
    };
    if (branchId) {
      payload.branch_id = branchId;
    }

    const { data, error } = await supabase
      .from('students')
      .insert([payload])
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  },

  getDashboardData: async () => {
    checkSupabase();
    const branchId = getCurrentAdminBranchId();
    const currentMonth = getLocalMonthString();

    let studentsQuery = supabase.from('students').select('id', { count: 'exact' });
    let leadsQuery = supabase.from('leads').select('*').order('id', { ascending: false });
    let groupsQuery = supabase.from('groups').select(`
      id, name, days, time, room, status,
      courses (name, price),
      teachers (name, phone),
      enrollments (id)
    `);
    let paymentsQuery = supabase.from('payments').select('amount').eq('month', currentMonth);
    let expensesQuery = supabase.from('expenses').select('amount').eq('month', currentMonth);

    if (branchId) {
      studentsQuery = studentsQuery.or(`branch_id.eq.${branchId},branch_id.is.null`);
      leadsQuery = leadsQuery.or(`branch_id.eq.${branchId},branch_id.is.null`);
      groupsQuery = groupsQuery.or(`branch_id.eq.${branchId},branch_id.is.null`);
      paymentsQuery = paymentsQuery.or(`branch_id.eq.${branchId},branch_id.is.null`);
      expensesQuery = expensesQuery.or(`branch_id.eq.${branchId},branch_id.is.null`);
    }

    const [studentsRes, leadsRes, groupsRes, debtorsData, paymentsRes, expensesRes] = await Promise.all([
      studentsQuery,
      leadsQuery,
      groupsQuery,
      api.getDebtors(currentMonth).catch(() => []),
      paymentsQuery,
      expensesQuery
    ]);

    const totalStudents = studentsRes.count ?? (studentsRes.data?.length || 0);
    const leads = leadsRes.data || [];
    const newLeads = leads.filter(l => l.status === 'yangi');
    const debtorsCount = debtorsData ? debtorsData.length : 0;
    const groups = (groupsRes.data || []).map(g => ({
      id: g.id,
      name: g.name,
      days: g.days,
      time: g.time,
      room: g.room,
      course_name: g.courses?.name || '',
      teacher_name: g.teachers?.name || '',
      teacher_phone: g.teachers?.phone || '',
      student_count: g.enrollments ? g.enrollments.length : 0
    }));

    const recentNewLeads = newLeads.slice(0, 5);
    const monthlyRevenue = (paymentsRes?.data || []).reduce((acc, p) => acc + Number(p.amount || 0), 0);
    const monthlyExpenses = (expensesRes?.data || []).reduce((acc, e) => acc + Number(e.amount || 0), 0);

    return {
      totalStudents,
      newLeadsCount: newLeads.length,
      debtorsCount,
      totalGroups: groups.length,
      groups,
      recentNewLeads,
      monthlyRevenue,
      monthlyExpenses,
      netProfit: monthlyRevenue - monthlyExpenses,
      currentMonth
    };
  }
};
