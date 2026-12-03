import React, { useState, useEffect, useRef } from 'react';
import { api, getLocalDateString, getLocalMonthString } from '../api/client';
import { compressReceiptImage } from '../lib/image';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import { 
  Plus, 
  Trash2, 
  AlertCircle, 
  CheckCircle2, 
  Calendar, 
  DollarSign, 
  UserX,
  CreditCard,
  Wallet,
  Image as ImageIcon,
  UploadCloud,
  Eye,
  ChevronDown,
  X,
  Check,
  Search
} from 'lucide-react';

export default function Payments() {
  const [activeTab, setActiveTab] = useState('history');
  
  const currentMonthStr = getLocalMonthString();
  const [selectedMonth, setSelectedMonth] = useState(currentMonthStr);

  const [payments, setPayments] = useState([]);
  const [debtors, setDebtors] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  // Yangi to'lov modali
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    student_id: '',
    amount: '',
    date: getLocalDateString(),
    month: currentMonthStr,
    payment_method: 'naqd',
    receipt_image: '',
    notes: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [imageCompressing, setImageCompressing] = useState(false);
  const [formError, setFormError] = useState('');
  const [viewingReceipt, setViewingReceipt] = useState(null);
  const fileInputRef = useRef(null);
  const [studentSearch, setStudentSearch] = useState('');
  const [isStudentDropdownOpen, setIsStudentDropdownOpen] = useState(false);
  const [highlightedStudentIndex, setHighlightedStudentIndex] = useState(0);
  const studentDropdownRef = useRef(null);
  const studentInputRef = useRef(null);

  // O'chirish
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Xabarlar
  const [alertMsg, setAlertMsg] = useState(null);

  const showAlert = (message, type = 'success') => {
    setAlertMsg({ message, type });
    setTimeout(() => setAlertMsg(null), 4000);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [payData, debtData, studData] = await Promise.all([
        api.getPayments(selectedMonth),
        api.getDebtors(selectedMonth),
        api.getStudents()
      ]);
      setPayments(payData || []);
      setDebtors(debtData || []);
      setStudents(studData || []);
    } catch (err) {
      showAlert(err.message || 'Ma\'lumotlarni yuklashda xatolik', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedMonth]);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (studentDropdownRef.current && !studentDropdownRef.current.contains(e.target)) {
        setIsStudentDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const formatStudentLabel = (student) =>
    student ? `${student.name}${student.phone ? ` (${student.phone})` : ''}` : '';

  const selectedStudent = students.find((s) => String(s.id) === String(formData.student_id));
  const normalizedStudentQuery = studentSearch.trim().toLowerCase();
  const isExactSelectedLabel =
    selectedStudent && studentSearch === formatStudentLabel(selectedStudent);
  const filteredStudents =
    !normalizedStudentQuery || isExactSelectedLabel
      ? students
      : students.filter((s) => {
          const name = (s.name || '').toLowerCase();
          const phone = (s.phone || '').toLowerCase();
          return name.includes(normalizedStudentQuery) || phone.includes(normalizedStudentQuery);
        });

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImageCompressing(true);
    setFormError('');
    try {
      const compressedDataUrl = await compressReceiptImage(file);
      setFormData(prev => ({ ...prev, receipt_image: compressedDataUrl }));
    } catch (err) {
      setFormError(err.message || 'Rasmni qayta ishlashda xatolik yuz berdi');
    } finally {
      setImageCompressing(false);
      e.target.value = '';
    }
  };

  const openPaymentModal = (defaultStudentId = '', defaultAmount = '') => {
    const preselectedId = defaultStudentId ? String(defaultStudentId) : '';
    const preselectedStudent = preselectedId
      ? students.find((s) => String(s.id) === preselectedId)
      : null;

    setFormData({
      student_id: preselectedId,
      amount: defaultAmount ? String(defaultAmount) : '',
      date: getLocalDateString(),
      month: selectedMonth,
      payment_method: 'naqd',
      receipt_image: '',
      notes: ''
    });
    setStudentSearch(formatStudentLabel(preselectedStudent));
    setIsStudentDropdownOpen(false);
    setHighlightedStudentIndex(0);
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSelectStudent = (student) => {
    setFormData((prev) => ({ ...prev, student_id: String(student.id) }));
    setStudentSearch(formatStudentLabel(student));
    setIsStudentDropdownOpen(false);
    setHighlightedStudentIndex(0);
  };

  const handleStudentInputChange = (e) => {
    const nextValue = e.target.value;
    setStudentSearch(nextValue);
    setFormData((prev) => (prev.student_id ? { ...prev, student_id: '' } : prev));
    setIsStudentDropdownOpen(true);
    setHighlightedStudentIndex(0);
  };

  const handleStudentInputKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!isStudentDropdownOpen) {
        setIsStudentDropdownOpen(true);
        return;
      }
      setHighlightedStudentIndex((prev) =>
        filteredStudents.length ? (prev + 1) % filteredStudents.length : 0
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isStudentDropdownOpen) {
        setIsStudentDropdownOpen(true);
        return;
      }
      setHighlightedStudentIndex((prev) =>
        filteredStudents.length ? (prev - 1 + filteredStudents.length) % filteredStudents.length : 0
      );
    } else if (e.key === 'Enter' && isStudentDropdownOpen) {
      if (filteredStudents[highlightedStudentIndex]) {
        e.preventDefault();
        handleSelectStudent(filteredStudents[highlightedStudentIndex]);
      }
    } else if (e.key === 'Escape' && isStudentDropdownOpen) {
      e.preventDefault();
      e.stopPropagation();
      setIsStudentDropdownOpen(false);
    }
  };

  const handleSavePayment = async (e) => {
    e.preventDefault();
    const cleanAmount = Number(String(formData.amount).replace(/\s+/g, '').replace(/,/g, '.'));
    if (!formData.student_id || !cleanAmount || cleanAmount <= 0 || isNaN(cleanAmount)) {
      setFormError('O\'quvchini tanlang va to\'g\'ri to\'lov summasini kiriting');
      return;
    }

    setSubmitting(true);
    setFormError('');
    try {
      await api.createPayment({
        ...formData,
        amount: cleanAmount,
        receipt_image: formData.payment_method === 'karta' ? (formData.receipt_image || '') : ''
      });
      showAlert('To\'lov muvaffaqiyatli qabul qilindi!');
      setIsModalOpen(false);
      loadData();
    } catch (err) {
      setFormError(err.message || 'To\'lovni saqlashda xatolik');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeletePayment = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deletePayment(deleteTarget.id);
      showAlert('To\'lov yozuvi o\'chirildi');
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      showAlert(err.message || 'O\'chirishda xatolik', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const formatSum = (num) => {
    return new Intl.NumberFormat('uz-UZ').format(num) + " so'm";
  };

  const totalReceived = payments.reduce((acc, p) => acc + (p.amount || 0), 0);
  const totalDebt = debtors.reduce((acc, d) => acc + (d.debt_amount || 0), 0);

  return (
    <div className="space-y-4">
      {/* Toast Notification */}
      {alertMsg && (
        <div className={`p-3.5 rounded-md flex items-center gap-2.5 text-xs animate-fadeIn ${
          alertMsg.type === 'error' ? 'bg-rose-50 text-rose-800 border border-rose-200/70' : 'bg-emerald-50 text-emerald-800 border border-emerald-200/70'
        }`}>
          <span className={`w-1.5 h-1.5 rounded-full ${alertMsg.type === 'error' ? 'bg-rose-600' : 'bg-emerald-600'}`} />
          <span className="font-medium">{alertMsg.message}</span>
        </div>
      )}

      {/* KPI Kartochkalar (Sokin ikonka, qutisiz, katta raqamlar) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-lg border border-stone-200/90 hover:border-stone-300 transition-colors">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-stone-500 uppercase tracking-wider">Shu oydagi tushum ({selectedMonth})</span>
            <DollarSign className="w-4 h-4 text-stone-400" strokeWidth={1.5} />
          </div>
          <p className="text-2xl font-semibold text-stone-900 tabular-nums">{formatSum(totalReceived)}</p>
          <p className="text-[11px] text-stone-400 mt-2 pt-2 border-t border-stone-100 tabular-nums">{payments.length} ta to'lov qabul qilingan</p>
        </div>

        <div className="bg-white p-4 rounded-lg border border-stone-200/90 hover:border-stone-300 transition-colors">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-stone-500 uppercase tracking-wider">Jami Qarzdorlik ({selectedMonth})</span>
            <UserX className="w-4 h-4 text-stone-400" strokeWidth={1.5} />
          </div>
          <p className="text-2xl font-semibold text-stone-900 tabular-nums">{formatSum(totalDebt)}</p>
          <p className="text-[11px] text-stone-400 mt-2 pt-2 border-t border-stone-100 tabular-nums inline-flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
            {debtors.length} nafar o'quvchi to'liq to'lamagan
          </p>
        </div>

        <div className="bg-white p-4 rounded-lg border border-stone-200/90 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-stone-500 uppercase tracking-wider">Oy bo'yicha filter</span>
            <Calendar className="w-4 h-4 text-stone-400" strokeWidth={1.5} />
          </div>
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="w-full px-2.5 py-1.5 bg-white border border-stone-200 rounded-md text-xs tabular-nums focus:outline-none focus:border-[#1B4332] focus:ring-1 focus:ring-[#1B4332]/20 text-stone-900"
          />
        </div>
      </div>

      {/* Tablar va Yangi to'lov tugmasi */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center p-0.5 bg-stone-100 rounded-md self-start border border-stone-200/60">
          <button
            onClick={() => setActiveTab('history')}
            className={`px-3 py-1.5 rounded text-xs font-medium transition-colors cursor-pointer tabular-nums ${
              activeTab === 'history' 
                ? 'bg-white text-stone-900 shadow-xs' 
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            To'lovlar Tarixi ({payments.length})
          </button>
          <button
            onClick={() => setActiveTab('debtors')}
            className={`px-3 py-1.5 rounded text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 tabular-nums ${
              activeTab === 'debtors' 
                ? 'bg-white text-stone-900 shadow-xs' 
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
            <span>Qarzdorlar Ro'yxati</span>
            {debtors.length > 0 && (
              <span className="px-1.5 py-0.2 rounded text-[10px] bg-stone-100 text-stone-700 border border-stone-200/60">
                {debtors.length}
              </span>
            )}
          </button>
        </div>

        {/* Sahifadagi yagona asosiy tugma */}
        <button
          onClick={() => openPaymentModal()}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-[#1B4332] hover:bg-[#143326] text-white text-xs font-medium rounded-md shadow-xs transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
          <span>Yangi to'lov qabul qilish</span>
        </button>
      </div>

      {/* 1. TO'LOVLAR TARIXI JADVALI */}
      {activeTab === 'history' && (
        <div className="bg-white border border-stone-200/90 rounded-lg overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-stone-400 text-xs">To'lovlar yuklanmoqda...</div>
          ) : payments.length === 0 ? (
            <div className="p-12 text-center text-stone-400 text-xs">
              Ushbu oy ({selectedMonth}) uchun hali to'lovlar qabul qilinmagan.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[850px]">
                <thead className="bg-stone-50 text-stone-500 font-medium uppercase tracking-wider text-[11px] border-b border-stone-200/80 whitespace-nowrap">
                  <tr>
                    <th className="px-4 py-3">№</th>
                    <th className="px-4 py-3">O'quvchi Ismi</th>
                    <th className="px-4 py-3">Telefon</th>
                    <th className="px-4 py-3">Summa</th>
                    <th className="px-4 py-3">Qaysi oy uchun</th>
                    <th className="px-4 py-3">To'lov sanasi</th>
                    <th className="px-4 py-3">Chek (Rasm)</th>
                    <th className="px-4 py-3">Izoh</th>
                    <th className="px-4 py-3 text-right">Amal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-stone-700">
                  {payments.map((pay, index) => (
                    <tr key={pay.id} className="hover:bg-stone-50/70 transition-colors">
                      <td className="px-4 py-3.5 text-stone-400 tabular-nums whitespace-nowrap">{index + 1}</td>
                      <td className="px-4 py-3.5 font-medium text-stone-900 flex items-center gap-2.5 whitespace-nowrap">
                        <div className="w-8 h-8 rounded-full bg-stone-100 text-stone-600 font-medium text-xs flex items-center justify-center shrink-0 border border-stone-200/60">
                          {pay.student_name?.charAt(0).toUpperCase() || 'O'}
                        </div>
                        <span>{pay.student_name}</span>
                      </td>
                      <td className="px-4 py-3.5 text-stone-500 tabular-nums whitespace-nowrap">{pay.student_phone || '—'}</td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="font-semibold text-stone-900 tabular-nums">
                          {formatSum(pay.amount)}
                        </div>
                        <span className={`inline-block px-1.5 py-0.2 rounded text-[10px] font-medium border ${
                          pay.payment_method === 'karta' 
                            ? 'bg-sky-50 text-sky-700 border-sky-200/60' 
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200/60'
                        }`}>
                          {pay.payment_method === 'karta' ? 'Plastik karta' : 'Naqd pul'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-medium text-stone-600 tabular-nums whitespace-nowrap">{pay.month}</td>
                      <td className="px-4 py-3.5 text-stone-500 tabular-nums whitespace-nowrap">{pay.date}</td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {pay.payment_method === 'karta' ? (
                          pay.receipt_image ? (
                            <button
                              type="button"
                              onClick={() => setViewingReceipt(pay)}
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
                          <span className="text-[11px] text-stone-400 italic">Naqd kassa</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-stone-500 whitespace-nowrap">{pay.notes || '—'}</td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <button
                          onClick={() => setDeleteTarget(pay)}
                          title="To'lovni o'chirish"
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
      )}

      {/* 2. QARZDORLAR RO'YXATI JADVALI */}
      {activeTab === 'debtors' && (
        <div className="bg-white border border-stone-200/90 rounded-lg overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-stone-400 text-xs">Qarzdorlar hisoblanmoqda...</div>
          ) : debtors.length === 0 ? (
            <div className="p-12 text-center text-stone-700 font-medium text-xs flex flex-col items-center justify-center gap-2">
              <CheckCircle2 className="w-6 h-6 text-emerald-600" strokeWidth={1.5} />
              <span>Ajoyib! {selectedMonth} oyi uchun hech qanday qarzdorlik mavjud emas!</span>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[900px]">
                <thead className="bg-stone-50 text-stone-500 font-medium uppercase tracking-wider text-[11px] border-b border-stone-200/80 whitespace-nowrap">
                  <tr>
                    <th className="px-4 py-3">№</th>
                    <th className="px-4 py-3">O'quvchi Ismi</th>
                    <th className="px-4 py-3">Telefon</th>
                    <th className="px-4 py-3">Guruhlari</th>
                    <th className="px-4 py-3">Oylik Kurs Narxi</th>
                    <th className="px-4 py-3">To'langan Summa</th>
                    <th className="px-4 py-3">Qarzdorlik</th>
                    <th className="px-4 py-3 text-right">Amal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-stone-700">
                  {debtors.map((d, index) => (
                    <tr key={d.student_id} className="hover:bg-stone-50/70 transition-colors">
                      <td className="px-4 py-3.5 text-stone-400 tabular-nums whitespace-nowrap">{index + 1}</td>
                      <td className="px-4 py-3.5 font-medium text-stone-900 flex items-center gap-2.5 whitespace-nowrap">
                        <div className="w-8 h-8 rounded-full bg-stone-100 text-stone-600 font-medium text-xs flex items-center justify-center shrink-0 border border-stone-200/60">
                          {d.name?.charAt(0).toUpperCase() || 'O'}
                        </div>
                        <span>{d.name}</span>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="text-stone-700 tabular-nums">{d.phone}</div>
                        {d.parent_phone && (
                          <div className="text-[10px] text-stone-400 tabular-nums">Ota-ona: {d.parent_phone}</div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-stone-600 whitespace-nowrap">{d.groups || '—'}</td>
                      <td className="px-4 py-3.5 font-medium text-stone-700 tabular-nums whitespace-nowrap">
                        {formatSum(d.expected_amount)}
                      </td>
                      <td className="px-4 py-3.5 text-stone-700 font-medium tabular-nums whitespace-nowrap">
                        {formatSum(d.paid_amount)}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-rose-700 tabular-nums text-xs">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                          -{formatSum(d.debt_amount)}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        {/* Sokin ikkilamchi tugma */}
                        <button
                          onClick={() => openPaymentModal(String(d.student_id), d.debt_amount)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-stone-50 border border-stone-200 text-stone-700 font-medium rounded text-xs transition-colors cursor-pointer"
                        >
                          <Plus className="w-3 h-3 text-stone-400" strokeWidth={1.5} />
                          <span>To'lov</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Yangi To'lov Qo'shish Modali */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Yangi to'lov qabul qilish"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSavePayment} className="space-y-3.5">
          {formError && (
            <div className="p-2.5 bg-rose-50 border border-rose-200/60 text-rose-700 rounded-md text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.5} />
              <span>{formError}</span>
            </div>
          )}

          <div ref={studentDropdownRef} className="relative">
            <label className="block text-xs font-medium text-stone-700 mb-1">
              O'quvchini tanlang *
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.5} />
              <input
                ref={studentInputRef}
                type="text"
                value={studentSearch}
                onChange={handleStudentInputChange}
                onFocus={() => setIsStudentDropdownOpen(true)}
                onClick={() => setIsStudentDropdownOpen(true)}
                onKeyDown={handleStudentInputKeyDown}
                placeholder="O'quvchi ismi yoki telefonini yozing..."
                autoComplete="off"
                aria-expanded={isStudentDropdownOpen}
                aria-autocomplete="list"
                className="w-full pl-8 pr-14 py-2 bg-white border border-stone-200 rounded-md text-xs focus:outline-none focus:border-[#1B4332] focus:ring-1 focus:ring-[#1B4332]/20 text-stone-900 placeholder:text-stone-400"
              />
              <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
                {studentSearch && (
                  <button
                    type="button"
                    onClick={() => {
                      setStudentSearch('');
                      setFormData((prev) => ({ ...prev, student_id: '' }));
                      setIsStudentDropdownOpen(true);
                      setHighlightedStudentIndex(0);
                      studentInputRef.current?.focus();
                    }}
                    className="p-1 text-stone-400 hover:text-stone-700 rounded transition-colors cursor-pointer"
                    title="Tozalash"
                  >
                    <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setIsStudentDropdownOpen((prev) => !prev);
                    studentInputRef.current?.focus();
                  }}
                  className="p-1 text-stone-400 hover:text-stone-700 rounded transition-colors cursor-pointer"
                  title="Ro'yxatni ochish"
                >
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${isStudentDropdownOpen ? 'rotate-180' : ''}`}
                    strokeWidth={1.5}
                  />
                </button>
              </div>
            </div>

            {isStudentDropdownOpen && (
              <div className="absolute left-0 right-0 top-full mt-1 z-30 bg-white border border-stone-200 rounded-md shadow-lg max-h-52 overflow-y-auto py-1">
                {filteredStudents.length === 0 ? (
                  <div className="px-3 py-2.5 text-xs text-stone-400 text-center">
                    O'quvchi topilmadi
                  </div>
                ) : (
                  filteredStudents.map((s, idx) => {
                    const isSelected = String(s.id) === String(formData.student_id);
                    const isHighlighted = idx === highlightedStudentIndex;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          handleSelectStudent(s);
                        }}
                        onMouseEnter={() => setHighlightedStudentIndex(idx)}
                        className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#1B4332]/10 text-[#1B4332] font-medium'
                            : isHighlighted
                            ? 'bg-stone-100 text-stone-900'
                            : 'text-stone-700 hover:bg-stone-50'
                        }`}
                      >
                        <div className="min-w-0 flex-1 flex items-center justify-between gap-2">
                          <span className="truncate font-medium">{s.name}</span>
                          {s.phone && (
                            <span className="text-[11px] text-stone-400 font-mono tabular-nums shrink-0">
                              {s.phone}
                            </span>
                          )}
                        </div>
                        {isSelected && <Check className="w-3.5 h-3.5 text-[#1B4332] shrink-0" strokeWidth={2} />}
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                To'lov summasi (so'm) *
              </label>
              <input
                type="number"
                required
                min="1000"
                step="1000"
                placeholder="450000"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-stone-200 rounded-md text-xs tabular-nums focus:outline-none focus:border-[#1B4332] focus:ring-1 focus:ring-[#1B4332]/20 text-stone-900"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Qaysi oy uchun *
              </label>
              <input
                type="month"
                required
                value={formData.month}
                onChange={(e) => setFormData({ ...formData, month: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-stone-200 rounded-md text-xs tabular-nums focus:outline-none focus:border-[#1B4332] focus:ring-1 focus:ring-[#1B4332]/20 text-stone-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">
              To'lov sanasi *
            </label>
            <input
              type="date"
              required
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              className="w-full px-3 py-2 bg-white border border-stone-200 rounded-md text-xs tabular-nums focus:outline-none focus:border-[#1B4332] focus:ring-1 focus:ring-[#1B4332]/20 text-stone-900"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">
              To'lov turi *
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setFormData({ ...formData, payment_method: 'naqd', receipt_image: '' })}
                className={`py-2 px-3 rounded-md text-xs font-medium border flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                  formData.payment_method === 'naqd'
                    ? 'bg-emerald-50 border-emerald-600 text-emerald-800 font-semibold'
                    : 'bg-white border-stone-200 text-stone-600 hover:bg-stone-50'
                }`}
              >
                <Wallet className="w-3.5 h-3.5" />
                <span>Naqd pul</span>
              </button>
              <button
                type="button"
                onClick={() => setFormData({ ...formData, payment_method: 'karta' })}
                className={`py-2 px-3 rounded-md text-xs font-medium border flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                  formData.payment_method === 'karta'
                    ? 'bg-sky-50 border-sky-600 text-sky-800 font-semibold'
                    : 'bg-white border-stone-200 text-stone-600 hover:bg-stone-50'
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
                      onClick={() => setViewingReceipt({ student_name: 'Yangi to\'lov cheki', receipt_image: formData.receipt_image, amount: Number(formData.amount) || 0, date: formData.date })}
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

          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1">
              Qo'shimcha izoh (ixtiyoriy)
            </label>
            <input
              type="text"
              placeholder="Masalan: Payme orqali yoki Naqd"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full px-3 py-2 bg-white border border-stone-200 rounded-md text-xs focus:outline-none focus:border-[#1B4332] focus:ring-1 focus:ring-[#1B4332]/20 text-stone-900"
            />
          </div>

          <div className="pt-3 border-t border-stone-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 rounded-md cursor-pointer border border-stone-200"
            >
              Bekor qilish
            </button>
            <button
              type="submit"
              disabled={submitting || imageCompressing}
              className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#1B4332] hover:bg-[#143326] rounded-md shadow-xs transition-colors cursor-pointer disabled:opacity-50"
            >
              {submitting ? 'Saqlanmoqda...' : 'To\'lovni qabul qilish'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Chek Rasmini To'liq Ko'rish Modali */}
      <Modal
        isOpen={Boolean(viewingReceipt)}
        onClose={() => setViewingReceipt(null)}
        title={viewingReceipt?.student_name ? `To'lov cheki: ${viewingReceipt.student_name}` : "To'lov cheki rasmi"}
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
              <span>
                {viewingReceipt.amount ? <strong>{formatSum(viewingReceipt.amount)}</strong> : null}
                {viewingReceipt.date ? ` • ${viewingReceipt.date}` : ''}
              </span>
              <a
                href={viewingReceipt.receipt_image}
                download={`tolov-chek-${viewingReceipt.id || 'rasm'}.jpg`}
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

      {/* O'chirish Dialogi */}
      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeletePayment}
        loading={deleting}
        title="To'lovni o'chirish"
        message={`Rostdan ham "${deleteTarget?.student_name}" o'quvchisi tomonidan to'langan ${formatSum(deleteTarget?.amount || 0)} miqdoridagi to'lov yozuvini o'chirmoqchimisiz?`}
      />
    </div>
  );
}
