import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { FamilyMember } from "@/types/family";
import { Button } from "@/components/ui/button";
import { History, RotateCcw } from "lucide-react";
import { formatDateWithHijri } from "@/utils/dateUtils";

interface Version { id: string; changed_by: string | null; member_count: number; added: number; edited: number; removed: number; updated_at: string; data: unknown; }
interface Props { treeId: string; canRestore: boolean; names: Record<string, string>; onRestore: (data: FamilyMember[]) => void; }

export const TreeActivityLog = ({ treeId, canRestore, names, onRestore }: Props) => {
  const [list, setList] = useState<Version[]>([]);
  const load = async () => {
    const { data } = await supabase.from("tree_versions")
      .select("id, changed_by, member_count, added, edited, removed, updated_at, data")
      .eq("tree_id", treeId).order("updated_at", { ascending: false }).limit(50);
    setList((data ?? []) as Version[]);
  };
  useEffect(() => { load(); }, [treeId]);

  const restore = (v: Version) => {
    if (!confirm("استعادة هذه النسخة؟ ستُحفظ كتعديل جديد ويمكنك التراجع عنه لاحقاً.")) return;
    onRestore((v.data as FamilyMember[]) ?? []);
    setTimeout(load, 1500);
  };

  return (
    <div className="space-y-2 border-t pt-4">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold flex items-center gap-2"><History className="w-4 h-4" /> سجل النشاط</p>
        <Button size="sm" variant="ghost" onClick={load}>تحديث</Button>
      </div>
      {list.length === 0 && <p className="text-xs text-muted-foreground">لا توجد تغييرات مسجلة بعد.</p>}
      <div className="space-y-2 max-h-64 overflow-y-auto">
        {list.map((v, i) => {
          const d = new Date(v.updated_at);
          const parts = [v.added && `أضاف ${v.added}`, v.edited && `عدّل ${v.edited}`, v.removed && `حذف ${v.removed}`].filter(Boolean).join("، ");
          return (
            <div key={v.id} className="rounded-lg border border-border p-2 text-xs flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-semibold truncate">{(v.changed_by && names[v.changed_by]) || "عضو"}</p>
                <p className="text-muted-foreground">{parts || "النسخة الأولى"} — {v.member_count} فرد</p>
                <p className="text-muted-foreground">{formatDateWithHijri(v.updated_at)} · {d.toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit" })}</p>
              </div>
              {i === 0 ? <span className="text-primary shrink-0">الحالية</span> : canRestore && (
                <Button size="sm" variant="outline" className="gap-1 h-7 shrink-0" onClick={() => restore(v)}>
                  <RotateCcw className="w-3 h-3" /> استعادة
                </Button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
