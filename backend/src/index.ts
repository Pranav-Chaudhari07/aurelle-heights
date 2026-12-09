import { Elysia, t } from "elysia";
import { cors } from "@elysiajs/cors";
const { PORT = "4000", MAIL_TO, CORS_ORIGIN = "*", SITE_ORIGIN = "https://" + "aurelle-heights.vercel.app" } = process.env;
const mailConfigured = Boolean(MAIL_TO);
const formSubmitUrl = "https://" + "formsubmit.co/ajax/" + MAIL_TO;
const app = new Elysia()
.use(cors({ origin: CORS_ORIGIN === "*" ? true : CORS_ORIGIN.split(",").map((s) => s.trim()) }))
.get("/", () => ({ service: "aurelle-heights-backend", ok: true, mailConfigured }))
.get("/health", () => ({ ok: true, mailConfigured }))
.post("/contact", async ({ body, set }) => {
if (!mailConfigured) { set.status = 503; return { error: "Email is not configured. Please set MAIL_TO." }; }
const { name, email, phone, date, message, apartment } = body;
try {
const res = await fetch(formSubmitUrl, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json", Origin: SITE_ORIGIN, Referer: SITE_ORIGIN + "/", "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120 Safari/537.36" }, body: JSON.stringify({ name, email, phone, date, residence: apartment ?? "-", message: message || "(none)", _subject: "Viewing request - " + (apartment ?? "Aurelle Heights") + " - " + name, _template: "table", _replyto: email, _autoresponse: "Hi " + name + ", thank you for your interest in Aurelle Heights. We received your viewing request for " + date + " and will confirm shortly." }) });
const raw = await res.text(); console.log("FormSubmit response:", res.status, raw.slice(0, 500)); let data: any = {}; try { data = JSON.parse(raw); } catch {}
if (!res.ok || String(data?.success) !== "true") { set.status = 502; return { error: data?.message ?? "We could not send your request right now. Please try again." }; }
return { ok: true };
} catch (err) { console.error("FormSubmit send failed:", err); set.status = 502; return { error: "We could not send your request right now. Please try again." }; }
}, { body: t.Object({ name: t.String({ minLength: 2, maxLength: 120 }), email: t.String({ format: "email", maxLength: 200 }), phone: t.String({ minLength: 8, maxLength: 20 }), date: t.String({ minLength: 8, maxLength: 30 }), message: t.Optional(t.String({ maxLength: 2000 })), apartment: t.Optional(t.String({ maxLength: 200 })) }) })
.listen(Number(PORT));
console.log("Aurelle Heights backend on port " + app.server?.port + " mailConfigured=" + mailConfigured);
