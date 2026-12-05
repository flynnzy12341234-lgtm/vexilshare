CREATE OR REPLACE FUNCTION public.session_active()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM auth.sessions s
    WHERE s.id = nullif(auth.jwt() ->> 'session_id', '')::uuid
      AND s.user_id = auth.uid()
      AND (s.not_after IS NULL OR s.not_after > now())
  )
$$;
REVOKE EXECUTE ON FUNCTION public.session_active() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.session_active() TO authenticated, service_role;

DROP POLICY IF EXISTS "Members create own snippets" ON public.snippets;
DROP POLICY IF EXISTS "Members delete own snippets" ON public.snippets;
DROP POLICY IF EXISTS "Members update own snippets" ON public.snippets;
CREATE POLICY "Members create own snippets" ON public.snippets FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id AND (select public.session_active()));
CREATE POLICY "Members delete own snippets" ON public.snippets FOR DELETE TO authenticated
  USING ((select auth.uid()) = user_id AND (select public.session_active()));
CREATE POLICY "Members update own snippets" ON public.snippets FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id AND (select public.session_active()))
  WITH CHECK ((select auth.uid()) = user_id AND (select public.session_active()));