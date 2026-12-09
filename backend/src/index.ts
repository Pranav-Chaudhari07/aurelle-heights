import { Elysia, t } from "elysia";
import { cors } from "@elysiajs/cors";
import nodemailer from "nodemailer";

/**
 * Aurelle Heights — contact / book-a-viewing backend.
 * Bun + Elysia. Sends a real email over SMTP (Gmail app password)
 * to the sales inbox, plus an automatic confirmation to the visitor.
 * All secrets come from environment variables — never commit them.
 */

const {
  PORT = "4000",
  SMTP_HOST = "smtp.gmail.com",
  SMTP_PORT = "465",
  SMTP_USER,
  SMTP_PASS, // Gmail *app password*, not the account password
  MAIL_TO, // sales inbox that receives viewing requests
  MAIL_FROM, // defaults to SMTP_USER
  CORS_ORIGIN = "*",
} = process.env;

const mailConfigured = Boolean(SMTP_USER && SMTP_PASS && MAIL_TO);

const transporter = mailConfigured
  ? nodemailer.createTransport({
      host: SMTP_HOST,
      port: Number(SMTP_PORT),
      secure: Number(SMTP_PORT) === 465,
      auth: { user: SMTP_USER, pass: SMTP_PASS },
    })
  : null;

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

const app = new Elysia()
  .use(cors({ origin: CORS_ORIGIN === "*" ? true : CORS_ORIGIN.split(",").map((s) => s.trim()) }))
  .get("/", () => ({ service: "aurelle-heights-backend", ok: true, mailConfigured }))
  .get("/health", () => ({ ok: true, mailConfigured }))
  .post(
    "/contact",
    async ({ body, set }) => {
      if (!transporter) {
        set.status = 503;
        return { error: "Email is not configured on the server yet. Please set SMTP_USER, SMTP_PASS and MAIL_TO." };
      }
      const { name, email, phone, date, message, apartment } = body;
      const from = MAIL_FROM ?? SMTP_USER;
      try {
        // 1) Viewing request -> sales inbox
        await transporter.sendMail({
          from: `"Aurelle Heights" <${from}>`,
          to: MAIL_TO,
          replyTo: email,
          subject: `Viewing request — ${apartment ?? "Aurelle Heights"} — ${name}`,
          text: [
            `Name: ${name}`,
            `Email: ${email}`,
            `Phone: ${phone}`,
            `Preferred date: ${date}`,
            `Residence: ${apartment ?? "-"}`,
            ``,
            `Message:`,
            message || "(none)",
          ].join("\n"),
          html: `<h2>New viewing request</h2>
            <p><b>Name:</b> ${esc(name)}<br/><b>Email:</b> ${esc(email)}<br/>
            <b>Phone:</b> ${esc(phone)}<br/><b>Preferred date:</b> ${esc(date)}<br/>
            <b>Residence:</b> ${esc(apartment ?? "-")}</p>
            <p>${esc(message || "(no message)")}</p>`,
        });
        // 2) Automatic confirmation -> visitor
        await transporter.sendMail({
          from: `"Aurelle Heights" <${from}>`,
          to: email,
          subject: "Your Aurelle Heights viewing request",
          text: `Hi ${name},\n\nThank you for your interest in Aurelle Heights (${apartment ?? "our residences"}). We have received your viewing request for ${date} and will confirm shortly.\n\n— Aurelle Heights, Financial District, Hyderabad`,
          html: `<p>Hi ${esc(name)},</p><p>Thank you for your interest in <b>Aurelle Heights</b> (${esc(apartment ?? "our residences")}). We have received your viewing request for <b>${esc(date)}</b> and will confirm shortly.</p><p>— Aurelle Heights, Financial District, Hyderabad</p>`,
        });
        return { ok: true };
      } catch (err) {
        console.error("SMTP send failed:", err);
        set.status = 502;
        return { error: "We could not send your request right now. Please try again in a few minutes." };
      }
    },
    {
      body: t.Object({
        name: t.String({ minLength: 2, maxLength: 120 }),
        email: t.String({ format: "email", maxLength: 200 }),
        phone: t.String({ minLength: 8, maxLength: 20 }),
        date: t.String({ minLength: 8, maxLength: 30 }),
        message: t.Optional(t.String({ maxLength: 2000 })),
        apartment: t.Optional(t.String({ maxLength: 200 })),
      }),
    }
  )
  .listen(Number(PORT));

console.log(`Aurelle Heights backend on http://localhost:${app.server?.port} (mailConfigured=${mailConfigured})`);
