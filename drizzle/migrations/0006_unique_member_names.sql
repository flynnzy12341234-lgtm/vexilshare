CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text NOT NULL UNIQUE,
  display_name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT profiles_username_valid CHECK (username ~ '^[a-z0-9_]{3,24}$'),
  CONSTRAINT profiles_display_name_valid CHECK (lower(display_name) = username)
);
GRANT SELECT ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read own profile" ON public.profiles FOR SELECT TO authenticated USING (id = (select auth.uid()) AND (select public.session_active()));
CREATE FUNCTION public.member_name_taken(candidate text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT EXISTS (SELECT 1 FROM public.profiles WHERE username = lower(trim(candidate)));
$$;
REVOKE ALL ON FUNCTION public.member_name_taken(text) FROM public;
GRANT EXECUTE ON FUNCTION public.member_name_taken(text) TO anon, authenticated, service_role;
CREATE FUNCTION public.create_named_member_profile() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE chosen text; normalized text;
BEGIN
  IF NEW.email LIKE '%@members.vexil.invalid' THEN
    chosen := trim(NEW.raw_user_meta_data ->> 'username');
    normalized := lower(chosen);
    IF chosen IS NULL OR normalized !~ '^[a-z0-9_]{3,24}$' OR NEW.email <> normalized || '@members.vexil.invalid' THEN
      RAISE EXCEPTION 'Invalid member name';
    END IF;
    INSERT INTO public.profiles(id, username, display_name) VALUES (NEW.id, normalized, chosen);
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.create_named_member_profile() FROM public, anon, authenticated;
CREATE TRIGGER create_named_member_profile AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.create_named_member_profile();