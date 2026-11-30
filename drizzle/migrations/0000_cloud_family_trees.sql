CREATE TYPE public.tree_role AS ENUM ('owner','editor','viewer');

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text,
  email text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.family_trees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL DEFAULT 'شجرة العائلة',
  owner_id uuid NOT NULL,
  data jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.family_trees TO authenticated;
GRANT ALL ON public.family_trees TO service_role;
ALTER TABLE public.family_trees ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.tree_members (
  tree_id uuid NOT NULL REFERENCES public.family_trees(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  role public.tree_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tree_id, user_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tree_members TO authenticated;
GRANT ALL ON public.tree_members TO service_role;
ALTER TABLE public.tree_members ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.tree_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token text NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(18),'hex'),
  tree_id uuid NOT NULL REFERENCES public.family_trees(id) ON DELETE CASCADE,
  role public.tree_role NOT NULL CHECK (role <> 'owner'),
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT now() + interval '14 days'
);
GRANT SELECT, INSERT, DELETE ON public.tree_invites TO authenticated;
GRANT ALL ON public.tree_invites TO service_role;
ALTER TABLE public.tree_invites ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.tree_role_of(_tree uuid, _user uuid)
RETURNS public.tree_role LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT role FROM public.tree_members WHERE tree_id = _tree AND user_id = _user
$$;

CREATE OR REPLACE FUNCTION public.shares_tree(_a uuid, _b uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.tree_members x JOIN public.tree_members y ON x.tree_id = y.tree_id
    WHERE x.user_id = _a AND y.user_id = _b)
$$;

-- profiles
CREATE POLICY "own or co-member profiles" ON public.profiles FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.shares_tree(auth.uid(), id));
CREATE POLICY "insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = auth.uid());
CREATE POLICY "update own profile" ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid());

-- trees
CREATE POLICY "members read trees" ON public.family_trees FOR SELECT TO authenticated
  USING (public.tree_role_of(id, auth.uid()) IS NOT NULL OR owner_id = auth.uid());
CREATE POLICY "create own trees" ON public.family_trees FOR INSERT TO authenticated WITH CHECK (owner_id = auth.uid());
CREATE POLICY "editors update trees" ON public.family_trees FOR UPDATE TO authenticated
  USING (public.tree_role_of(id, auth.uid()) IN ('owner','editor'))
  WITH CHECK (public.tree_role_of(id, auth.uid()) IN ('owner','editor'));
CREATE POLICY "owners delete trees" ON public.family_trees FOR DELETE TO authenticated
  USING (public.tree_role_of(id, auth.uid()) = 'owner');

-- members
CREATE POLICY "members see members" ON public.tree_members FOR SELECT TO authenticated
  USING (public.tree_role_of(tree_id, auth.uid()) IS NOT NULL);
CREATE POLICY "owners change roles" ON public.tree_members FOR UPDATE TO authenticated
  USING (public.tree_role_of(tree_id, auth.uid()) = 'owner' AND user_id <> auth.uid())
  WITH CHECK (role <> 'owner');
CREATE POLICY "owners remove or self leave" ON public.tree_members FOR DELETE TO authenticated
  USING ((public.tree_role_of(tree_id, auth.uid()) = 'owner' AND user_id <> auth.uid())
         OR (user_id = auth.uid() AND role <> 'owner'));

-- invites
CREATE POLICY "owners see invites" ON public.tree_invites FOR SELECT TO authenticated
  USING (public.tree_role_of(tree_id, auth.uid()) = 'owner');
CREATE POLICY "owners create invites" ON public.tree_invites FOR INSERT TO authenticated
  WITH CHECK (public.tree_role_of(tree_id, auth.uid()) = 'owner' AND created_by = auth.uid());
CREATE POLICY "owners delete invites" ON public.tree_invites FOR DELETE TO authenticated
  USING (public.tree_role_of(tree_id, auth.uid()) = 'owner');

-- owner membership on tree create
CREATE OR REPLACE FUNCTION public.handle_new_tree() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.tree_members(tree_id, user_id, role) VALUES (NEW.id, NEW.owner_id, 'owner');
  RETURN NEW;
END $$;
CREATE TRIGGER on_tree_created AFTER INSERT ON public.family_trees FOR EACH ROW EXECUTE FUNCTION public.handle_new_tree();

-- keep owner_id fixed, stamp updates
CREATE OR REPLACE FUNCTION public.touch_tree() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.owner_id := OLD.owner_id;
  NEW.updated_at := now();
  NEW.updated_by := auth.uid();
  RETURN NEW;
END $$;
CREATE TRIGGER on_tree_update BEFORE UPDATE ON public.family_trees FOR EACH ROW EXECUTE FUNCTION public.touch_tree();

-- profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles(id, display_name, email)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email,'@',1)), NEW.email)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- accept invite
CREATE OR REPLACE FUNCTION public.accept_tree_invite(_token text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE inv public.tree_invites; existing public.tree_role;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not signed in'; END IF;
  SELECT * INTO inv FROM public.tree_invites WHERE token = _token AND expires_at > now();
  IF inv.id IS NULL THEN RAISE EXCEPTION 'invite invalid or expired'; END IF;
  existing := public.tree_role_of(inv.tree_id, auth.uid());
  IF existing IS NULL THEN
    INSERT INTO public.tree_members(tree_id, user_id, role) VALUES (inv.tree_id, auth.uid(), inv.role);
  ELSIF existing = 'viewer' AND inv.role = 'editor' THEN
    UPDATE public.tree_members SET role = 'editor' WHERE tree_id = inv.tree_id AND user_id = auth.uid();
  END IF;
  RETURN inv.tree_id;
END $$;
REVOKE ALL ON FUNCTION public.accept_tree_invite(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.accept_tree_invite(text) TO authenticated;

ALTER PUBLICATION supabase_realtime ADD TABLE public.family_trees;