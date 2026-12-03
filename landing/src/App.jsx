import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Users,
  Award,
  Clock,
  Send,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
  MapPin,
  Phone,
  ExternalLink,
  MessageCircle,
  Camera
} from 'lucide-react';
import { submitLead, supabase } from './lib/supabase';

const DEFAULT_PROGRAMS = [
  {
    id: 'ielts',
    title: 'IELTS & Pre-IELTS',
    desc: "Intensive IELTS, Pre-IELTS va IELTS Complete dasturlari. Strategiya, amaliy mashqlar va har yakshanba rasmiy formatdagi Mock imtihonlari.",
    duration: 'Kunduzgi / Kechki',
    price: "Ro'yxatdan o'tish",
    badge: 'Asosiy yo‘nalish'
  },
  {
    id: 'speaking',
    title: 'Ingliz tili & Speaking',
    desc: "Beginner darajadan boshlab erkin muloqot va CEFR imtihonlariga tayyorgarlik. Kichik guruhlarda individual yondashuv.",
    duration: 'Haftada 3 kun',
    price: "Bepul sinov darsi",
    badge: 'Ingliz tili'
  },
  {
    id: 'math',
    title: 'Matematika',
    desc: "Maktab o'quvchilari va abituriyentlar uchun tizimli matematika kurslari: ertalabki (10:00) va tushlikdan keyingi (14:00) guruhlar.",
    duration: '10:00 / 14:00',
    price: "Qabul ochiq",
    badge: 'Aniq fanlar'
  },
  {
    id: 'korean',
    title: 'Koreys tili (TOPIK) & Logopediya',
    desc: "Noldan boshlab Koreys tili va TOPIK tayyorgarligi hamda bolalar nutqini rivojlantirish bo'yicha professional logopedik mashg'ulotlar.",
    duration: 'Individual / Guruh',
    price: "Qabul ochiq",
    badge: 'Qo‘shimcha'
  }
];

