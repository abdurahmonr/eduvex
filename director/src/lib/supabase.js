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

export function getLocalMonthString(d = new Date()) {
  const dt = (d instanceof Date && !isNaN(d)) ? d : new Date();
  const year = dt.getFullYear();
  const month = String(dt.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

/**
 * 0. Filiallar (Branches) boshqaruvi
 */
export async function fetchBranches() {
  const defaultBranch = [{ id: 1, name: 'Bosh filial (Asosiy)', address: 'Toshkent', phone: '', status: 'active' }];
  if (!supabase) return defaultBranch;
  try {
    const { data, error } = await supabase
      .from('branches')
      .select('*')
      .order('id', { ascending: true });

    if (error || !data || data.length === 0) {
      return defaultBranch;
    }
    return data;
  } catch (err) {
    console.warn('fetchBranches fallback:', err);
    return defaultBranch;
  }
}

export async function createBranch({ name, address = '', phone = '' }) {
  if (!supabase) throw new Error('Supabase sozlanmagan!');
  if (!name || !name.trim()) throw new Error('Filial nomini kiriting!');

  const { data, error } = await supabase
    .from('branches')
    .insert([{
      name: name.trim(),
      address: address ? address.trim() : null,
      phone: phone ? phone.trim() : null,
      status: 'active'
    }])
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function updateBranch(id, { name, address, phone, status }) {
  if (!supabase) throw new Error('Supabase sozlanmagan!');
  const payload = {};
  if (name !== undefined) payload.name = name.trim();
  if (address !== undefined) payload.address = address ? address.trim() : null;
  if (phone !== undefined) payload.phone = phone ? phone.trim() : null;
  if (status !== undefined) payload.status = status;

  const { data, error } = await supabase
    .from('branches')
    .update(payload)
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function deleteBranch(id) {
  if (!supabase) throw new Error('Supabase sozlanmagan!');
  const { error } = await supabase
    .from('branches')
    .delete()
    .eq('id', id);

  if (error) throw new Error(error.message);
  return { id };
}

/**
 * Yangi admin yaratish (Filialga biriktirgan holda)
 */
export async function createAdminAccount({ name, email, password, branch_id }) {
  const { url, key, isConfigured } = getSupabaseConfig();
  if (!isConfigured || !supabase) {
    throw new Error('Supabase URL va Anon Key sozlanmagan!');
  }

  const branchNum = branch_id ? Number(branch_id) : null;

  // Vaqtinchalik sessiyasiz mijoz
  const tempClient = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false
    }
  });

  const { data: authData, error: authError } = await tempClient.auth.signUp({
    email: email.trim(),
    password: password.trim(),
    options: {
      data: { name: name.trim() }
    }
  });

  if (authError) {
    throw new Error(authError.message);
  }

  const userId = authData.user?.id;
  if (!userId) {
    throw new Error('Foydalanuvchi yaratilmadi (Email tasdiqlash talab qilinishi mumkin)');
  }

  // 1. profiles jadvaliga role: 'admin' qilib yozish
  try {
    const profilePayload = {
      id: userId,
      email: email.trim(),
      name: name.trim(),
      role: 'admin',
      login: email.includes('@') ? email.split('@')[0] : email.trim(),
      password: password.trim(),
      status: 'active'
    };
    if (branchNum) profilePayload.branch_id = branchNum;
    await supabase.from('profiles').upsert(profilePayload);
  } catch (pe) {
    console.warn('Profiles upsert warning:', pe);
  }

  // 2. admins jadvaliga to'liq ma'lumotlar bilan yozish
  const login = email.includes('@') ? email.split('@')[0] : email.trim();
  const adminPayload = {
    name: name.trim(),
    login: login,
    email: email.trim(),
    password: password.trim(),
    role: 'admin',
    status: 'active'
  };
  if (branchNum) adminPayload.branch_id = branchNum;

  const { error: adminTableError } = await supabase.from('admins').insert(adminPayload);

  if (adminTableError) {
    console.warn('Admins table insert warning:', adminTableError);
  }

  return { id: userId, email: email.trim(), name: name.trim(), login, role: 'admin', branch_id: branchNum };
}

/**
 * Mavjud adminlar ro'yxatini olish (Filial bo'yicha filter bilan)
 */
export async function fetchAdmins(branchId = 'all') {
  if (!supabase) return [];
  const isSpecificBranch = branchId && branchId !== 'all';
  const branchNum = Number(branchId);

  // Avval admins jadvalidan branches bilan join qilib qidirish
  try {
    let query = supabase
      .from('admins')
      .select('*, branches(id, name)')
      .order('created_at', { ascending: false });

    if (isSpecificBranch) {
      query = query.eq('branch_id', branchNum);
    }

    const { data: adminsData, error } = await query;
    if (!error && adminsData) {
      return adminsData;
    }
  } catch (e) {
    console.warn('Admins table join fetch fallback:', e);
  }

  // Standart admins jadvalidan olish
  try {
    let query = supabase
      .from('admins')
      .select('*')
      .order('created_at', { ascending: false });

    if (isSpecificBranch) {
      query = query.eq('branch_id', branchNum);
    }

    const { data } = await query;
    if (data && data.length > 0) return data;
  } catch {}

  // Agar admins jadvali bo'sh bo'lsa, profiles jadvalidan olish
  try {
    let query = supabase
      .from('profiles')
      .select('*')
      .eq('role', 'admin')
      .order('created_at', { ascending: false });

    if (isSpecificBranch) {
      query = query.eq('branch_id', branchNum);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return data || [];
  } catch {
    return [];
  }
}

/**
 * Adminni o'chirish
 */
export async function removeAdmin(target) {
  if (!supabase) throw new Error('Supabase sozlanmagan');

  const targetId = typeof target === 'object' ? target.id : target;
  const targetEmail = typeof target === 'object' ? target.email : null;

  // 1. admins jadvalidan o'chirish
  try {
    if (typeof targetId === 'number' || !isNaN(Number(targetId))) {
      await supabase.from('admins').delete().eq('id', Number(targetId));
    }
    if (targetEmail) {
      await supabase.from('admins').delete().eq('email', targetEmail);
    }
  } catch (e) {
    console.warn('Delete from admins table warning:', e);
  }

  // 2. profiles va auth.users dan o'chirish
  try {
    await supabase.from('profiles').delete().eq('id', targetId);
    try {
      await supabase.rpc('delete_user_by_admin', { user_id: targetId });
    } catch {
      await supabase.rpc('delete_user_by_admin', { target_user_id: targetId });
    }
  } catch (err) {
    console.warn('RPC delete user warning:', err);
  }

  return { success: true };
}

/**
 * Direktor Dashboard Statistikasi (Filial bo'yicha yoki Umumiy barcha filiallar)
 */
export async function fetchDirectorDashboardStats(branchId = 'all') {
  const currentMonth = getLocalMonthString();

  if (!supabase) {
    return {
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
      currentMonth
    };
  }

  const isSpecificBranch = branchId && branchId !== 'all';
  const branchNum = Number(branchId);

  try {
    let payQuery = supabase.from('payments').select('student_id, amount, month, date, branch_id').eq('month', currentMonth);
    let stQuery = supabase.from('students').select('id, branch_id', { count: 'exact' });
    let grQuery = supabase.from('groups').select('id, branch_id', { count: 'exact' });
    let ldQuery = supabase.from('leads').select('id, status, branch_id');
    let recentPayQuery = supabase.from('payments').select(`
      id, amount, month, date, payment_method, receipt_image, notes, created_at, branch_id,
      students (id, name, phone)
    `).order('id', { ascending: false }).limit(10);
    let enrQuery = supabase.from('enrollments').select(`
      id, student_id,
      groups (id, branch_id, courses(price))
    `);
    let expQuery = supabase.from('expenses').select('amount, branch_id').eq('month', currentMonth);

    if (isSpecificBranch) {
      const bFilter = branchNum === 1 ? `branch_id.eq.1,branch_id.is.null` : `branch_id.eq.${branchNum}`;
      payQuery = payQuery.or(bFilter);
      stQuery = stQuery.or(bFilter);
      grQuery = grQuery.or(bFilter);
      ldQuery = ldQuery.or(bFilter);
      recentPayQuery = recentPayQuery.or(bFilter);
      expQuery = expQuery.or(bFilter);
    }

    const [payRes, stRes, grRes, ldRes, recentPayResInitial, enrRes, expRes] = await Promise.all([
      payQuery, stQuery, grQuery, ldQuery, recentPayQuery, enrQuery, expQuery
    ]);

    let recentPayRes = recentPayResInitial;
    if (recentPayRes.error && recentPayRes.error.message && (
      recentPayRes.error.message.toLowerCase().includes('receipt_image') ||
      recentPayRes.error.message.toLowerCase().includes('notes')
    )) {
      let fallbackRecent = supabase.from('payments').select(`
        id, amount, month, date, payment_method, created_at, branch_id,
        students (id, name, phone)
      `).order('id', { ascending: false }).limit(10);
      if (isSpecificBranch) {
        const bFilter = branchNum === 1 ? `branch_id.eq.1,branch_id.is.null` : `branch_id.eq.${branchNum}`;
        fallbackRecent = fallbackRecent.or(bFilter);
      }
      recentPayRes = await fallbackRecent;
    }

    // 1. Joriy oydagi jami tushum va xarajat
    const monthlyRevenue = (payRes.data || []).reduce((acc, p) => acc + Number(p.amount || 0), 0);
    const monthlyExpenses = (expRes.data || []).reduce((acc, e) => acc + Number(e.amount || 0), 0);
    const netProfit = monthlyRevenue - monthlyExpenses;
    const profitMargin = monthlyRevenue > 0 ? Math.round((netProfit / monthlyRevenue) * 100) : 0;

    // 2. Joriy oydagi qarzdorlar soni
    const expectedMap = new Map();
    (enrRes.data || []).forEach(e => {
      if (isSpecificBranch && e.groups?.branch_id && e.groups.branch_id !== branchNum) return;
      const stId = e.student_id;
      const price = Number(e.groups?.courses?.price || 0);
      expectedMap.set(stId, (expectedMap.get(stId) || 0) + price);
    });

    const paidMap = new Map();
    (payRes.data || []).forEach(p => {
      const cur = paidMap.get(p.student_id) || 0;
      paidMap.set(p.student_id, cur + Number(p.amount || 0));
    });

    let monthlyDebtorsCount = 0;
    expectedMap.forEach((expected, stId) => {
      const paid = paidMap.get(stId) || 0;
      if (expected - paid > 0) {
        monthlyDebtorsCount++;
      }
    });

    // 3. Jami o'quvchilar va guruhlar soni
    const totalStudents = stRes.count ?? (stRes.data?.length || 0);
    const totalGroups = grRes.count ?? (grRes.data?.length || 0);

    // 4. Jami lidlar va yozildi bo'lganlar
    const allLeads = ldRes.data || [];
    const totalLeads = allLeads.length;
    const convertedLeads = allLeads.filter(l => l.status === 'yozildi').length;

    // 5. Oxirgi 10 ta to'lov
    const recentPayments = (recentPayRes.data || []).map(p => ({
      id: p.id,
      student_name: p.students?.name || 'Noma\'lum o\'quvchi',
      student_phone: p.students?.phone || '',
      amount: Number(p.amount || 0),
      month: p.month,
      date: p.date,
      payment_method: p.payment_method || 'naqd',
      receipt_image: p.receipt_image || '',
      notes: p.notes || '',
      created_at: p.created_at
    }));

    return {
      monthlyRevenue,
      monthlyExpenses,
      netProfit,
      profitMargin,
      monthlyDebtorsCount,
      totalStudents,
      totalGroups,
      totalLeads,
      convertedLeads,
      recentPayments,
      currentMonth
    };
  } catch (err) {
    console.warn('fetchDirectorDashboardStats error:', err);
    throw err;
  }
}

/**
 * 3. Moliya va To'lovlar ro'yxatini olish (Filial bo'yicha filter bilan)
 */
export async function fetchDirectorFinances(branchId = 'all') {
  if (!supabase) return [];
  const isSpecificBranch = branchId && branchId !== 'all';
  const branchNum = Number(branchId);

  try {
    const runFinancesQuery = async (selectFields) => {
      let query = supabase
        .from('payments')
        .select(selectFields)
        .order('id', { ascending: false });

      if (isSpecificBranch) {
        const bFilter = branchNum === 1 ? `branch_id.eq.1,branch_id.is.null` : `branch_id.eq.${branchNum}`;
        query = query.or(bFilter);
      }

      return query;
    };

    let { data, error } = await runFinancesQuery(`
      id, amount, month, date, payment_method, receipt_image, notes, created_at, branch_id,
      students (id, name, phone)
    `);

    if (error && error.message && (
      error.message.toLowerCase().includes('receipt_image') ||
      error.message.toLowerCase().includes('notes')
    )) {
      const msg = error.message.toLowerCase();
      const cols = [
        'id', 'amount', 'month', 'date', 'payment_method', 'created_at', 'branch_id',
        ...(msg.includes('receipt_image') ? [] : ['receipt_image']),
        ...(msg.includes('notes') ? [] : ['notes']),
        'students (id, name, phone)'
      ].join(', ');
      const res = await runFinancesQuery(cols);
      if (res.error && res.error.message && (res.error.message.toLowerCase().includes('receipt_image') || res.error.message.toLowerCase().includes('notes'))) {
        const minRes = await runFinancesQuery('id, amount, month, date, payment_method, created_at, branch_id, students (id, name, phone)');
        if (minRes.error) throw minRes.error;
        data = minRes.data;
      } else if (res.error) {
        throw res.error;
      } else {
        data = res.data;
      }
    } else if (error) {
      throw error;
    }

    return (data || []).map(p => ({
      id: p.id,
      student_name: p.students?.name || 'Noma\'lum',
      student_phone: p.students?.phone || '',
      amount: Number(p.amount || 0),
      month: p.month,
      date: p.date,
      payment_method: p.payment_method || 'naqd',
      receipt_image: p.receipt_image || '',
      notes: p.notes || '',
      created_at: p.created_at
    }));
  } catch (err) {
    console.error('fetchDirectorFinances error:', err);
    throw err;
  }
}

/**
 * 3.1 Direktor uchun Xarajatlarni olish (Filial bo'yicha filter bilan)
 */
export async function fetchDirectorExpenses(month = '', branchId = 'all') {
  if (!supabase) return [];
  const isSpecificBranch = branchId && branchId !== 'all';
  try {
    let query = supabase
      .from('expenses')
      .select('*')
      .order('date', { ascending: false });

    if (month && month.trim() !== '') {
      query = query.eq('month', month.trim());
    }

    if (isSpecificBranch) {
      const bFilter = Number(branchId) === 1 ? `branch_id.eq.1,branch_id.is.null` : `branch_id.eq.${Number(branchId)}`;
      query = query.or(bFilter);
    }

    const { data, error } = await query;
    if (error) {
      console.warn('fetchDirectorExpenses query error:', error.message);
      return [];
    }
    return (data || []).map(e => ({
      id: e.id,
      title: e.title,
      amount: Number(e.amount || 0),
      date: e.date,
      month: e.month,
      payment_method: e.payment_method === 'karta' ? 'karta' : 'naqd',
      paid_by: e.paid_by || '',
      receipt_image: e.receipt_image || '',
      notes: e.notes || '',
      branch_id: e.branch_id,
      created_at: e.created_at
    }));
  } catch (err) {
    console.error('fetchDirectorExpenses error:', err);
    return [];
  }
}

/**
 * 3.2 Direktor tomonidan Xarajat qo'shish
 */
export async function createDirectorExpense({ title, amount, date, month, payment_method = 'naqd', paid_by = '', receipt_image = '', notes = '', branch_id = null }) {
  if (!supabase) throw new Error('Supabase sozlanmagan!');
  if (!title || !title.trim()) throw new Error('Xarajat nomi yoki maqsadi kiritilishi shart!');
  const cleanAmount = Number(String(amount).replace(/\s+/g, '').replace(/,/g, '.'));
  if (!cleanAmount || cleanAmount <= 0 || isNaN(cleanAmount)) {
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

  if (branch_id && branch_id !== 'all') {
    payload.branch_id = Number(branch_id);
  }

  const { data, error } = await supabase.from('expenses').insert(payload).select().single();
  if (error) throw new Error(error.message);
  return data;
}

/**
 * 3.3 Direktor tomonidan Xarajatni tahrirlash
 */
export async function updateDirectorExpense(id, { title, amount, date, month, payment_method, paid_by, receipt_image, notes }) {
  if (!supabase) throw new Error('Supabase sozlanmagan!');
  if (!title || !title.trim()) throw new Error('Xarajat nomi yoki maqsadi kiritilishi shart!');
  const cleanAmount = Number(String(amount).replace(/\s+/g, '').replace(/,/g, '.'));
  if (!cleanAmount || cleanAmount <= 0 || isNaN(cleanAmount)) {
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

  const { data, error } = await supabase.from('expenses').update(payload).eq('id', id).select().single();
  if (error) throw new Error(error.message);
  return data;
}

/**
 * 3.4 Direktor tomonidan Xarajatni o'chirish
 */
export async function deleteDirectorExpense(id) {
  if (!supabase) throw new Error('Supabase sozlanmagan!');
  const { error } = await supabase.from('expenses').delete().eq('id', id);
  if (error) throw new Error(error.message);
  return { id };
}

/**
 * 4. Qarzdorlar tahlili (Filial bo'yicha filter bilan)
 */
export async function fetchDirectorDebtors(branchId = 'all') {
  const currentMonth = getLocalMonthString();
  if (!supabase) return { currentMonth, debtors: [], totalExpected: 0, totalPaid: 0, totalDebt: 0 };
  const isSpecificBranch = branchId && branchId !== 'all';
  const branchNum = Number(branchId);

  try {
    let enrQuery = supabase.from('enrollments').select(`
      id, student_id, start_date, status,
      groups (id, name, branch_id, status, courses(name, price))
    `);
    let payQuery = supabase.from('payments').select('student_id, amount, month, branch_id').eq('month', currentMonth);
    let stQuery = supabase.from('students').select('id, name, phone, parent_phone, status, branch_id');

    if (isSpecificBranch) {
      const bFilter = branchNum === 1 ? `branch_id.eq.1,branch_id.is.null` : `branch_id.eq.${branchNum}`;
      payQuery = payQuery.or(bFilter);
      stQuery = stQuery.or(bFilter);
    }

    const [enrRes, payRes, stRes] = await Promise.all([enrQuery, payQuery, stQuery]);

    if (enrRes.error) throw enrRes.error;
    if (payRes.error) throw payRes.error;
    if (stRes.error) throw stRes.error;

    // 1. Shu oy uchun to'langan to'lovlarni o'quvchi bo'yicha jamlash
    const paidMap = new Map();
    (payRes.data || []).forEach(p => {
      paidMap.set(p.student_id, (paidMap.get(p.student_id) || 0) + Number(p.amount || 0));
    });

    // 2. O'quvchining barcha guruhlari va umumiy kutilayotgan summasini hisoblash
    const studentEnrollsMap = new Map();
    (enrRes.data || []).forEach(e => {
      if (!e.student_id) return;
      if (e.status === 'inactive') return;
      if (e.groups?.status === 'inactive') return;
      if (e.start_date && e.start_date.substring(0, 7) > currentMonth) return;
      if (isSpecificBranch && e.groups?.branch_id && e.groups.branch_id !== branchNum) return;
      if (!studentEnrollsMap.has(e.student_id)) {
        studentEnrollsMap.set(e.student_id, {
          expected: 0,
          groups: [],
          courses: []
        });
      }
      const item = studentEnrollsMap.get(e.student_id);
      const price = Number(e.groups?.courses?.price || 0);
      item.expected += price;
      if (e.groups?.name) item.groups.push(e.groups.name);
      if (e.groups?.courses?.name) item.courses.push(e.groups.courses.name);
    });

    const studentsMap = new Map();
    (stRes.data || []).forEach(s => studentsMap.set(s.id, s));

    const debtors = [];
    let totalExpected = 0;
    let totalPaid = 0;

    studentEnrollsMap.forEach((enrollInfo, studentId) => {
      const student = studentsMap.get(studentId);
      if (!student || student.status === 'inactive') return;
      if (!student) return;

      const expected = enrollInfo.expected;
      const paid = paidMap.get(studentId) || 0;
      const debt = expected - paid;

      totalExpected += expected;
      totalPaid += paid;

      if (debt > 0) {
        debtors.push({
          id: studentId,
          student_id: studentId,
          name: student.name,
          phone: student.phone,
          parent_phone: student.parent_phone,
          group_name: enrollInfo.groups.join(', ') || '—',
          course_name: enrollInfo.courses.join(', ') || '—',
          price: expected,
          paid,
          debt
        });
      }
    });

    debtors.sort((a, b) => b.debt - a.debt);

    return {
      currentMonth,
      debtors,
      totalExpected,
      totalPaid,
      totalDebt: Math.max(0, totalExpected - totalPaid)
    };
  } catch (err) {
    console.error('fetchDirectorDebtors error:', err);
    throw err;
  }
}

/**
 * 5. O'qituvchilar monitoringi (Filial bo'yicha filter bilan)
 */
export async function fetchDirectorTeachers(branchId = 'all') {
  if (!supabase) return [];
  const isSpecificBranch = branchId && branchId !== 'all';
  const branchNum = Number(branchId);

  try {
    let tQuery = supabase.from('teachers').select('*').order('id', { ascending: false });
    let gQuery = supabase.from('groups').select('id, name, teacher_id, branch_id');

    if (isSpecificBranch) {
      const bFilter = branchNum === 1 ? `branch_id.eq.1,branch_id.is.null` : `branch_id.eq.${branchNum}`;
      tQuery = tQuery.or(bFilter);
      gQuery = gQuery.or(bFilter);
    }

    const [tRes, gRes] = await Promise.all([tQuery, gQuery]);
    if (tRes.error) throw tRes.error;
    const teachers = tRes.data || [];
    const groups = gRes.data || [];

    return teachers.map(t => ({
      ...t,
      groups: groups.filter(g => g.teacher_id === t.id)
    }));
  } catch (err) {
    console.error('fetchDirectorTeachers error:', err);
    throw err;
  }
}

/**
 * 6. Guruhlar va Kurslar (Filial bo'yicha filter bilan)
 */
export async function fetchDirectorGroups(branchId = 'all') {
  if (!supabase) return [];
  const isSpecificBranch = branchId && branchId !== 'all';
  const branchNum = Number(branchId);

  try {
    let gQuery = supabase
      .from('groups')
      .select(`
        id, name, days, time, room, status, created_at, branch_id,
        courses (id, name, price),
        teachers (id, name, phone),
        enrollments (id, student_id)
      `)
      .order('id', { ascending: false });

    if (isSpecificBranch) {
      const bFilter = branchNum === 1 ? `branch_id.eq.1,branch_id.is.null` : `branch_id.eq.${branchNum}`;
      gQuery = gQuery.or(bFilter);
    }

    const [gRes, gradesRes, attRes] = await Promise.all([
      gQuery,
      supabase.from('grades').select('group_id, student_id, score'),
      supabase.from('attendance').select('group_id, student_id, status').eq('status', 'keldi')
    ]);

    if (gRes.error) throw gRes.error;

    const gradesList = gradesRes.data || [];
    const attList = attRes.data || [];

    return (gRes.data || []).map(g => {
      const enrolls = g.enrollments || [];
      const grGradeScore = gradesList
        .filter(gr => gr.group_id === g.id)
        .reduce((sum, gr) => sum + Number(gr.score || 0), 0);
      const totalScore = grGradeScore;
      const avgScore = enrolls.length > 0 ? Math.round(totalScore / enrolls.length) : 0;

      return {
        ...g,
        students_count: enrolls.length,
        total_score: totalScore,
        avg_score: avgScore
      };
    });
  } catch (err) {
    console.error('fetchDirectorGroups error:', err);
    throw err;
  }
}

/**
 * 6.1 Bitta guruh tafsilotlari, o'quvchilari va to'liq reytingi
 */
export async function fetchDirectorGroupDetail(groupId) {
  if (!supabase) return null;
  try {
    const [gRes, gradesRes, attRes] = await Promise.all([
      supabase
        .from('groups')
        .select(`
          id, name, days, time, room, status, created_at,
          courses (id, name, price),
          teachers (id, name, phone),
          enrollments (
            id, student_id, start_date,
            students (id, name, phone, parent_phone)
          )
        `)
        .eq('id', groupId)
        .single(),
      supabase.from('grades').select('id, student_id, score, date').eq('group_id', groupId),
      supabase.from('attendance').select('id, student_id, status, date').eq('group_id', groupId).eq('status', 'keldi')
    ]);

    if (gRes.error) throw gRes.error;
    const group = gRes.data;

    const studentStats = new Map();
    (gradesRes.data || []).forEach(g => {
      const cur = studentStats.get(g.student_id) || { gradeSum: 0, attendedCount: 0, gradeCount: 0 };
      cur.gradeSum += Number(g.score || 0);
      cur.gradeCount = (cur.gradeCount || 0) + 1;
      studentStats.set(g.student_id, cur);
    });
    (attRes.data || []).forEach(a => {
      const cur = studentStats.get(a.student_id) || { gradeSum: 0, attendedCount: 0, gradeCount: 0 };
      cur.attendedCount += 1;
      studentStats.set(a.student_id, cur);
    });

    const enrolledStudents = (group.enrollments || [])
      .map(e => {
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
      })
      .filter(s => s.id)
      .sort((a, b) => b.total_score - a.total_score);

    enrolledStudents.forEach((s, idx) => {
      s.rank = idx + 1;
    });

    const groupTotalScore = enrolledStudents.reduce((acc, s) => acc + s.total_score, 0);
    const groupAvgScore = enrolledStudents.length > 0 ? Math.round(groupTotalScore / enrolledStudents.length) : 0;
    const totalGradesCount = (gradesRes.data || []).length;
    const totalGradesSum = (gradesRes.data || []).reduce((acc, g) => acc + Number(g.score || 0), 0);
    const groupAvgGrade = totalGradesCount > 0 ? Math.round((totalGradesSum / totalGradesCount) * 10) / 10 : 0;

    return {
      ...group,
      students: enrolledStudents,
      students_count: enrolledStudents.length,
      total_score: groupTotalScore,
      avg_score: groupAvgScore,
      avg_grade: groupAvgGrade,
      total_grades_count: totalGradesCount,
      topStudents: enrolledStudents.slice(0, 3)
    };
  } catch (err) {
    console.error('fetchDirectorGroupDetail error:', err);
    throw err;
  }
}

/**
 * 7. Lidlar va Qabul (Filial bo'yicha filter bilan)
 */
export async function fetchDirectorLeads(branchId = 'all') {
  if (!supabase) return [];
  const isSpecificBranch = branchId && branchId !== 'all';
  try {
    let query = supabase
      .from('leads')
      .select('*')
      .order('id', { ascending: false });

    if (isSpecificBranch) {
      const bFilter = Number(branchId) === 1 ? `branch_id.eq.1,branch_id.is.null` : `branch_id.eq.${Number(branchId)}`;
      query = query.or(bFilter);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  } catch (err) {
    console.error('fetchDirectorLeads error:', err);
    throw err;
  }
}

