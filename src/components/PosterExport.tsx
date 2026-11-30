import { useRef, useState } from "react";
import { FamilyMember, Relation } from "@/types/family";
import { Button } from "@/components/ui/button";
import { FileDown, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { calculateAge } from "@/utils/dateUtils";

const SIZES = { A3: [297, 420], A2: [420, 594], A1: [594, 841], A0: [841, 1189] } as const;
type Size = keyof typeof SIZES;

const LEVELS: { title: string; relations: Relation[]; color: string }[] = [
  { title: "الأجداد", relations: ["grandfather", "grandmother"], color: "#8B5E34" },
  { title: "الوالدان والأعمام", relations: ["father", "mother", "uncle", "aunt"], color: "#B5651D" },
  { title: "الجيل الحالي", relations: ["self", "spouse", "sibling", "cousin"], color: "#2E7D5B" },
  { title: "الأبناء", relations: ["son", "daughter", "nephew", "niece"], color: "#3B6EA5" },
  { title: "الأحفاد", relations: ["grandson", "granddaughter"], color: "#7B4B94" },
];

const year = (d?: string) => (d ? new Date(d).getFullYear() : "");
const hijriYear = (d?: string) =>
  d ? new Date(d).toLocaleDateString("ar-SA-u-ca-islamic", { year: "numeric" }) : "";

export const PosterExport = ({ members }: { members: FamilyMember[] }) => {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [size, setSize] = useState<Size>("A2");
  const [orient, setOrient] = useState<"landscape" | "portrait">("landscape");
  const [title, setTitle] = useState("شجرة عائلة " + (members.find((m) => m.relation === "self")?.name.split(" ").pop() ?? ""));
  const posterRef = useRef<HTMLDivElement>(null);

  const [w, h] = orient === "landscape" ? [SIZES[size][1], SIZES[size][0]] : SIZES[size];
  const pxW = 1600;
  const pxH = Math.round((pxW * h) / w);

  const generate = async () => {
    if (!posterRef.current) return;
    setBusy(true);
    try {
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import("html2canvas-pro"), import("jspdf")]);
      const scale = size === "A3" ? 2 : size === "A2" ? 3 : 4;
      const canvas = await html2canvas(posterRef.current, { scale, useCORS: true, backgroundColor: "#FBF6EE" });
      const pdf = new jsPDF({ orientation: orient, unit: "mm", format: [w, h].sort((a, b) => a - b) as [number, number] });
      pdf.addImage(canvas.toDataURL("image/jpeg", 0.95), "JPEG", 0, 0, w, h);
      pdf.setProperties({ title });
      pdf.save(`family-poster-${size}.pdf`);
      toast.success("تم إنشاء ملف البوستر PDF");
      setOpen(false);
    } catch (e) {
      console.error(e);
      toast.error("تعذر إنشاء ملف PDF");
    } finally {
      setBusy(false);
    }
  };

  const levels = LEVELS.map((l) => ({ ...l, list: members.filter((m) => l.relations.includes(m.relation)) })).filter((l) => l.list.length);
  const maxCount = Math.max(1, ...levels.map((l) => l.list.length));
  const circle = Math.min(150, Math.max(70, (pxW - 160) / maxCount - 40), (pxH - 360) / Math.max(1, levels.length) - 90);

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)} className="gap-1 sm:gap-2" disabled={!members.length}>
        <FileDown className="w-4 h-4" />
        <span className="hidden md:inline">بوستر PDF</span>
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent dir="rtl" className="max-w-md">
          <DialogHeader>
            <DialogTitle>تصدير بوستر العائلة PDF</DialogTitle>
            <DialogDescription>ملف عالي الدقة جاهز للطباعة بحجم كبير.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div><Label>عنوان البوستر</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>المقاس</Label>
                <Select value={size} onValueChange={(v) => setSize(v as Size)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{Object.keys(SIZES).map((s) => <SelectItem key={s} value={s}>{s} ({SIZES[s as Size].join("×")} مم)</SelectItem>)}</SelectContent>
                </Select></div>
              <div><Label>الاتجاه</Label>
                <Select value={orient} onValueChange={(v) => setOrient(v as typeof orient)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="landscape">أفقي</SelectItem><SelectItem value="portrait">عمودي</SelectItem></SelectContent>
                </Select></div>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={generate} disabled={busy} className="gap-2">
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileDown className="w-4 h-4" />}
              {busy ? "جاري الإنشاء..." : "تنزيل PDF"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {open && (
        <div style={{ position: "fixed", left: -99999, top: 0 }} aria-hidden>
          <div ref={posterRef} dir="rtl" style={{ width: pxW, height: pxH, background: "#FBF6EE", fontFamily: "Tajawal, Cairo, 'Noto Naskh Arabic', sans-serif", color: "#3A2A1A", padding: 50, boxSizing: "border-box", display: "flex", flexDirection: "column", border: "14px double #8B5E34" }}>
            <div style={{ textAlign: "center", marginBottom: 20 }}>
              <div style={{ fontSize: 56, fontWeight: 800, color: "#6B3F1D" }}>{title}</div>
              <div style={{ width: 260, height: 3, background: "#C9A46A", margin: "12px auto" }} />
              <div style={{ fontSize: 20, color: "#8B6B4A" }}>{members.length} فرداً · {levels.length} أجيال</div>
            </div>
            <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-around" }}>
              {levels.map((l, i) => (
                <div key={l.title} style={{ position: "relative" }}>
                  {i > 0 && <div style={{ position: "absolute", top: -30, left: "50%", width: 3, height: 26, background: "#C9A46A" }} />}
                  <div style={{ textAlign: "center", fontSize: 22, fontWeight: 700, color: l.color, marginBottom: 10 }}>{l.title}</div>
                  <div style={{ display: "flex", justifyContent: "center", flexWrap: "wrap", gap: 36, borderTop: `2px solid ${l.color}55`, paddingTop: 14 }}>
                    {l.list.map((m) => (
                      <div key={m.id} style={{ width: circle + 40, textAlign: "center" }}>
                        <div style={{ width: circle, height: circle, margin: "0 auto", borderRadius: "50%", border: `5px solid ${l.color}`, overflow: "hidden", background: `${l.color}22`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: circle / 2.6, fontWeight: 700, color: l.color }}>
                          {m.photo ? <img src={m.photo} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : m.name.charAt(0)}
                        </div>
                        <div style={{ fontSize: 19, fontWeight: 700, marginTop: 8, lineHeight: 1.3 }}>{m.name}</div>
                        {m.birthDate && (
                          <div style={{ fontSize: 14, color: "#7A5C3E", marginTop: 3 }}>
                            {year(m.birthDate)}{m.deathDate ? ` – ${year(m.deathDate)}` : ""} م
                            <br />{hijriYear(m.birthDate)}{m.deathDate ? ` – ${hijriYear(m.deathDate)}` : ""}
                            <br />{calculateAge(m.birthDate, m.deathDate)}{m.deathDate ? " · رحمه الله" : ""}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div style={{ textAlign: "center", fontSize: 14, color: "#8B6B4A", marginTop: 16 }}>
              {new Date().toLocaleDateString("ar-SA-u-ca-gregory", { dateStyle: "long" })} · {new Date().toLocaleDateString("ar-SA-u-ca-islamic", { dateStyle: "long" })}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
