-- ==============================================================================
-- ZUDLIK BILAN TUSHUM VA BARCHA MA'LUMOTLARNI TIKLASH KODI (RESTORE ALL DATA)
-- Ko'rsatma: Ushbu kodni to'liq nusxalab, Supabase Dashboard -> SQL Editor
-- sahifasiga tashlang va "RUN" tugmasini bosing.
-- Hamma tushumlar, to'lovlar va xarajatlar darhol o'z joyiga qaytadi!
-- ==============================================================================

-- 1. Avvalgi cheklovchi siyosatlarni tozalash
DROP POLICY IF EXISTS "Authenticated users only for payments" ON public.payments;
DROP POLICY IF EXISTS "Authenticated users only for expenses" ON public.expenses;
DROP POLICY IF EXISTS "Authenticated users only for profiles" ON public.profiles;
DROP POLICY IF EXISTS "Authenticated users only for admins" ON public.admins;
DROP POLICY IF EXISTS "Authenticated users only for directors" ON public.directors;
DROP POLICY IF EXISTS "Authenticated users only for groups" ON public.groups;
DROP POLICY IF EXISTS "Authenticated users only for enrollments" ON public.enrollments;
DROP POLICY IF EXISTS "Authenticated users only for attendance" ON public.attendance;
DROP POLICY IF EXISTS "Authenticated users only for grades" ON public.grades;
DROP POLICY IF EXISTS "Authenticated users can manage leads" ON public.leads;
DROP POLICY IF EXISTS "Authenticated users can manage courses" ON public.courses;
DROP POLICY IF EXISTS "Authenticated users can manage branches" ON public.branches;
DROP POLICY IF EXISTS "Public can submit leads" ON public.leads;
DROP POLICY IF EXISTS "Public can view courses" ON public.courses;
DROP POLICY IF EXISTS "Public can view branches" ON public.branches;
DROP POLICY IF EXISTS "Authenticated and login queries for students" ON public.students;
DROP POLICY IF EXISTS "Authenticated and login queries for teachers" ON public.teachers;

-- 2. Barcha jadvallarga to'liq ruxsatlarni tiklash (anon va authenticated uchun)
DROP POLICY IF EXISTS "Allow all branches" ON public.branches;
CREATE POLICY "Allow all branches" ON public.branches FOR ALL TO anon, authenticated, service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all directors" ON public.directors;
CREATE POLICY "Allow all directors" ON public.directors FOR ALL TO anon, authenticated, service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all admins" ON public.admins;
CREATE POLICY "Allow all admins" ON public.admins FOR ALL TO anon, authenticated, service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all profiles" ON public.profiles;
CREATE POLICY "Allow all profiles" ON public.profiles FOR ALL TO anon, authenticated, service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all teachers" ON public.teachers;
CREATE POLICY "Allow all teachers" ON public.teachers FOR ALL TO anon, authenticated, service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all courses" ON public.courses;
CREATE POLICY "Allow all courses" ON public.courses FOR ALL TO anon, authenticated, service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all groups" ON public.groups;
CREATE POLICY "Allow all groups" ON public.groups FOR ALL TO anon, authenticated, service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all students" ON public.students;
CREATE POLICY "Allow all students" ON public.students FOR ALL TO anon, authenticated, service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all enrollments" ON public.enrollments;
CREATE POLICY "Allow all enrollments" ON public.enrollments FOR ALL TO anon, authenticated, service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all attendance" ON public.attendance;
CREATE POLICY "Allow all attendance" ON public.attendance FOR ALL TO anon, authenticated, service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all payments" ON public.payments;
CREATE POLICY "Allow all payments" ON public.payments FOR ALL TO anon, authenticated, service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all leads" ON public.leads;
CREATE POLICY "Allow all leads" ON public.leads FOR ALL TO anon, authenticated, service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all expenses" ON public.expenses;
CREATE POLICY "Allow all expenses" ON public.expenses FOR ALL TO anon, authenticated, service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all grades" ON public.grades;
CREATE POLICY "Allow all grades" ON public.grades FOR ALL TO anon, authenticated, service_role USING (true) WITH CHECK (true);

-- 3. Barcha jadvallarga anon va authenticated ruxsatlarini to'liq berish
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
