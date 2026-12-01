import React, { useState, useEffect, useMemo, useRef } from 'react';
import { api, getLocalDateString, getLocalMonthString } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import { 
  Plus, 
  Trash2, 
  Edit3, 
  AlertCircle, 
  CheckCircle2, 
  Calendar, 
  DollarSign, 
  Search, 
  Filter, 
  Receipt, 
  TrendingDown, 
  CreditCard, 
  Wallet, 
  Image as ImageIcon,
  User,
  UploadCloud,
  X,
  Eye,
  FileText
} from 'lucide-react';

export const PAYMENT_METHODS = [
  { id: 'naqd', label: 'Naqd pul', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { id: 'karta', label: 'Plastik karta', color: 'bg-sky-50 text-sky-700 border-sky-200' }
];

export default function Expenses() {
  const { user } = useAuth();
  const currentAdminName = user?.name || user?.username || 'Admin';

  const currentMonthStr = getLocalMonthString();
  const [selectedMonth, setSelectedMonth] = useState(currentMonthStr);
  const [methodFilter, setMethodFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal holati
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    amount: '',
    date: getLocalDateString(),
    month: currentMonthStr,
    payment_method: 'naqd',
    receipt_image: '',
    notes: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [imageCompressing, setImageCompressing] = useState(false);

  // Chek rasmini to'liq ko'rish modali
  const [viewingReceipt, setViewingReceipt] = useState(null);

  // O'chirish modali
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Alert xabarlar
  const [alertMsg, setAlertMsg] = useState(null);

  const fileInputRef = useRef(null);

  const showAlert = (message, type = 'success') => {
    setAlertMsg({ message, type });
    setTimeout(() => setAlertMsg(null), 4000);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await api.getExpenses(selectedMonth);
      setExpenses(data || []);
    } catch (err) {
      showAlert(err.message || 'Xarajatlarni yuklashda xatolik yuz berdi', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedMonth]);

  // Rasmni ixchamlashtirish va base64 ga o'tkazish
  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setFormError('Faqat rasm fayllari (JPG, PNG, WebP) yuklanishi mumkin!');
      return;
    }

    setImageCompressing(true);
    setFormError('');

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
        setFormData(prev => ({ ...prev, receipt_image: compressedDataUrl }));
        setImageCompressing(false);
      };
      img.onerror = () => {
        setFormError('Rasmni qayta ishlashda xatolik yuz berdi');
        setImageCompressing(false);
      };
      img.src = event.target.result;
    };
    reader.onerror = () => {
      setFormError('Faylni o\'qishda xatolik');
      setImageCompressing(false);
    };
    reader.readAsDataURL(file);
  };

  const openAddModal = () => {
    setEditingExpense(null);
    setFormData({
      title: '',
      amount: '',
      date: getLocalDateString(),
      month: selectedMonth || currentMonthStr,
      payment_method: 'naqd',
      receipt_image: '',
      notes: ''
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (expense) => {
    setEditingExpense(expense);
    setFormData({
      title: expense.title || '',
      amount: String(expense.amount || ''),
      date: expense.date || getLocalDateString(),
      month: expense.month || currentMonthStr,
      payment_method: expense.payment_method === 'karta' ? 'karta' : 'naqd',
      receipt_image: expense.receipt_image || '',
      notes: expense.notes || ''
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSaveExpense = async (e) => {
    e.preventDefault();
    if (!formData.title || !formData.title.trim()) {
      setFormError('Xarajat nomi yoki maqsadini kiriting!');
      return;
    }
    const cleanAmount = Number(String(formData.amount).replace(/\s+/g, '').replace(/,/g, '.'));
    if (!cleanAmount || cleanAmount <= 0 || isNaN(cleanAmount)) {
      setFormError('Iltimos, to\'g\'ri xarajat summasini kiriting!');
      return;
    }

    setSubmitting(true);
    setFormError('');

    try {
      const payload = {
        title: formData.title.trim(),
        amount: cleanAmount,
        date: formData.date,
        month: formData.date ? formData.date.substring(0, 7) : formData.month,
        payment_method: formData.payment_method,
        // Mas'ul shaxs qaysi admin kiritsa o'sha admin bo'ladi
        paid_by: editingExpense?.paid_by || currentAdminName,
        receipt_image: formData.payment_method === 'karta' ? (formData.receipt_image || '') : '',
        notes: formData.notes
      };

      if (editingExpense) {
        await api.updateExpense(editingExpense.id, payload);
        showAlert('Xarajat muvaffaqiyatli tahrirlandi!');
      } else {
        await api.createExpense(payload);
        showAlert('Yangi xarajat muvaffaqiyatli qo\'shildi!');
      }

      setIsModalOpen(false);
      loadData();
    } catch (err) {
      setFormError(err.message || 'Xarajatni saqlashda xatolik yuz berdi');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteExpense = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteExpense(deleteTarget.id);
      showAlert('Xarajat yozuvi muvaffaqiyatli o\'chirildi');
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      showAlert(err.message || 'O\'chirishda xatolik yuz berdi', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const formatSum = (num) => {
    return new Intl.NumberFormat('uz-UZ').format(num || 0) + " so'm";
  };

  // Filtrlangan xarajatlar
  const filteredExpenses = useMemo(() => {
    return expenses.filter(exp => {
      const matchesSearch = 
        (exp.title || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (exp.paid_by || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (exp.notes || '').toLowerCase().includes(searchQuery.toLowerCase());

      const matchesMethod = methodFilter === 'all' || exp.payment_method === methodFilter;

      return matchesSearch && matchesMethod;
    });
  }, [expenses, searchQuery, methodFilter]);

  // Statistik hisoblar
  const totalExpenses = useMemo(() => {
    return filteredExpenses.reduce((acc, e) => acc + (Number(e.amount) || 0), 0);
  }, [filteredExpenses]);

  const cashExpenses = useMemo(() => {
    return filteredExpenses
      .filter(e => e.payment_method === 'naqd')
      .reduce((acc, e) => acc + (Number(e.amount) || 0), 0);
  }, [filteredExpenses]);

  const cardExpenses = useMemo(() => {
    return filteredExpenses
      .filter(e => e.payment_method === 'karta')
      .reduce((acc, e) => acc + (Number(e.amount) || 0), 0);
  }, [filteredExpenses]);

  const receiptsCount = useMemo(() => {
    return filteredExpenses.filter(e => e.payment_method === 'karta' && Boolean(e.receipt_image)).length;
  }, [filteredExpenses]);

  const getPaymentMethodBadge = (method) => {
    const m = PAYMENT_METHODS.find(p => p.id === method) || PAYMENT_METHODS[0];
    return (
      <span className={`px-2 py-0.5 rounded text-[11px] font-medium border ${m.color}`}>
        {m.label}
      </span>
    );
  };

  return (
    <div className="space-y-4">
      {/* Toast Alert */}
      {alertMsg && (
        <div className={`p-3 rounded-md text-xs font-medium flex items-center justify-between shadow-xs border ${
          alertMsg.type === 'error' 
            ? 'bg-rose-50 border-rose-200 text-rose-700' 
            : 'bg-emerald-50 border-emerald-200 text-emerald-800'
        }`}>
          <div className="flex items-center gap-2">
            {alertMsg.type === 'error' ? <AlertCircle className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0" />}
            <span>{alertMsg.message}</span>
          </div>
          <button onClick={() => setAlertMsg(null)} className="text-stone-400 hover:text-stone-700 text-xs font-semibold cursor-pointer ml-3">✕</button>
        </div>
      )}

      {/* Sarlavha & Yangi Xarajat Tugmasi */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-lg border border-stone-200/90 shadow-2xs">
        <div>
          <h2 className="text-base font-semibold text-stone-900 flex items-center gap-2">
            <TrendingDown className="w-5 h-5 text-rose-600" strokeWidth={1.75} />
            O'quv Markaz Xarajatlari Boshqaruvi
          </h2>
          <p className="text-xs text-stone-500 mt-0.5">
            Naqd va plastik karta orqali amalga oshirilgan to'lovlar, chek rasmlari va mas'ul adminlar hisobi
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#1B4332] text-white text-xs font-medium rounded-md hover:bg-[#143326] transition-colors cursor-pointer shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Xarajat Qo'shish</span>
          </button>
        </div>
      </div>

      {/* 4 ta Statistika Kartalari */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white p-4 rounded-lg border border-stone-200/90 shadow-2xs">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">Jami Xarajat</span>
            <Receipt className="w-4 h-4 text-rose-500" strokeWidth={1.5} />
          </div>
          <p className="text-xl font-bold text-rose-600 font-mono tabular-nums">
            {formatSum(totalExpenses)}
          </p>
          <p className="text-[11px] text-stone-400 mt-1">
            {filteredExpenses.length} ta operatsiya bo'yicha
          </p>
        </div>

        <div className="bg-white p-4 rounded-lg border border-stone-200/90 shadow-2xs">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">Naqd Pulda</span>
            <Wallet className="w-4 h-4 text-emerald-600" strokeWidth={1.5} />
          </div>
          <p className="text-xl font-bold text-stone-900 font-mono tabular-nums">
            {formatSum(cashExpenses)}
          </p>
          <p className="text-[11px] text-stone-400 mt-1">
            Kassadan naqd chiqimlar
          </p>
        </div>

        <div className="bg-white p-4 rounded-lg border border-stone-200/90 shadow-2xs">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">Plastik Karta Orqali</span>
            <CreditCard className="w-4 h-4 text-sky-600" strokeWidth={1.5} />
          </div>
          <p className="text-xl font-bold text-stone-900 font-mono tabular-nums">
            {formatSum(cardExpenses)}
          </p>
          <p className="text-[11px] text-stone-400 mt-1">
            Karta to'lovlari hisobi
          </p>
        </div>

        <div className="bg-white p-4 rounded-lg border border-stone-200/90 shadow-2xs">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">Biriktirilgan Cheklar</span>
            <ImageIcon className="w-4 h-4 text-purple-600" strokeWidth={1.5} />
          </div>
          <p className="text-xl font-bold text-stone-900 font-mono tabular-nums">
            {receiptsCount} ta chek
          </p>
          <p className="text-[11px] text-purple-600 font-medium mt-1">
            Karta to'lovlari chek rasmi bilan
          </p>
        </div>
      </div>

      {/* Filtrlash va Qidiruv Paneli */}
      <div className="bg-white p-3.5 rounded-lg border border-stone-200/90 shadow-2xs flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Oy tanlash */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-stone-500 font-medium flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" /> Davr:
            </span>
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="px-2.5 py-1.5 bg-stone-50 border border-stone-200 rounded-md text-xs text-stone-800 focus:outline-none focus:border-[#1B4332]"
            />
            {selectedMonth && (
              <button
                onClick={() => setSelectedMonth('')}
                className="text-[11px] text-stone-500 hover:text-stone-800 underline cursor-pointer"
                title="Barcha oylarni ko'rsatish"
              >
                Barchasi
              </button>
            )}
          </div>

          {/* To'lov usuli filtri */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-stone-500 font-medium flex items-center gap-1">
              <Filter className="w-3.5 h-3.5" /> To'lov usuli:
            </span>
            <select
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value)}
              className="px-2.5 py-1.5 bg-stone-50 border border-stone-200 rounded-md text-xs text-stone-800 focus:outline-none focus:border-[#1B4332]"
            >
              <option value="all">Barcha to'lov usullari</option>
              {PAYMENT_METHODS.map(m => (
                <option key={m.id} value={m.id}>{m.label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Qidiruv */}
        <div className="relative w-full md:w-72">
          <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-2.5" strokeWidth={1.5} />
          <input
            type="text"
            placeholder="Xarajat nomi, mas'ul admin yoki izoh..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-stone-50 border border-stone-200 rounded-md text-xs focus:outline-none focus:border-[#1B4332] text-stone-900"
          />
        </div>
      </div>

      {/* Xarajatlar Jadvali */}
      <div className="bg-white rounded-lg border border-stone-200/90 shadow-2xs overflow-hidden">
        {loading ? (
          <div className="py-12 text-center text-xs text-stone-400">
            <div className="inline-block w-4 h-4 border-2 border-stone-400 border-t-transparent rounded-full animate-spin mb-2" />
            <p>Xarajatlar yuklanmoqda...</p>
          </div>
        ) : filteredExpenses.length === 0 ? (
          <div className="py-14 text-center">
            <Receipt className="w-8 h-8 text-stone-300 mx-auto mb-2" strokeWidth={1.5} />
            <p className="text-xs font-medium text-stone-600">Xarajatlar topilmadi</p>
            <p className="text-[11px] text-stone-400 mt-1 max-w-sm mx-auto">
              Ushbu davr yoki parametrlar bo'yicha hech qanday xarajat yozuvi mavjud emas. Yuqoridagi "Xarajat Qo'shish" tugmasi orqali yangi xarajat kiritishingiz mumkin.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[760px]">
              <thead>
                <tr className="border-b border-stone-200/90 bg-stone-50/75 text-[11px] font-medium text-stone-500 uppercase tracking-wider">
                  <th className="py-2.5 px-3 font-medium">Sana</th>
                  <th className="py-2.5 px-3 font-medium">Xarajat Nomi & Izoh</th>
                  <th className="py-2.5 px-3 font-medium">To'lov Usuli</th>
                  <th className="py-2.5 px-3 font-medium">To'lov Cheki (Rasm)</th>
                  <th className="py-2.5 px-3 font-medium">Mas'ul Admin</th>
                  <th className="py-2.5 px-3 font-medium text-right">Summa</th>
                  <th className="py-2.5 px-3 font-medium text-right w-20">Amallar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-xs text-stone-700">
                {filteredExpenses.map((expense) => (
                  <tr key={expense.id} className="hover:bg-stone-50/60 transition-colors">
                    <td className="py-2.5 px-3 whitespace-nowrap font-mono text-[11px] text-stone-600">
                      {expense.date}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-medium text-stone-900">{expense.title}</div>
                      {expense.notes && (
                        <div className="text-[11px] text-stone-400 mt-0.5 line-clamp-1 italic">
                          {expense.notes}
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {getPaymentMethodBadge(expense.payment_method)}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {expense.payment_method === 'karta' ? (
                        expense.receipt_image ? (
                          <button
                            onClick={() => setViewingReceipt(expense)}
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
                    <td className="py-2.5 px-3 whitespace-nowrap text-stone-700">
                      <div className="inline-flex items-center gap-1.5 font-medium text-[11px] bg-stone-100/80 px-2 py-0.5 rounded text-stone-800">
                        <User className="w-3 h-3 text-stone-500" />
                        <span>{expense.paid_by || currentAdminName}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap text-right font-mono font-semibold text-rose-700 tabular-nums">
                      -{formatSum(expense.amount)}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => openEditModal(expense)}
                          className="p-1 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded transition-colors cursor-pointer"
                          title="Tahrirlash"
                        >
                          <Edit3 className="w-3.5 h-3.5" strokeWidth={1.5} />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(expense)}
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

        {/* Footer info */}
        <div className="px-4 py-2.5 bg-stone-50/75 border-t border-stone-200/90 flex items-center justify-between text-xs text-stone-500">
          <span>Ko'rsatilmoqda: <strong>{filteredExpenses.length}</strong> ta xarajat</span>
          <span className="font-mono text-stone-800 font-semibold">
            Jami: <span className="text-rose-700">-{formatSum(totalExpenses)}</span>
          </span>
        </div>
      </div>

      {/* Qo'shish / Tahrirlash Modali */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingExpense ? "Xarajatni Tahrirlash" : "Yangi Xarajat Qo'shish"}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSaveExpense} className="space-y-3.5">
          {formError && (
            <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded text-xs flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">
              Xarajat nomi yoki maqsadi *
            </label>
            <input
              type="text"
              required
              placeholder="Masalan: Bino oylik ijarasi yoki A4 qog'oz"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-3 py-1.5 bg-stone-50 border border-stone-200 rounded-md text-xs text-stone-900 focus:outline-none focus:border-[#1B4332]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Summasi (so'm) *
              </label>
              <input
                type="text"
                required
                placeholder="Masalan: 350000"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                className="w-full px-3 py-1.5 bg-stone-50 border border-stone-200 rounded-md text-xs font-mono text-stone-900 focus:outline-none focus:border-[#1B4332]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Xarajat sanasi *
              </label>
              <input
                type="date"
                required
                value={formData.date}
                onChange={(e) => {
                  const newDate = e.target.value;
                  setFormData({ 
                    ...formData, 
                    date: newDate, 
                    month: newDate ? newDate.substring(0, 7) : formData.month 
                  });
                }}
                className="w-full px-3 py-1.5 bg-stone-50 border border-stone-200 rounded-md text-xs text-stone-900 focus:outline-none focus:border-[#1B4332]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1.5">
              To'lov usuli *
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setFormData({ ...formData, payment_method: 'naqd' })}
                className={`py-2 px-3 rounded-md border text-xs font-medium flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  formData.payment_method === 'naqd'
                    ? 'border-[#1B4332] bg-[#1B4332]/5 text-[#1B4332] font-semibold ring-1 ring-[#1B4332]'
                    : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                }`}
              >
                <Wallet className="w-3.5 h-3.5" />
                <span>Naqd pul</span>
              </button>

              <button
                type="button"
                onClick={() => setFormData({ ...formData, payment_method: 'karta' })}
                className={`py-2 px-3 rounded-md border text-xs font-medium flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  formData.payment_method === 'karta'
                    ? 'border-[#1B4332] bg-[#1B4332]/5 text-[#1B4332] font-semibold ring-1 ring-[#1B4332]'
                    : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                }`}
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>Plastik karta</span>
              </button>
            </div>
          </div>

          {/* Karta to'lovi uchun chek rasmini yuklash bo'limi */}
          {formData.payment_method === 'karta' && (
            <div className="p-3 bg-stone-50/90 rounded-md border border-stone-200 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-stone-800 flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-purple-600" />
                  To'lov cheki rasmi (Kvitansiya)
                </label>
                {formData.receipt_image && (
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, receipt_image: '' })}
                    className="text-[11px] text-rose-600 hover:text-rose-700 font-medium cursor-pointer"
                  >
                    Rasmni o'chirish
                  </button>
                )}
              </div>

              {formData.receipt_image ? (
                <div className="relative group rounded-md overflow-hidden border border-stone-200 bg-stone-100 max-h-44 flex items-center justify-center">
                  <img
                    src={formData.receipt_image}
                    alt="To'lov cheki"
                    className="object-contain max-h-44 w-full"
                  />
                  <div className="absolute inset-0 bg-stone-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => setViewingReceipt({ title: formData.title, receipt_image: formData.receipt_image })}
                      className="px-2.5 py-1 bg-white text-stone-900 text-xs rounded shadow-xs cursor-pointer flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" /> Ko'rish
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-2.5 py-1 bg-stone-900 text-white text-xs rounded shadow-xs cursor-pointer flex items-center gap-1"
                    >
                      O'zgartirish
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  onClick={() => fileInputRef.current?.click()}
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
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
            </div>
          )}

          {/* Mas'ul admin avtomatik ko'rsatiladi */}
          <div className="p-2.5 bg-stone-100/70 rounded-md border border-stone-200/80 flex items-center justify-between text-xs text-stone-600">
            <span className="flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-stone-500" />
              Mas'ul shaxs:
            </span>
            <span className="font-semibold text-stone-900">
              {editingExpense?.paid_by || currentAdminName} (Joriy admin)
            </span>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">
              Qo'shimcha izoh
            </label>
            <textarea
              rows={2}
              placeholder="Chek raqami yoki xarajat haqida qo'shimcha ma'lumot..."
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full px-3 py-1.5 bg-stone-50 border border-stone-200 rounded-md text-xs text-stone-900 focus:outline-none focus:border-[#1B4332]"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-stone-100">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 rounded-md transition-colors border border-stone-200 cursor-pointer"
            >
              Bekor qilish
            </button>
            <button
              type="submit"
              disabled={submitting || imageCompressing}
              className="px-4 py-1.5 text-xs font-medium text-white bg-[#1B4332] hover:bg-[#143326] rounded-md shadow-xs transition-colors cursor-pointer disabled:opacity-50"
            >
              {submitting ? 'Saqlanmoqda...' : editingExpense ? 'O\'zgarishlarni Saqlash' : 'Xarajatni Kiritish'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Chek Rasmini To'liq Ko'rish Modali */}
      <Modal
        isOpen={Boolean(viewingReceipt)}
        onClose={() => setViewingReceipt(null)}
        title={viewingReceipt?.title ? `To'lov cheki: ${viewingReceipt.title}` : "To'lov cheki rasmi"}
        maxWidth="max-w-2xl"
      >
        {viewingReceipt?.receipt_image ? (
          <div className="space-y-3">
            <div className="max-h-[75vh] overflow-auto rounded-md bg-stone-900 flex items-center justify-center p-2">
              <img
                src={viewingReceipt.receipt_image}
                alt="To'lov cheki rasmi"
                className="max-h-[70vh] max-w-full object-contain rounded"
              />
            </div>
            <div className="flex items-center justify-between text-xs text-stone-500 pt-2 border-t border-stone-100">
              <span>Mas'ul: <strong>{viewingReceipt.paid_by || currentAdminName}</strong></span>
              <a
                href={viewingReceipt.receipt_image}
                download={`chek-${viewingReceipt.id || 'xarajat'}.jpg`}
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

      {/* O'chirish Tasdiqlash Modali */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteExpense}
        title="Xarajatni o'chirish"
        message={`Haqiqatan ham ushbu xarajat yozuvini ("${deleteTarget?.title}", ${formatSum(deleteTarget?.amount)}) o'chirmoqchimisiz? Ushbu amal qaytarilmaydi.`}
        confirmText="O'chirish"
        loading={deleting}
      />
    </div>
  );
}
