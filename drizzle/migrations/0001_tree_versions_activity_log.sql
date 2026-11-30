CREATE TABLE public.tree_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tree_id uuid NOT NULL REFERENCES public.family_trees(id) ON DELETE CASCADE,
  changed_by uuid,
  data jsonb NOT NULL DEFAULT '[]'::jsonb,
  member_count int NOT NULL DEFAULT 0,
  added int NOT NULL DEFAULT 0,
  edited int NOT NULL DEFAULT 0,
  removed int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.tree_versions TO authenticated;
GRANT ALL ON public.tree_versions TO service_role;
ALTER TABLE public.tree_versions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "members read versions" ON public.tree_versions FOR SELECT TO authenticated
  USING (tree_id IN (SELECT tree_id FROM public.tree_members WHERE user_id = (select auth.uid())));
CREATE INDEX tree_versions_tree_created_idx ON public.tree_versions (tree_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.log_tree_version() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _old jsonb := CASE WHEN TG_OP = 'UPDATE' THEN OLD.data ELSE '[]'::jsonb END;
  _a int; _e int; _r int; _last public.tree_versions;
  _uid uuid := coalesce(auth.uid(), NEW.updated_by, NEW.owner_id);
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.data IS NOT DISTINCT FROM OLD.data THEN RETURN NEW; END IF;
  SELECT count(*) INTO _a FROM jsonb_array_elements(NEW.data) n
    WHERE NOT EXISTS (SELECT 1 FROM jsonb_array_elements(_old) o WHERE o->>'id' = n->>'id');
  SELECT count(*) INTO _r FROM jsonb_array_elements(_old) o
    WHERE NOT EXISTS (SELECT 1 FROM jsonb_array_elements(NEW.data) n WHERE o->>'id' = n->>'id');
  SELECT count(*) INTO _e FROM jsonb_array_elements(NEW.data) n
    JOIN jsonb_array_elements(_old) o ON o->>'id' = n->>'id' WHERE o <> n;
  SELECT * INTO _last FROM public.tree_versions WHERE tree_id = NEW.id ORDER BY created_at DESC LIMIT 1;
  IF TG_OP = 'UPDATE' AND _last.id IS NOT NULL AND _last.changed_by = _uid
     AND _last.updated_at > now() - interval '2 minutes' AND _last.created_at <> (SELECT min(created_at) FROM public.tree_versions WHERE tree_id = NEW.id) THEN
    UPDATE public.tree_versions SET data = NEW.data, member_count = jsonb_array_length(NEW.data),
      added = added + _a, edited = edited + _e, removed = removed + _r, updated_at = now()
      WHERE id = _last.id;
  ELSE
    INSERT INTO public.tree_versions (tree_id, changed_by, data, member_count, added, edited, removed)
    VALUES (NEW.id, _uid, NEW.data, jsonb_array_length(NEW.data), _a, _e, _r);
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.log_tree_version() FROM public, anon, authenticated;

CREATE TRIGGER family_trees_log_version AFTER INSERT OR UPDATE OF data ON public.family_trees
  FOR EACH ROW EXECUTE FUNCTION public.log_tree_version();

INSERT INTO public.tree_versions (tree_id, changed_by, data, member_count, created_at, updated_at)
SELECT id, coalesce(updated_by, owner_id), data, jsonb_array_length(data), updated_at, updated_at FROM public.family_trees;