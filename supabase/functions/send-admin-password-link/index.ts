import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const allowedOrigins = new Set([
  "https://www.techglovia.com",
  "https://techglovia.com",
  "https://techglovia-website-1jjibx7c9-shubh-6c95.vercel.app",
  "https://techglovia-website-git-recovery-restore-produ-2939d8-shubh-6c95.vercel.app",
  "https://techglovia-website-18reoyu5g-shubh-6c95.vercel.app",
  "https://techglovia-website-gdhmdavdd-shubh-6c95.vercel.app",
]);
const corsFor = (origin: string) => ({
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
  "Vary": "Origin",
});
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[c] ?? c));
function claims(token: string) {
  try {
    const p = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(p + "=".repeat((4 - p.length % 4) % 4)));
  } catch { return {}; }
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin") || "";
  if (!allowedOrigins.has(origin)) return new Response("Forbidden", { status: 403 });
  const cors = corsFor(origin);
  const json = (body: Record<string, unknown>, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: cors });
  if (req.method === "OPTIONS") return new Response("ok", { status: 200, headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  try {
    const auth = req.headers.get("Authorization") || "";
    const token = auth.replace(/^Bearer\s+/i, "");
    if (!token) return json({ error: "Authentication required." }, 401);

    const url = Deno.env.get("SUPABASE_URL");
    const anon = Deno.env.get("SUPABASE_ANON_KEY");
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const zohoToken = Deno.env.get("ZOHO_CPAAS_SEND_TOKEN");
    const zohoUrl = Deno.env.get("ZOHO_CPAAS_EMAIL_API_URL") || "https://cpaas.zoho.in/v1.1/email";
    const fromEmail = Deno.env.get("CANDIDATE_RECEIPT_FROM") || "info@techglovia.com";
    const fromName = Deno.env.get("CANDIDATE_RECEIPT_FROM_NAME") || "TechGlovia";
    if (!url || !anon || !service || !zohoToken) {
      console.error("Missing required password-email configuration.");
      return json({ error: "Zoho transactional email is not configured on the server." }, 503);
    }

    const caller = createClient(url, anon, { global: { headers: { Authorization: auth } } });
    const { data: { user }, error: userError } = await caller.auth.getUser(token);
    if (userError || !user || user.app_metadata?.role !== "admin") {
      return json({ error: "Owner access required." }, 403);
    }
    const sid = claims(token).session_id;
    if (!sid) return json({ error: "Active owner session required. Sign in again." }, 403);

    const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: session, error: sessionError } = await admin.from("admin_sessions")
      .select("id").eq("session_id", sid).eq("user_id", user.id)
      .is("revoked_at", null).maybeSingle();
    if (sessionError || !session) return json({ error: "Active owner session could not be verified. Sign in again." }, 403);

    const body = await req.json().catch(() => null);
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "A valid recruiter email address is required." }, 400);

    const { data: users, error: listError } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    if (listError) return json({ error: "Could not verify the recruiter account." }, 500);
    const target = (users.users || []).find((u) => u.email?.toLowerCase() === email);
    if (!target || target.app_metadata?.role !== "recruiter") {
      return json({ error: "This email does not belong to an active TechGlovia recruiter account." }, 404);
    }

    const { data: generated, error: linkError } = await admin.auth.admin.generateLink({
      type: "recovery",
      email,
      options: { redirectTo: "https://www.techglovia.com/admin?reset=1" },
    });
    if (linkError || !generated?.properties?.action_link) {
      console.error("Supabase recovery link generation failed:", linkError?.message || "No action link returned");
      return json({ error: "Could not generate a secure password link. Please try again." }, 502);
    }

    const safeName = escapeHtml(String(target.user_metadata?.full_name || target.app_metadata?.display_name || "there"));
    const safeEmail = escapeHtml(email);
    const actionLink = String(generated.properties.action_link);
    const html = `<div style="margin:0;background:#f3f5f9;padding:32px 12px;font-family:Arial,Helvetica,sans-serif;color:#182235">
      <div style="max-width:600px;margin:0 auto;background:#fff;border:1px solid #e5e9f0;border-radius:16px;overflow:hidden">
        <div style="padding:28px 32px;background:#101a31;color:#fff"><div style="font-size:13px;letter-spacing:2px;color:#8dd8e8;font-weight:bold">TECHGLOVIA · TEAM ACCESS</div><h1 style="font-size:24px;margin:14px 0 6px">Set or reset your password</h1><p style="margin:0;color:#d7e1f0">A secure password link was requested for your TechGlovia recruiter account.</p></div>
        <div style="padding:30px 32px;font-size:15px;line-height:1.7"><p>Hello ${safeName},</p><p>Use the secure button below to create a new password for your TechGlovia team account.</p>
          <p style="margin:28px 0"><a href="${actionLink}" style="display:inline-block;padding:14px 22px;background:#087f9b;color:#fff;text-decoration:none;border-radius:8px;font-weight:bold">Set / reset password</a></p>
          <p>If the button does not work, copy and paste this address into your browser:<br><a href="${actionLink}" style="color:#087f9b;word-break:break-all">${actionLink}</a></p>
          <p>This link is single-use and expires. If you did not request it, you can ignore this email. Your account email is ${safeEmail}.</p><p>Kind regards,<br><strong>TechGlovia Team</strong></p></div>
        <div style="padding:18px 32px;background:#f7f9fc;border-top:1px solid #e8edf3;color:#758196;font-size:12px">This is an automated account-security email. Never share this link with anyone.</div>
      </div></div>`;
    const textBody = `Hello ${target.user_metadata?.full_name || target.app_metadata?.display_name || "there"},\n\nUse this secure, single-use link to set or reset your TechGlovia password:\n${actionLink}\n\nIf you did not request this, ignore this email. Never share this link.\n\nTechGlovia Team`;
    const response = await fetch(zohoUrl, {
      method: "POST",
      headers: { Authorization: zohoToken, Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({
        from: { address: fromEmail, name: fromName },
        to: [{ email_address: { address: email } }],
        subject: "Your TechGlovia password setup link",
        htmlbody: html,
        textbody: textBody,
      }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || result?.error) {
      console.error("Zoho password email delivery failed:", response.status, result);
      return json({ error: "Zoho could not send the password email. Please check the sender configuration and try again." }, 502);
    }

    await admin.from("admin_audit_events").insert({
      user_id: user.id, session_id: sid, event_type: "recruiter_password_link_sent",
      details: { recruiter_user_id: target.id, email },
    });
    return json({ success: true, provider: "Zoho CPaaS", sent: true });
  } catch (error) {
    console.error("Password-link email error:", error);
    return json({ error: "Unable to send the password email due to a server error." }, 500);
  }
});
