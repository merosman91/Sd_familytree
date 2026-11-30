import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import type { useCloudTree, TreeRole } from "@/hooks/useCloudTree";
import type { FamilyMember } from "@/types/family";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Cloud, CloudOff, Copy, Loader2, LogOut, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { TreeActivityLog } from "@/components/TreeActivityLog";

export const ROLE_LABEL: Record<TreeRole, string> = { owner: "مالك", editor: "محرر", viewer: "مشاهد" };
export const ROLE_DESC: Record<TreeRole, string> = {
  owner: "تعديل كامل، دعوة الأفراد، تغيير الصلاحيات وحذف الشجرة",
  editor: "إضافة وتعديل وحذف أفراد الشجرة",
  viewer: "عرض الشجرة وطباعتها وتصديرها فقط",
};

interface Props { cloud: ReturnType<typeof useCloudTree>; localMembers: FamilyMember[]; }
interface Row { user_id: string; role: TreeRole; name: string; }

export const CloudSyncPanel = ({ cloud, localMembers }: Props) => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [newName, setNewName] = useState("شجرة العائلة");
  const [rows, setRows] = useState<Row[]>([]);
  const [inviteRole, setInviteRole] = useState<"editor" | "viewer">("viewer");
  const [inviteLink, setInviteLink] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [treeName, setTreeName] = useState("");
  const [creating, setCreating] = useState(false);
  const active = cloud.active;
  const isOwner = active?.role === "owner";

  const loadMembers = async () => {
    if (!active) return;
    const { data } = await supabase.from("tree_members").select("user_id, role").eq("tree_id", active.id);
    const ids = (data ?? []).map(r => r.user_id);
    const { data: profs } = await supabase.from("profiles").select("id, display_name, email").in("id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
    setRows((data ?? []).map(r => {
      const p = profs?.find(x => x.id === r.user_id);
      return { user_id: r.user_id, role: r.role as TreeRole, name: p?.display_name || p?.email || "عضو" };
    }));
  };
  useEffect(() => { if (open) { loadMembers(); setInviteLink(""); } }, [open, active?.id]);

  if (!user) {
    return (
      <Button variant="outline" size="sm" className="gap-2" onClick={() => navigate("/auth")}>
        <CloudOff className="w-4 h-4" /><span className="hidden md:inline">مزامنة سحابية</span>
      </Button>
    );
  }

  const createInvite = async () => {
    if (!active) return;
    const { data, error } = await supabase.from("tree_invites")
      .insert({ tree_id: active.id, role: inviteRole, created_by: user.id }).select("token").single();
    if (error || !data) { toast.error("تعذر إنشاء الدعوة"); return; }
    const link = `${window.location.origin}/invite/${data.token}`;
    setInviteLink(link);
    navigator.clipboard?.writeText(link).then(() => toast.success("تم نسخ رابط الدعوة"), () => {});
  };

  const changeRole = async (uid: string, role: TreeRole) => {
    const { error } = await supabase.from("tree_members").update({ role }).eq("tree_id", active!.id).eq("user_id", uid);
    if (error) toast.error("تعذر تغيير الصلاحية"); else { toast.success("تم تحديث الصلاحية"); loadMembers(); }
  };
  const removeMember = async (uid: string) => {
    if (!confirm("إزالة هذا الشخص من الشجرة؟")) return;
    const { error } = await supabase.from("tree_members").delete().eq("tree_id", active!.id).eq("user_id", uid);
    if (error) toast.error("تعذرت الإزالة"); else loadMembers();
  };
  const leave = async () => {
    if (!active || !confirm("مغادرة هذه الشجرة؟")) return;
    await supabase.from("tree_members").delete().eq("tree_id", active.id).eq("user_id", user.id);
    cloud.setActiveId(null); cloud.refreshTrees();
  };

  return (
    <>
      <Button variant={active ? "default" : "outline"} size="sm" className="gap-2" onClick={() => setOpen(true)}>
        <Cloud className="w-4 h-4" />
        <span className="hidden md:inline">{active ? (cloud.saving ? "جارٍ الحفظ..." : "متزامن") : "السحابة"}</span>
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent dir="rtl" className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>المزامنة السحابية والمشاركة</DialogTitle>
            <DialogDescription>{user.email}</DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <p className="text-sm font-semibold">الشجرة المفتوحة</p>
            <Select value={active?.id ?? "local"} onValueChange={v => cloud.setActiveId(v === "local" ? null : v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="local">نسخة محلية على هذا الجهاز</SelectItem>
                {cloud.trees.map(t => <SelectItem key={t.id} value={t.id}>{t.name} — {ROLE_LABEL[t.role]}</SelectItem>)}
              </SelectContent>
            </Select>
            {active && <p className="text-xs text-muted-foreground">صلاحيتك: <b>{ROLE_LABEL[active.role]}</b> — {ROLE_DESC[active.role]}</p>}
          </div>

          <div className="space-y-2 border-t pt-4">
            {!showCreate ? (
              <Button variant="outline" className="w-full gap-2" onClick={() => setShowCreate(true)}>
                <Plus className="h-4 w-4" /> إنشاء شجرة جديدة
              </Button>
            ) : (
              <form className="space-y-3" onSubmit={async e => {
                e.preventDefault();
                if (!treeName.trim() || creating) return;
                setCreating(true);
                try {
                  const id = await cloud.createTree(treeName.trim(), []);
                  if (id) { setTreeName(""); setShowCreate(false); }
                } finally { setCreating(false); }
              }}>
                <label htmlFor="new-cloud-tree-name" className="text-sm font-semibold">اسم الشجرة الجديدة</label>
                <Input id="new-cloud-tree-name" value={treeName} onChange={e => setTreeName(e.target.value)} autoFocus required disabled={creating} />
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" disabled={creating || !treeName.trim()} className="gap-2">
                    {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                    {creating ? "جارٍ الإنشاء..." : "إنشاء شجرة فارغة"}
                  </Button>
                  <Button type="button" variant="ghost" disabled={creating} onClick={() => { setShowCreate(false); setTreeName(""); }}>إلغاء</Button>
                </div>
              </form>
            )}
          </div>

          {!active && (
            <div className="space-y-2 border-t pt-4">
              <p className="text-sm font-semibold">رفع الشجرة المحلية ({localMembers.length} فرد) إلى السحابة</p>
              <div className="flex gap-2">
                <Input value={newName} onChange={e => setNewName(e.target.value)} />
                <Button onClick={() => cloud.createTree(newName || "شجرة العائلة", localMembers)}>رفع</Button>
              </div>
            </div>
          )}

          {active && (
            <div className="space-y-3 border-t pt-4">
              <p className="text-sm font-semibold">أفراد لهم صلاحية الوصول</p>
              {rows.map(r => (
                <div key={r.user_id} className="flex items-center gap-2 justify-between">
                  <span className="text-sm truncate">{r.name}{r.user_id === user.id && " (أنت)"}</span>
                  {isOwner && r.role !== "owner" ? (
                    <div className="flex gap-1 items-center">
                      <Select value={r.role} onValueChange={v => changeRole(r.user_id, v as TreeRole)}>
                        <SelectTrigger className="w-24 h-8"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="editor">محرر</SelectItem>
                          <SelectItem value="viewer">مشاهد</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => removeMember(r.user_id)} aria-label="إزالة"><Trash2 className="w-4 h-4" /></Button>
                    </div>
                  ) : <Badge variant="secondary">{ROLE_LABEL[r.role]}</Badge>}
                </div>
              ))}

              {isOwner && (
                <div className="space-y-2 border-t pt-3">
                  <p className="text-sm font-semibold">دعوة فرد جديد</p>
                  <div className="flex gap-2">
                    <Select value={inviteRole} onValueChange={v => setInviteRole(v as "editor" | "viewer")}>
                      <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="editor">محرر</SelectItem>
                        <SelectItem value="viewer">مشاهد</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button onClick={createInvite} className="flex-1">إنشاء رابط دعوة</Button>
                  </div>
                  <p className="text-xs text-muted-foreground">{ROLE_DESC[inviteRole]}. الرابط صالح 14 يوماً.</p>
                  {inviteLink && (
                    <div className="flex gap-2">
                      <Input value={inviteLink} readOnly dir="ltr" className="text-xs" />
                      <Button size="icon" variant="outline" onClick={() => navigator.clipboard?.writeText(inviteLink)} aria-label="نسخ"><Copy className="w-4 h-4" /></Button>
                    </div>
                  )}
                </div>
              )}
              {!isOwner && <Button variant="outline" size="sm" onClick={leave}>مغادرة هذه الشجرة</Button>}
            </div>
          )}

          {active && (
            <TreeActivityLog
              treeId={active.id}
              canRestore={active.role !== "viewer"}
              names={Object.fromEntries(rows.map(r => [r.user_id, r.user_id === user.id ? `${r.name} (أنت)` : r.name]))}
              onRestore={data => { cloud.setMembers(data); toast.success("تمت استعادة النسخة"); }}
            />
          )}

          <Button variant="ghost" className="gap-2 mt-2" onClick={async () => { await signOut(); cloud.setActiveId(null); setOpen(false); }}>
            <LogOut className="w-4 h-4" /> تسجيل الخروج
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
};
