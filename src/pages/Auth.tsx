import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { toast } from "sonner";

const GoogleG = () => (
  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
);

const Auth = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    const pending = localStorage.getItem("pending_invite");
    navigate(pending ? `/invite/${pending}` : "/", { replace: true });
  }, [user, navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    if (mode === "in") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) toast.error("البريد أو كلمة المرور غير صحيحة");
    } else {
      const { error } = await supabase.auth.signUp({
        email, password, options: { emailRedirectTo: window.location.origin, data: { full_name: name } },
      });
      if (error) toast.error(error.message);
      else toast.success("تم إنشاء الحساب، افحص بريدك لتأكيده");
    }
    setBusy(false);
  };

  const social = async (p: "google" | "lovable") => {
    const r = await lovable.auth.signInWithOAuth(p, { redirect_uri: window.location.origin + "/auth" });
    if (r.error) toast.error("تعذر تسجيل الدخول");
  };

  return (
    <div dir="rtl" className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-background to-muted/30">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>{mode === "in" ? "تسجيل الدخول" : "إنشاء حساب"}</CardTitle>
          <CardDescription>للمزامنة السحابية ومشاركة الشجرة مع العائلة</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2">
            <Button type="button" variant="outline" onClick={() => social("google")} className="gap-2"><GoogleG /> المتابعة باستخدام Google</Button>
            <Button type="button" variant="outline" onClick={() => social("lovable")} className="gap-2"><LovableMark /> المتابعة باستخدام Lovable</Button>
          </div>
          <div className="text-center text-xs text-muted-foreground">أو بالبريد الإلكتروني</div>
          <form onSubmit={submit} className="space-y-3">
            {mode === "up" && (
              <div className="space-y-1"><Label>الاسم</Label><Input value={name} onChange={e => setName(e.target.value)} required /></div>
            )}
            <div className="space-y-1"><Label>البريد الإلكتروني</Label><Input type="email" dir="ltr" value={email} onChange={e => setEmail(e.target.value)} required /></div>
            <div className="space-y-1"><Label>كلمة المرور</Label><Input type="password" dir="ltr" minLength={6} value={password} onChange={e => setPassword(e.target.value)} required /></div>
            <Button type="submit" className="w-full" disabled={busy}>{mode === "in" ? "دخول" : "إنشاء الحساب"}</Button>
          </form>
          <button type="button" className="text-sm text-primary w-full" onClick={() => setMode(mode === "in" ? "up" : "in")}>
            {mode === "in" ? "ليس لديك حساب؟ أنشئ حساباً" : "لديك حساب؟ سجّل الدخول"}
          </button>
          <Button variant="ghost" className="w-full" onClick={() => navigate("/")}>العودة دون تسجيل (حفظ محلي فقط)</Button>
        </CardContent>
      </Card>
    </div>
  );
};
export default Auth;
