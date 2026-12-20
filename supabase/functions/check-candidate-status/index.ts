import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const allowed = (origin: string) =>
  origin === "https://www.techglovia.com" ||
  origin === "https://techglovia.com" ||
  /^https:\/\/techglovia-website-[a-z0-9-]+-shubh-6c95\.vercel\.app$/.test(origin);

const headers = (origin: string) => ({
  "Access-Control-Allow-Origin": allowed(origin) ? origin : "https://www.techglovia.com",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
});

const json = (body: Record<string, unknown>, status: number, origin: string) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...headers(origin), "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

Deno.serve(async (req) => {
  const origin = req.headers.get("origin") || "";
  if (req.method === "OPTIONS") return new Response("ok", { status: 200, headers: headers(origin) });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405, origin);
  if (!allowed(origin)) return json({ error: "Forbidden" }, 403, origin);

  try {
    const body = await req.json();
    const applicationRef = String(body.application_ref || "").trim();
    const accessCode = String(body.access_code || "").trim();
    if (!/^[A-Za-z0-9-]{5,80}$/.test(applicationRef) || !/^[A-Fa-f0-9]{32,128}$/.test(accessCode)) {
      return json({ error: "Invalid application details" }, 400, origin);
    }

    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(accessCode));
    const tokenHash = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

    const { data, error } = await admin
      .from("candidates")
      .select("application_status,status_updated_at")
      .eq("application_ref", applicationRef)
      .eq("tracking_token_hash", tokenHash)
      .maybeSingle();

    if (error) {
      console.error("Application status lookup failed", error.message);
      return json({ error: "Unable to check application status" }, 500, origin);
    }
    if (!data) return json({ error: "Application details could not be verified" }, 404, origin);

    return json({
      status: data.application_status || "Received",
      updated_at: data.status_updated_at || null,
    }, 200, origin);
  } catch (error) {
    console.error("Unexpected status lookup error", error);
    return json({ error: "Unable to check application status" }, 500, origin);
  }
});