export default function App() {
  const [formData, setFormData] = useState({
    name: '',
    phone: '+998 ',
    course_name: '',
    notes: ''
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [courses, setCourses] = useState([]);
  const [coursesLoading, setCoursesLoading] = useState(true);

  useEffect(() => {
    const fetchCourses = async () => {
      if (!supabase) {
        setCoursesLoading(false);
        return;
      }
      try {
        const { data } = await supabase.from('courses').select('*');
        if (data && data.length > 0) {
          setCourses(data.map((c, i) => ({
            id: c.id,
            title: c.name,
            desc: c.description || "Zamonaviy o'quv dasturi va amaliy mashg'ulotlar asosida mukammal ta'lim.",
            duration: "Muntazam",
            price: `${Number(c.price || 0).toLocaleString('uz-UZ')} so'm / oy`,
            badge: i === 0 ? 'Eng mashhur' : 'Kurs'
          })));
          setFormData(prev => ({ ...prev, course_name: data[0].name }));
        } else {
          setCourses([]);
          setFormData(prev => ({ ...prev, course_name: DEFAULT_PROGRAMS[0].title }));
        }
      } catch (err) {
        console.warn('Courses fetch error:', err);
      } finally {
        setCoursesLoading(false);
      }
    };
    fetchCourses();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.phone.trim()) {
      setError('Ism va telefon raqamingizni kiriting');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const chosenCourse = formData.course_name || courses[0]?.title || DEFAULT_PROGRAMS[0].title;
      await submitLead({
        ...formData,
        course_name: chosenCourse
      });
      setSuccess(true);
      setFormData({
        name: '',
        phone: '+998 ',
        course_name: courses[0]?.title || DEFAULT_PROGRAMS[0].title,
        notes: ''
      });
      setTimeout(() => setSuccess(false), 8000);
    } catch (err) {
      setError(err.message || 'Arizani yuborishda xatolik yuz berdi');
    } finally {
      setLoading(false);
    }
  };

  const scrollToApply = (courseName) => {
    if (courseName) {
      setFormData(prev => ({ ...prev, course_name: courseName }));
    }
    document.getElementById('apply-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-stone-900 font-sans selection:bg-[#1B4332] selection:text-white">
      {/* 1. Header & Navigation */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-stone-200/90">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <a href="#" className="flex items-center gap-3">
            <img
              src="/logo.png"
              alt="Teacher Asqar logosi"
              className="w-9 h-9 rounded-md object-cover shadow-xs shrink-0"
            />
            <div>
              <span className="text-sm font-semibold text-stone-900 tracking-tight block leading-tight">TEACHER ASQAR</span>
              <span className="text-[10px] font-medium text-stone-500 uppercase tracking-wider block">Urgut • O'quv Markazi</span>
            </div>
          </a>

          <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-stone-600">
            <a href="#courses" className="hover:text-stone-900 transition-colors">Kurslar</a>
            <a href="#features" className="hover:text-stone-900 transition-colors">Afzalliklar</a>
            <a href="#about" className="hover:text-stone-900 transition-colors">Markaz haqida</a>
            <a href="#apply-section" className="hover:text-stone-900 transition-colors">Qabul</a>
          </nav>

          <div className="flex items-center gap-2.5">
            <a
              href="tel:+998905057101"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-stone-700 bg-stone-100 hover:bg-stone-200/70 rounded-md transition-colors tabular-nums"
            >
              <Phone className="w-3.5 h-3.5 text-[#1B4332]" strokeWidth={1.5} />
              <span>+998 90 505 71 01</span>
            </a>
            <button
              onClick={() => scrollToApply()}
              className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#1B4332] hover:bg-[#143326] rounded-md transition-colors cursor-pointer shadow-xs"
            >
              Ariza qoldirish
            </button>
          </div>
        </div>
      </header>

      {/* 2. Hero Section */}
      <section className="pt-16 pb-16 sm:pt-22 sm:pb-20 border-b border-stone-200/80 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-stone-100 border border-stone-200 text-stone-700 text-xs font-medium mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-[#1B4332]"></span>
            <span>Urgut tumani • 2022-yildan beri faoliyat</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-semibold text-stone-900 tracking-tight leading-[1.2] mb-5 max-w-3xl mx-auto">
            Farzandingiz kelajagi uchun kuchli ta'lim
          </h1>

          <p className="text-sm sm:text-base text-stone-500 leading-relaxed mb-8 max-w-2xl mx-auto">
            Urgut tumanida faoliyat yurituvchi <strong className="font-medium text-stone-800">Teacher Asqar</strong> o'quv markazi —
            Ingliz tili (IELTS, Pre-IELTS, CEFR, Speaking), Matematika, Koreys tili (TOPIK) hamda Logopediya yo'nalishlarida tizimli tayyorgarlik.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            {/* 1 Primary Action Button */}
            <button
              onClick={() => scrollToApply()}
              className="w-full sm:w-auto px-5 py-2.5 bg-[#1B4332] hover:bg-[#143326] text-white font-medium rounded-md text-xs sm:text-sm flex items-center justify-center gap-2 shadow-xs transition-colors cursor-pointer"
            >
              <span>Bepul sinov darsiga yozilish</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
            </button>
            
            <a
              href="#about"
              className="w-full sm:w-auto px-5 py-2.5 bg-white hover:bg-stone-50 border border-stone-200 text-stone-700 font-medium rounded-md text-xs sm:text-sm transition-colors text-center"
            >
              Manzil va aloqa ma'lumotlari
            </a>
          </div>

          {/* Asosiy ko'rsatkichlar */}
          <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-4 pt-10 border-t border-stone-100 max-w-4xl mx-auto">
            <div className="p-4 bg-stone-50/70 rounded-lg border border-stone-200/80">
              <p className="text-xl sm:text-2xl font-semibold text-stone-900 tabular-nums">2022-yil</p>
              <p className="text-xs text-stone-500 mt-1">Tashkil etilgan yili</p>
            </div>
            <div className="p-4 bg-stone-50/70 rounded-lg border border-stone-200/80">
              <p className="text-xl sm:text-2xl font-semibold text-stone-900">Urgut</p>
              <p className="text-xs text-stone-500 mt-1">Samarqand viloyati</p>
            </div>
            <div className="p-4 bg-stone-50/70 rounded-lg border border-stone-200/80">
              <p className="text-xl sm:text-2xl font-semibold text-stone-900">Har yakshanba</p>
              <p className="text-xs text-stone-500 mt-1">IELTS Mock imtihonlari</p>
            </div>
            <div className="p-4 bg-stone-50/70 rounded-lg border border-stone-200/80">
              <p className="text-xl sm:text-2xl font-semibold text-stone-900">Online & Offline</p>
              <p className="text-xs text-stone-500 mt-1">Kunduzgi va kechki (19:00)</p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Kurslar bo'limi */}
      <section id="courses" className="py-16 sm:py-20 bg-[#FAF9F6] border-b border-stone-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mx-auto text-center mb-12">
            <p className="text-xs font-medium uppercase tracking-wider text-stone-500 mb-1.5">Dasturlar</p>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-stone-900">Eng ommabop va talabgir kurslar</h2>
            <p className="text-xs sm:text-sm text-stone-500 mt-2">O'zingizga ma'qul yo'nalishni tanlang va birinchi bepul darsda qatnashing</p>
          </div>

          {coursesLoading ? (
            <div className="text-center py-12 text-stone-400 text-xs flex items-center justify-center gap-2">
              <div className="w-4 h-4 border-2 border-stone-400 border-t-transparent rounded-full animate-spin"></div>
              <span>Kurslar yuklanmoqda...</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {(courses.length > 0 ? courses : DEFAULT_PROGRAMS).map((course, idx) => (
                <div 
                  key={course.id || idx} 
                  className="bg-white border border-stone-200/90 rounded-lg p-5 flex flex-col justify-between hover:border-stone-300 transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="px-2 py-0.5 bg-stone-100 border border-stone-200/80 text-stone-700 text-[11px] font-medium rounded">
                        {course.badge}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-stone-900 mb-2">
                      {course.title}
                    </h3>
                    <p className="text-xs text-stone-500 leading-relaxed mb-6">
                      {course.desc}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-stone-100 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-stone-500 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-stone-400" strokeWidth={1.5} />
                        Jadval:
                      </span>
                      <span className="font-medium text-stone-700">{course.duration}</span>
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <span className="text-stone-500">{courses.length > 0 ? "Oylik to'lov:" : 'Holat:'}</span>
                      <span className="font-semibold text-stone-900 tabular-nums">{course.price}</span>
                    </div>

                    <button
                      onClick={() => scrollToApply(course.title)}
                      className="w-full py-2 bg-white hover:bg-stone-50 text-stone-800 border border-stone-200 font-medium text-xs rounded-md transition-colors cursor-pointer"
                    >
                      Yozilish
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 4. Afzalliklar */}
      <section id="features" className="py-16 sm:py-20 bg-white border-b border-stone-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mx-auto text-center mb-12">
            <p className="text-xs font-medium uppercase tracking-wider text-stone-500 mb-1.5">Afzalliklar</p>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-stone-900">Teacher Asqar markazidagi ta'lim muhiti</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[#FAF9F6] p-5 rounded-lg border border-stone-200/80">
              <div className="w-8 h-8 bg-stone-100 text-stone-600 rounded-md border border-stone-200/60 flex items-center justify-center mb-3">
                <Award className="w-4 h-4" strokeWidth={1.5} />
              </div>
              <h4 className="font-semibold text-stone-900 text-sm mb-1.5">Har yakshanba IELTS Mock</h4>
              <p className="text-xs text-stone-500 leading-relaxed">
                Rasmiy IELTS talablariga mos haftalik sinov imtihonlari va har bir natijaning batafsil tahlili.
              </p>
            </div>

            <div className="bg-[#FAF9F6] p-5 rounded-lg border border-stone-200/80">
              <div className="w-8 h-8 bg-stone-100 text-stone-600 rounded-md border border-stone-200/60 flex items-center justify-center mb-3">
                <Users className="w-4 h-4" strokeWidth={1.5} />
              </div>
              <h4 className="font-semibold text-stone-900 text-sm mb-1.5">Mini va intensiv guruhlar</h4>
              <p className="text-xs text-stone-500 leading-relaxed">
                5 nafarlik Mini IELTS hamda 3 oylik tezkor intensiv guruhlarda har bir o'quvchiga alohida e'tibor.
              </p>
            </div>

            <div className="bg-[#FAF9F6] p-5 rounded-lg border border-stone-200/80">
              <div className="w-8 h-8 bg-stone-100 text-stone-600 rounded-md border border-stone-200/60 flex items-center justify-center mb-3">
                <ShieldCheck className="w-4 h-4" strokeWidth={1.5} />
              </div>
              <h4 className="font-semibold text-stone-900 text-sm mb-1.5">Moslashuvchan vaqtlar</h4>
              <p className="text-xs text-stone-500 leading-relaxed">
                Ertalabki (10:00), kunduzgi (14:00) va ishdan keyingi kechki (19:00) offline hamda online darslar.
              </p>
            </div>

            <div className="bg-[#FAF9F6] p-5 rounded-lg border border-stone-200/80">
              <div className="w-8 h-8 bg-stone-100 text-stone-600 rounded-md border border-stone-200/60 flex items-center justify-center mb-3">
                <BookOpen className="w-4 h-4" strokeWidth={1.5} />
              </div>
              <h4 className="font-semibold text-stone-900 text-sm mb-1.5">Xorijiy OTM & Grantlar</h4>
              <p className="text-xs text-stone-500 leading-relaxed">
                AQSh universitetlari, "El-yurt umidi" jamg'armasi va xalqaro stipendiyalar bo'yicha maslahat va yo'naltirish.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Teacher Asqar haqida & Urgut manzili */}
      <section id="about" className="py-16 sm:py-20 bg-[#FAF9F6] border-b border-stone-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-6 space-y-5">
              <div className="flex items-center gap-3.5">
                <img
                  src="/logo.png"
                  alt="Teacher Asqar markazi logosi"
                  className="w-12 h-12 rounded-lg object-cover shadow-xs shrink-0"
                />
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-stone-500">Markaz haqida</p>
                  <h2 className="text-2xl font-semibold tracking-tight text-stone-900">Teacher Asqar — Urgut</h2>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
                <strong>Teacher Asqar</strong> o'quv markazi 2022-yildan buyon Samarqand viloyati, Urgut tumanida
                yoshlar va abituriyentlarga chet tillari hamda aniq fanlardan sifatli ta'lim berib kelmoqda.
                Markazda to'g'ri strategiya, muntazam mashq va xatolar ustida tizimli ishlash orqali yuqori natijalarga erishish maqsad qilingan.
              </p>

              <div className="bg-white rounded-lg border border-stone-200/90 p-5 space-y-3.5">
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-[#1B4332] shrink-0 mt-0.5" strokeWidth={1.5} />
                  <div className="text-xs">
                    <p className="font-semibold text-stone-900 mb-0.5">Manzil (Urgut tumani, Samarqand viloyati)</p>
                    <p className="text-stone-600 leading-relaxed">
                      Urgut krugidan pastda, Nurafshon kafesi 2-qavatida (Almost ota to'yxonasi pastida, Gigant salon yonida)
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 pt-3 border-t border-stone-100">
                  <Phone className="w-4 h-4 text-[#1B4332] shrink-0 mt-0.5" strokeWidth={1.5} />
                  <div className="text-xs space-y-1">
                    <p className="font-semibold text-stone-900">Bog'lanish uchun telefon raqamlar</p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-stone-700 tabular-nums font-medium">
                      <a href="tel:+998905057101" className="hover:text-[#1B4332] transition-colors">+998 90 505 71 01</a>
                      <a href="tel:+998902277101" className="hover:text-[#1B4332] transition-colors">+998 90 227 71 01</a>
                      <a href="tel:+998979324645" className="hover:text-[#1B4332] transition-colors">+998 97 932 46 45</a>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <a
                href="https://t.me/teacher_asqarsblog"
                target="_blank"
                rel="noreferrer"
                className="bg-white rounded-lg border border-stone-200/90 p-5 hover:border-stone-300 transition-colors flex flex-col justify-between gap-4"
              >
                <div className="flex items-center justify-between">
                  <div className="w-8 h-8 rounded-md bg-sky-50 text-sky-700 border border-sky-200/70 flex items-center justify-center">
                    <MessageCircle className="w-4 h-4" strokeWidth={1.5} />
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 text-stone-400" strokeWidth={1.5} />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-stone-900">Telegram Kanal</h3>
                  <p className="text-xs text-stone-500 mt-1">@teacher_asqarsblog — yangiliklar, dars jadvallari va IELTS maslahatlar.</p>
                </div>
              </a>

              <a
                href="https://t.me/Teacherasqaradmin"
                target="_blank"
                rel="noreferrer"
                className="bg-white rounded-lg border border-stone-200/90 p-5 hover:border-stone-300 transition-colors flex flex-col justify-between gap-4"
              >
                <div className="flex items-center justify-between">
                  <div className="w-8 h-8 rounded-md bg-emerald-50 text-[#1B4332] border border-emerald-200/70 flex items-center justify-center">
                    <Send className="w-4 h-4" strokeWidth={1.5} />
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 text-stone-400" strokeWidth={1.5} />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-stone-900">Qabul & Admin</h3>
                  <p className="text-xs text-stone-500 mt-1">@Teacherasqaradmin — kurslarga yozilish va tezkor murojaat uchun.</p>
                </div>
              </a>

              <a
                href="https://www.instagram.com/teacher_asqar_lc"
                target="_blank"
                rel="noreferrer"
                className="bg-white rounded-lg border border-stone-200/90 p-5 hover:border-stone-300 transition-colors flex flex-col justify-between gap-4"
              >
                <div className="flex items-center justify-between">
                  <div className="w-8 h-8 rounded-md bg-rose-50 text-rose-700 border border-rose-200/70 flex items-center justify-center">
                    <Camera className="w-4 h-4" strokeWidth={1.5} />
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 text-stone-400" strokeWidth={1.5} />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-stone-900">Instagram</h3>
                  <p className="text-xs text-stone-500 mt-1">@teacher_asqar_lc — dars jarayonlari va o'quvchi natijalari.</p>
                </div>
              </a>

              <a
                href="https://www.coursetop.uz/en/centers/teacher-asqar"
                target="_blank"
                rel="noreferrer"
                className="bg-white rounded-lg border border-stone-200/90 p-5 hover:border-stone-300 transition-colors flex flex-col justify-between gap-4"
              >
                <div className="flex items-center justify-between">
                  <div className="w-8 h-8 rounded-md bg-stone-100 text-stone-700 border border-stone-200/80 flex items-center justify-center">
                    <Award className="w-4 h-4" strokeWidth={1.5} />
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 text-stone-400" strokeWidth={1.5} />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-stone-900">Coursetop Profili</h3>
                  <p className="text-xs text-stone-500 mt-1">Teacher Asqar (Urgut) platformadagi rasmiy markaz sahifasi.</p>
                </div>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Ariza qoldirish */}
      <section id="apply-section" className="py-16 sm:py-20 bg-[#FAF9F6] border-t border-b border-stone-200/80">
        <div className="max-w-xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-8">
            <span className="px-2.5 py-0.5 rounded-full bg-white border border-stone-200 text-stone-700 text-xs font-medium inline-block mb-2 shadow-2xs">
              Ro'yxatdan o'tish
            </span>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-stone-900">
              Bepul konsultatsiya va sinov darsi
            </h2>
            <p className="text-stone-500 text-xs sm:text-sm mt-2">
              Ma'lumotlaringizni qoldiring, 15 daqiqa ichida siz bilan bog'lanib barcha savollaringizga javob beramiz.
            </p>
          </div>

          <div className="bg-white rounded-lg border border-stone-200/90 p-6 sm:p-8 shadow-xs">
            {success && (
              <div className="mb-5 p-3.5 bg-emerald-50 border border-emerald-200/60 rounded-md flex items-start gap-2.5 text-emerald-800 text-xs">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" strokeWidth={1.5} />
                <div>
                  <p className="font-medium">Arizangiz muvaffaqiyatli qabul qilindi</p>
                  <p className="text-emerald-700 mt-0.5">Tez orada menejerlarimiz siz bilan bog'lanishadi.</p>
                </div>
              </div>
            )}

            {error && (
              <div className="mb-5 p-3.5 bg-rose-50 border border-rose-200/60 rounded-md flex items-center gap-2 text-rose-800 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" strokeWidth={1.5} />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1.5">
                    Ism va Familiya *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Sardor Rustamov"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-stone-200 rounded-md text-xs sm:text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#1B4332] focus:ring-1 focus:ring-[#1B4332]/20 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1.5">
                    Telefon raqam *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="+998 90 123 45 67"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-stone-200 rounded-md text-xs sm:text-sm text-stone-900 placeholder:text-stone-400 tabular-nums focus:outline-none focus:border-[#1B4332] focus:ring-1 focus:ring-[#1B4332]/20 transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1.5">
                    Qiziqqan kursingiz
                  </label>
                  <select
                    value={formData.course_name}
                    onChange={(e) => setFormData({ ...formData, course_name: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-stone-200 rounded-md text-xs sm:text-sm text-stone-900 focus:outline-none focus:border-[#1B4332] focus:ring-1 focus:ring-[#1B4332]/20 transition-colors cursor-pointer"
                  >
                    {(courses.length > 0 ? courses : DEFAULT_PROGRAMS).map(c => (
                      <option key={c.id} value={c.title}>{c.title}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1.5">
                    Qo'shimcha izoh
                  </label>
                  <input
                    type="text"
                    placeholder="Masalan: kechki guruhlar"
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-stone-200 rounded-md text-xs sm:text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#1B4332] focus:ring-1 focus:ring-[#1B4332]/20 transition-colors"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-[#1B4332] hover:bg-[#143326] text-white font-medium rounded-md text-xs sm:text-sm flex items-center justify-center gap-2 shadow-xs transition-colors cursor-pointer disabled:opacity-60"
              >
                <Send className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>{loading ? 'Yuborilmoqda...' : 'Arizani yuborish'}</span>
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* 6. Footer */}
      <footer className="bg-white border-t border-stone-200 py-8 text-xs text-stone-500">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <img
              src="/logo.png"
              alt="Teacher Asqar logosi"
              className="w-6 h-6 rounded object-cover shrink-0"
            />
            <span className="font-medium text-stone-900">Teacher Asqar O'quv Markazi • Urgut</span>
          </div>
          <p className="tabular-nums">© 2026 Teacher Asqar. Barcha huquqlar himoyalangan.</p>
        </div>
      </footer>
    </div>
  );
}
