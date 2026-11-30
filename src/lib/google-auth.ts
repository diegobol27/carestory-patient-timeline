import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";

// Choose by the active auth backend, not Vite's build mode: Preview may also
// run production builds, while GoDaddy supplies its external backend config.
export async function signInGoogle() {
  const redirect = window.location.origin + "/auth";
  const backendUrl = window.__CARESTORY_SUPABASE_CONFIG__?.url || import.meta.env.VITE_SUPABASE_URL;
  if (!backendUrl) throw new Error("No fue posible identificar el servicio de autenticación");
  const managed = new URL(backendUrl).hostname === "nefevafddludrdbuxgks.supabase.co";
  if (!managed) {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: redirect },
    });
    if (error) throw error;
    return;
  }

  const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: redirect });
  if (result.error) throw result.error;
  if ("redirected" in result && result.redirected) return;

  // The generated integration calls setSession on this same client, retaining
  // brokeredPreviewStorage and automatic refresh. Verify before navigation.
  const { data, error } = await supabase.auth.getUser();
  if (error) throw error;
  if (!data.user) throw new Error("No fue posible confirmar la sesión de Google");
  return data.user;
}