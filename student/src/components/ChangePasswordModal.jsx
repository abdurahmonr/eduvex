import React, { useState } from 'react';
import { Lock, Eye, EyeOff, ShieldCheck, AlertCircle, CheckCircle2 } from 'lucide-react';
import Modal from './Modal';
import { updateStudentPassword } from '../lib/supabase';

export default function ChangePasswordModal({ isOpen, onClose, studentId, isForced = false, onSuccess }) {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (newPassword.trim().length < 4) {
      setError("Yangi parol kamida 4 ta belgidan iborat bo'lishi kerak!");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Yangi parollar bir-biriga mos kelmadi!");
      return;
    }

    setLoading(true);
    try {
      const updated = await updateStudentPassword(studentId, newPassword);
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        setNewPassword('');
        setConfirmPassword('');
        if (onSuccess) onSuccess(updated);
        onClose();
      }, 1000);
    } catch (err) {
      setError(err.message || "Parolni o'zgartirishda xatolik yuz berdi");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isForced ? "Yangi shaxsiy parol o'rnating" : "Shaxsiy parolni o'zgartirish"}
      maxWidth="max-w-sm"
      preventClose={isForced}
    >
      <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
        {isForced && (
          <div className="p-3 bg-amber-50 border border-amber-200/70 rounded-md text-amber-800 space-y-1">
            <div className="flex items-center gap-1.5 font-semibold">
              <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
              <span>1-martalik vaqtinchalik parol</span>
            </div>
            <p className="text-[11px] leading-relaxed text-amber-700">
              Sizga administrator tomonidan 1-martalik parol berilgan. Shaxsiy kabinetingiz xavfsizligi uchun o'zingiz biladigan yangi maxfiy parol o'rnating.
            </p>
          </div>
        )}

        {error && (
          <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-md flex items-center gap-2">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-md flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-600" />
            <span>Parol muvaffaqiyatli saqlandi!</span>
          </div>
        )}

        <div>
          <label className="block font-medium text-stone-700 mb-1">
            Yangi shaxsiy parol *
          </label>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              required
              minLength={4}
              placeholder="Kamida 4 ta belgi"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full pl-3 pr-8 py-2 bg-white border border-stone-200 rounded-md text-xs font-mono focus:outline-none focus:border-[#1B4332] text-stone-900"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer"
            >
              {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        <div>
          <label className="block font-medium text-stone-700 mb-1">
            Yangi parolni qayta kiriting *
          </label>
          <input
            type={showPassword ? 'text' : 'password'}
            required
            minLength={4}
            placeholder="Parolni tasdiqlang"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full px-3 py-2 bg-white border border-stone-200 rounded-md text-xs font-mono focus:outline-none focus:border-[#1B4332] text-stone-900"
          />
        </div>

        <div className="pt-2 flex items-center justify-end gap-2">
          {!isForced && (
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 text-xs font-medium text-stone-600 hover:bg-stone-50 border border-stone-200 rounded-md cursor-pointer"
            >
              Bekor qilish
            </button>
          )}
          <button
            type="submit"
            disabled={loading || success}
            className="w-full sm:w-auto px-4 py-2 text-xs font-medium text-white bg-[#1B4332] hover:bg-[#143326] rounded-md shadow-xs transition-colors cursor-pointer disabled:opacity-50"
          >
            {loading ? 'Saqlanmoqda...' : 'Yangi parolni saqlash'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
