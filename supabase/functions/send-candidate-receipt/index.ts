import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const allowedOrigins = new Set(["https://www.techglovia.com", "https://techglovia.com"]);
const corsHeadersFor = (origin: string) => ({
  "Access-Control-Allow-Origin": origin,
  "Vary": "Origin",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
});
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[char] ?? char));

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin") || "";
  if (!allowedOrigins.has(origin)) return new Response("Forbidden", { status: 403 });
  const corsHeaders = corsHeadersFor(origin);
  const json = (status: number, body: Record<string, unknown>) =>
    new Response(JSON.stringify(body), { status, headers: corsHeaders });
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json(405, { error: "Method not allowed." });
  try {
    const { email, reference, accessCode } = await req.json();
    if (typeof email !== "string" || typeof reference !== "string" ||
        typeof accessCode !== "string" || email.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        !/^TG-\d{4}-[A-F0-9]{16}$/.test(reference) ||
        !/^[A-F0-9]{32}$/.test(accessCode)) {
      return json(400, { error: "Invalid application receipt details." });
    }
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const zohoSendToken = Deno.env.get("ZOHO_CPAAS_SEND_TOKEN");
    const fromEmail = Deno.env.get("CANDIDATE_RECEIPT_FROM") || "hr@techglovia.com";
    const fromName = Deno.env.get("CANDIDATE_RECEIPT_FROM_NAME") || "TechGlovia Recruitment";
    const zohoApiUrl = Deno.env.get("ZOHO_CPAAS_EMAIL_API_URL") || "https://cpaas.zoho.in/v1.1/email";
    if (!supabaseUrl || !serviceRoleKey || !zohoSendToken) {
      console.error("Missing required Zoho transactional email configuration.");
      return json(503, { error: "Zoho transactional email is not configured yet." });
    }
    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: candidate, error: lookupError } = await supabase
      .from("candidates").select("id,application_ref,email,tracking_token_hash")
      .eq("application_ref", reference).maybeSingle();
    if (lookupError) throw lookupError;
    if (!candidate || candidate.email.toLowerCase() !== email.toLowerCase()) {
      return json(404, { error: "Application receipt could not be verified." });
    }
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(accessCode));
    const suppliedHash = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
    if (suppliedHash !== candidate.tracking_token_hash) {
      return json(404, { error: "Application receipt could not be verified." });
    }
    const { error: secretStoreError } = await supabase.rpc("store_candidate_tracking_secret", {
      p_candidate_id: candidate.id,
      p_access_code: accessCode,
    });
    if (secretStoreError) {
      console.error("Could not securely store candidate tracking code:", secretStoreError.message);
      return json(503, { error: "The application was received, but its private tracking code could not be securely saved. Please contact support with your application reference." });
    }
    const safeReference = escapeHtml(reference);
    const safeCode = escapeHtml(accessCode);
    const trackingUrl = "https://www.techglovia.com/?section=tracking";
    const html = `
      <div style="margin:0;background:#f3f5f9;padding:32px 12px;font-family:Arial,Helvetica,sans-serif;color:#182235">
        <div style="max-width:620px;margin:0 auto;background:#fff;border:1px solid #e5e9f0;border-radius:16px;overflow:hidden">
          <div style="padding:28px 32px;background:#101a31;color:#fff">
            <div style="font-size:13px;letter-spacing:2px;color:#8dd8e8;font-weight:bold">TECHGLOVIA · GLOBAL TALENT</div>
            <h1 style="font-size:25px;line-height:1.3;margin:14px 0 6px">We've received your resume.</h1>
            <p style="margin:0;color:#d7e1f0;font-size:15px">Thank you for considering TechGlovia for your next career move.</p>
          </div>
          <div style="padding:30px 32px;font-size:15px;line-height:1.7">
            <p>Hello,</p>
            <p>This confirms that we have successfully received your resume and candidate profile. Thank you for taking the time to share your information with us.</p>
            <h2 style="font-size:18px;margin:25px 0 8px">What happens next?</h2>
            <p>Our recruitment team will review your profile and consider it for relevant opportunities based on your experience, skills, preferences and work authorization, where applicable. If there is a suitable match or we need additional information, a team member may contact you using the details you provided.</p>
            <p>Submitting a resume does not guarantee shortlisting, an interview or employment. We appreciate your patience while your profile is reviewed.</p>
            <div style="margin:26px 0;padding:20px;background:#f4f7fb;border:1px solid #e1e8f1;border-radius:12px">
              <h2 style="font-size:17px;margin:0 0 14px">Your application tracking details</h2>
              <p style="margin:8px 0 4px;color:#65738a;font-size:12px;text-transform:uppercase;letter-spacing:1px">Application reference</p>
              <p style="margin:0 0 14px;font-size:18px;font-weight:bold;letter-spacing:1px;color:#14223a">${safeReference}</p>
              <p style="margin:8px 0 4px;color:#65738a;font-size:12px;text-transform:uppercase;letter-spacing:1px">Private access code</p>
              <p style="margin:0;font-size:18px;font-weight:bold;letter-spacing:1.5px;color:#14223a;word-break:break-all">${safeCode}</p>
            </div>
            <p><strong>To check your application:</strong> visit <a href="${trackingUrl}" style="color:#087f9b">TechGlovia Application Tracking</a>, then enter both details exactly as shown above.</p>
            <p><strong>Please keep this email and your private access code secure.</strong> Anyone with both details may be able to view this application's status. TechGlovia will never ask you to post or share this code publicly.</p>
            <p>For questions, reply to this email or contact <a href="mailto:info@techglovia.com" style="color:#087f9b">info@techglovia.com</a>. Include your application reference, but do not include your private access code in an ordinary support message.</p>
            <p style="margin-top:28px">Kind regards,<br><strong>Recruitment Team</strong><br>TechGlovia</p>
          </div>
          <div style="padding:18px 32px;background:#f7f9fc;border-top:1px solid #e8edf3;color:#758196;font-size:12px;line-height:1.6">This is an automated confirmation that your resume was received. Your information will be handled in line with the TechGlovia Privacy Policy. Please do not reply with sensitive identity or financial information.</div>
        </div>
      </div>`;
    const textBody = `We've received your resume.
Thank you for considering TechGlovia. Our recruitment team will review your profile for relevant opportunities and may contact you if there is a suitable match or further information is needed. Submission does not guarantee shortlisting, interview or employment.

APPLICATION TRACKING
Application reference: ${reference}
Private access code: ${accessCode}
Track your application: ${trackingUrl}

Keep both details secure. Anyone with both may be able to view your application status. For help, contact info@techglovia.com and quote your application reference only.

Kind regards,
Recruitment Team
TechGlovia`;
    const response = await fetch(zohoApiUrl, {
      method: "POST",
      headers: { "Authorization": zohoSendToken, "Accept": "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({
        from: { address: fromEmail, name: fromName },
        to: [{ email_address: { address: email } }],
        subject: `TechGlovia has received your resume | ${reference}`,
        htmlbody: html,
        textbody: textBody,
      }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || result?.error) {
      console.error("Zoho CPaaS delivery failed:", response.status, result);
      return json(502, { error: "The confirmation email could not be delivered." });
    }
    return json(200, { sent: true, provider: "Zoho CPaaS", response: result });
  } catch (error) {
    console.error("Candidate receipt email error:", error);
    return json(500, { error: "Unable to process the confirmation email." });
  }
});
