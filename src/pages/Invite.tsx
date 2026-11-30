import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";

const Invite = () => {
  const { token } = useParams();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (loading || !token) return;
    if (!user) { localStorage.setItem("pending_invite", token); navigate("/auth", { replace: true }); return; }
    supabase.rpc("accept_tree_invite", { _token: token }).then(({ data, error }) => {
      localStorage.removeItem("pending_invite");
      if (error || !data) { setError("رابط الدعوة غير صالح أو منتهي الصلاحية"); return; }
      localStorage.setItem("family_tree_active_cloud", data as string);
      navigate("/", { replace: true });
    });
  }, [user, loading, token, navigate]);

  return (
    <div dir="rtl" className="min-h-screen flex flex-col items-center justify-center gap-4 p-4 text-center">
      <p className="text-lg">{error ?? "جارٍ قبول الدعوة..."}</p>
      {error && <Button onClick={() => navigate("/")}>العودة للرئيسية</Button>}
    </div>
  );
};
export default Invite;
