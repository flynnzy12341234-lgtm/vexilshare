CREATE TABLE public.snippets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  author_name text NOT NULL DEFAULT 'anonymous',
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  language text NOT NULL DEFAULT 'javascript',
  category text NOT NULL CHECK (category IN ('websites','games','tools')),
  code text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.snippets TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.snippets TO authenticated;
GRANT ALL ON public.snippets TO service_role;
ALTER TABLE public.snippets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view snippets" ON public.snippets FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Members create own snippets" ON public.snippets FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Members update own snippets" ON public.snippets FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Members delete own snippets" ON public.snippets FOR DELETE TO authenticated USING (auth.uid() = user_id);