import { useRef, useState } from "react";
import { FamilyMember } from "@/types/family";
import { Button } from "@/components/ui/button";
import { Download, Upload } from "lucide-react";
import { toast } from "sonner";
import { exportGedcom, importGedcom } from "@/utils/gedcom";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

interface DataExportImportProps {
  members: FamilyMember[];
  onImport: (members: FamilyMember[]) => void;
  readOnly?: boolean;
}

export const DataExportImport = ({ members, onImport, readOnly = false }: DataExportImportProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const gedcomInputRef = useRef<HTMLInputElement>(null);
  const [pendingData, setPendingData] = useState<FamilyMember[] | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [importing, setImporting] = useState(false);

  const handleExport = (format: "json" | "ged") => {
    const data = format === "ged" ? exportGedcom(members) : JSON.stringify(members, null, 2);
    const blob = new Blob([data], { type: format === "ged" ? "text/plain;charset=utf-8" : "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.download = `family-tree-${new Date().toISOString().slice(0, 10)}.${format}`;
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);
    toast.success(format === "ged" ? "تم تصدير GEDCOM بنجاح — الصور غير مضمّنة، احتفظ بنسخة JSON لحفظها" : "تم تصدير البيانات بنجاح");
  };

  const handleGedcomImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || readOnly) return;
    setImporting(true);
    try {
      const result = importGedcom(await file.arrayBuffer());
      setWarnings(result.warnings);
      if (members.length || result.warnings.length) setPendingData(result.members);
      else { onImport(result.members); toast.success(`تم استيراد ${result.members.length} فرد بنجاح`); }
    } catch (error) {
      toast.error(error instanceof Error ? `تعذر استيراد GEDCOM: ${error.message}` : "تعذر قراءة ملف GEDCOM");
    } finally { setImporting(false); }
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setWarnings([]);

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (!Array.isArray(parsed)) {
          toast.error("الملف لا يحتوي على بيانات صالحة");
          return;
        }
        const valid = parsed.every(
          (m: any) => m.id && m.name && m.gender && m.relation
        );
        if (!valid) {
          toast.error("بعض البيانات في الملف غير مكتملة");
          return;
        }
        // If there are existing members, ask user what to do
        if (members.length > 0) {
          setPendingData(parsed as FamilyMember[]);
        } else {
          onImport(parsed as FamilyMember[]);
          toast.success(`تم استيراد ${parsed.length} فرد بنجاح`);
        }
      } catch {
        toast.error("تعذر قراءة الملف. تأكد أنه ملف JSON صالح");
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleReplace = () => {
    if (pendingData) {
      onImport(pendingData);
      toast.success(`تم استبدال البيانات بـ ${pendingData.length} فرد`);
      setPendingData(null);
    }
  };

  const handleMerge = () => {
    if (pendingData) {
      const existingIds = new Set(members.map((m) => m.id));
      const newMembers = pendingData.filter((m) => !existingIds.has(m.id));
      const merged = [...members, ...newMembers];
      onImport(merged);
      toast.success(`تم دمج ${newMembers.length} فرد جديد (تم تجاهل ${pendingData.length - newMembers.length} مكرر)`);
      setPendingData(null);
    }
  };

  return (
    <>
      <div className="flex gap-2">
        <DropdownMenu dir="rtl">
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="gap-2" disabled={members.length === 0} aria-label="تصدير البيانات">
              <Download className="w-4 h-4" /><span className="hidden sm:inline">تصدير</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => handleExport("json")}>تصدير JSON</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => handleExport("ged")}>تصدير GEDCOM</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <DropdownMenu dir="rtl">
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="gap-2" disabled={readOnly || importing} aria-label="استيراد البيانات">
              <Upload className="w-4 h-4" /><span className="hidden sm:inline">استيراد</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => fileInputRef.current?.click()}>استيراد JSON</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => gedcomInputRef.current?.click()}>استيراد GEDCOM</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <input ref={gedcomInputRef} type="file" accept=".ged,.gedcom" onChange={handleGedcomImport} className="hidden" aria-label="ملف GEDCOM" />
        <input
          ref={fileInputRef}
          type="file"
          accept=".json"
          onChange={handleImport}
          className="hidden"
        />
      </div>

      <Dialog open={!!pendingData} onOpenChange={(open) => !open && setPendingData(null)}>
        <DialogContent dir="rtl">
          <DialogHeader>
            <DialogTitle>استيراد البيانات</DialogTitle>
            <DialogDescription>
              لديك حالياً <strong>{members.length}</strong> فرد. الملف المستورد يحتوي على <strong>{pendingData?.length ?? 0}</strong> فرد. كيف تريد المتابعة؟
            </DialogDescription>
          </DialogHeader>
          {warnings.length > 0 && <ul className="list-disc list-inside text-sm text-muted-foreground space-y-2">{warnings.map(warning => <li key={warning}>{warning}</li>)}</ul>}
          <DialogFooter className="flex gap-2 sm:gap-0">
            {members.length > 0 && <Button variant="outline" onClick={handleMerge}>
              دمج (إضافة الجدد فقط)
            </Button>}
            <Button variant={members.length ? "destructive" : "default"} onClick={handleReplace}>
              {members.length ? "استبدال الكل" : "استيراد"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
