import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const json = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const BUCKET = "wine-photos";

const extractPath = (value: string): string | null => {
  const marker = `/${BUCKET}/`;
  const index = value.indexOf(marker);
  if (index === -1) return value.startsWith("http") ? null : value;
  return value.substring(index + marker.length).split("?")[0];
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Methode nicht erlaubt" }, 405);

  try {
    const body = await req.json();
    const shareToken = typeof body?.share_token === "string" ? body.share_token : "";
    const wineId = typeof body?.wine_id === "string" ? body.wine_id : "";

    if (!/^[a-f0-9]{48}$/i.test(shareToken) || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(wineId)) {
      return json({ error: "Ungültige Anfrage" }, 400);
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { data: shareLink, error: shareError } = await supabase
      .from("share_links")
      .select("user_id")
      .eq("token", shareToken)
      .eq("is_active", true)
      .maybeSingle();

    if (shareError || !shareLink) return json({ error: "Freigabe nicht gefunden" }, 404);

    const { data: wine, error: wineError } = await supabase
      .from("wines")
      .select("photo_url")
      .eq("id", wineId)
      .eq("user_id", shareLink.user_id)
      .maybeSingle();

    if (wineError || !wine?.photo_url) return json({ error: "Foto nicht gefunden" }, 404);

    const path = extractPath(wine.photo_url);
    if (!path) return json({ error: "Foto nicht gefunden" }, 404);

    const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 3600);
    if (error || !data?.signedUrl) return json({ error: "Foto nicht verfügbar" }, 404);

    return json({ signedUrl: data.signedUrl });
  } catch (error) {
    console.error("shared-wine-photo error", error);
    return json({ error: "Foto konnte nicht geladen werden" }, 500);
  }
});
