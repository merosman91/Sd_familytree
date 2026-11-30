import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { FamilyMember } from "@/types/family";
import type { User } from "@supabase/supabase-js";
import { toast } from "sonner";

export type TreeRole = "owner" | "editor" | "viewer";
export interface TreeSummary { id: string; name: string; role: TreeRole; }

const ACTIVE_KEY = "family_tree_active_cloud";
export const canEdit = (r?: TreeRole | null) => r === "owner" || r === "editor";

export function useCloudTree(user: User | null) {
  const [trees, setTrees] = useState<TreeSummary[]>([]);
  const [activeId, setActiveIdState] = useState<string | null>(() => localStorage.getItem(ACTIVE_KEY));
  const [members, setMembersState] = useState<FamilyMember[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const saveTimer = useRef<number>();

  const setActiveId = useCallback((id: string | null) => {
    if (id) localStorage.setItem(ACTIVE_KEY, id); else localStorage.removeItem(ACTIVE_KEY);
    setActiveIdState(id);
  }, []);

  const refreshTrees = useCallback(async () => {
    if (!user) { setTrees([]); return; }
    const { data, error } = await supabase
      .from("tree_members").select("role, family_trees(id, name)").eq("user_id", user.id);
    if (error) { toast.error("تعذر تحميل الأشجار السحابية"); return; }
    const list = (data ?? [])
      .filter((r: any) => r.family_trees)
      .map((r: any) => ({ id: r.family_trees.id, name: r.family_trees.name, role: r.role as TreeRole }));
    setTrees(list);
  }, [user]);

  useEffect(() => { refreshTrees(); }, [refreshTrees]);

  // validate active id against list
  useEffect(() => {
    if (!user) return;
    if (activeId && trees.length && !trees.some(t => t.id === activeId)) setActiveId(null);
  }, [trees, activeId, user, setActiveId]);

  const active = user && activeId ? trees.find(t => t.id === activeId) ?? null : null;

  // load + realtime
  useEffect(() => {
    if (!user || !activeId) { setLoaded(false); return; }
    let cancelled = false;
    setLoaded(false);
    supabase.from("family_trees").select("data").eq("id", activeId).maybeSingle().then(({ data }) => {
      if (cancelled) return;
      setMembersState(((data?.data as unknown) as FamilyMember[]) ?? []);
      setLoaded(true);
    });
    const channel = supabase
      .channel(`tree-${activeId}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "family_trees", filter: `id=eq.${activeId}` },
        (payload: any) => {
          if (payload.new?.updated_by === user.id) return;
          setMembersState((payload.new?.data ?? []) as FamilyMember[]);
          toast.info("تم تحديث الشجرة من أحد أفراد العائلة");
        })
      .subscribe();
    return () => { cancelled = true; supabase.removeChannel(channel); };
  }, [user, activeId]);

  const setMembers = useCallback((next: FamilyMember[]) => {
    if (!active || !canEdit(active.role)) { toast.error("لديك صلاحية المشاهدة فقط"); return; }
    setMembersState(next);
    window.clearTimeout(saveTimer.current);
    setSaving(true);
    saveTimer.current = window.setTimeout(async () => {
      const { error } = await supabase.from("family_trees").update({ data: next as any }).eq("id", active.id);
      setSaving(false);
      if (error) toast.error("تعذر الحفظ في السحابة");
    }, 600);
  }, [active]);

  const createTree = useCallback(async (name: string, data: FamilyMember[]) => {
    if (!user) return;
    const { data: row, error } = await supabase.from("family_trees")
      .insert({ name, owner_id: user.id, data: data as any }).select("id").single();
    if (error || !row) { toast.error("تعذر إنشاء الشجرة"); return; }
    await refreshTrees();
    setActiveId(row.id);
    toast.success("تم رفع الشجرة إلى السحابة");
    return row.id;
  }, [user, refreshTrees, setActiveId]);

  return { trees, active, members, loaded, saving, setMembers, setActiveId, createTree, refreshTrees };
}
