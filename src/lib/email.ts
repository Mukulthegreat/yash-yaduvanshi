import { Resend } from "resend";
import { ensureDbReady } from "@/db";
import { emailLogs } from "@/db/schema";
import { sanitizeHtmlInput } from "./security";

export function isEmailProviderConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY);
}

function getSiteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(
    /\/$/,
    ""
  );
}

function wrapEmailLayout(title: string, bodyHtml: string): string {
  return `
  <!DOCTYPE html>
  <html>
    <body style="margin:0;padding:0;background:#05070e;color:#e2e8f0;font-family:Inter,Arial,sans-serif;">
      <div style="max-width:620px;margin:32px auto;background:#0b1124;border:1px solid rgba(59,130,246,0.28);border-radius:16px;overflow:hidden;">
        <div style="padding:24px 28px;background:linear-gradient(135deg,#0f172a,#1e1b4b);border-bottom:1px solid rgba(148,163,184,0.16);">
          <div style="font-size:12px;letter-spacing:0.18em;color:#60a5fa;text-transform:uppercase;font-weight:700;">Yash Yaduvanshi</div>
          <h1 style="margin:8px 0 0;font-size:22px;color:#ffffff;">${sanitizeHtmlInput(title)}</h1>
        </div>
        <div style="padding:28px;line-height:1.65;font-size:15px;color:#cbd5e1;">
          ${bodyHtml}
        </div>
        <div style="padding:18px 28px;background:#070a14;border-top:1px solid rgba(148,163,184,0.12);font-size:12px;color:#64748b;">
          Yash Yaduvanshi Digital Publishing • Secure Digital Delivery<br/>
          Questions? Reply or visit <a href="${getSiteUrl()}/contact" style="color:#60a5fa;">Support Center</a>
        </div>
      </div>
    </body>
  </html>`;
}

export async function sendTransactionalEmail(opts: {
  to: string;
  subject: string;
  templateName: string;
  html: string;
  metadata?: Record<string, unknown>;
}): Promise<{ status: "SENT" | "SKIPPED_NOT_CONFIGURED" | "FAILED"; id?: string }> {
  const db = await ensureDbReady();
  const apiKey = process.env.RESEND_API_KEY;
  const from =
    process.env.EMAIL_FROM ||
    "Yash Yaduvanshi Digital Store <onboarding@resend.dev>";

  if (!apiKey) {
    await db.insert(emailLogs).values({
      recipientEmail: opts.to,
      subject: opts.subject,
      templateName: opts.templateName,
      status: "SKIPPED_NOT_CONFIGURED",
      metadataJson: opts.metadata ?? {},
    });
    return { status: "SKIPPED_NOT_CONFIGURED" };
  }

  try {
    const resend = new Resend(apiKey);
    const result = await resend.emails.send({
      from,
      to: opts.to,
      subject: opts.subject,
      html: opts.html,
    });

    if (result.error) {
      await db.insert(emailLogs).values({
        recipientEmail: opts.to,
        subject: opts.subject,
        templateName: opts.templateName,
        status: "FAILED",
        errorMessage: result.error.message,
        metadataJson: opts.metadata ?? {},
      });
      return { status: "FAILED" };
    }

    await db.insert(emailLogs).values({
      recipientEmail: opts.to,
      subject: opts.subject,
      templateName: opts.templateName,
      status: "SENT",
      providerMessageId: result.data?.id ?? null,
      metadataJson: opts.metadata ?? {},
    });
    return { status: "SENT", id: result.data?.id };
  } catch (err) {
    await db.insert(emailLogs).values({
      recipientEmail: opts.to,
      subject: opts.subject,
      templateName: opts.templateName,
      status: "FAILED",
      errorMessage: err instanceof Error ? err.message : "Unknown email error",
      metadataJson: opts.metadata ?? {},
    });
    return { status: "FAILED" };
  }
}

export async function sendVerificationEmail(to: string, name: string, token: string) {
  const url = `${getSiteUrl()}/verify-email?token=${encodeURIComponent(token)}`;
  const html = wrapEmailLayout(
    "Verify Your Account",
    `<p>Hi ${sanitizeHtmlInput(name)},</p>
     <p>Welcome to <strong>Yash Yaduvanshi Digital Bookstore</strong>. Verify your email address to secure your digital library and order updates.</p>
     <p style="margin:24px 0;">
       <a href="${url}" style="display:inline-block;padding:12px 24px;background:linear-gradient(90deg,#2563eb,#7c3aed);color:#fff;text-decoration:none;border-radius:10px;font-weight:600;">Verify Email Address</a>
     </p>
     <p style="font-size:13px;color:#94a3b8;">This link expires in 24 hours.</p>`
  );
  return sendTransactionalEmail({
    to,
    subject: "Verify your Yash Yaduvanshi account",
    templateName: "VERIFY_EMAIL",
    html,
  });
}

export async function sendPasswordResetEmail(to: string, name: string, token: string) {
  const url = `${getSiteUrl()}/reset-password?token=${encodeURIComponent(token)}`;
  const html = wrapEmailLayout(
    "Reset Your Password",
    `<p>Hi ${sanitizeHtmlInput(name)},</p>
     <p>We received a request to reset your password. Click below to choose a new password:</p>
     <p style="margin:24px 0;">
       <a href="${url}" style="display:inline-block;padding:12px 24px;background:linear-gradient(90deg,#2563eb,#7c3aed);color:#fff;text-decoration:none;border-radius:10px;font-weight:600;">Reset Password</a>
     </p>
     <p style="font-size:13px;color:#94a3b8;">If you didn't request this, you can safely ignore this email. Link valid for 1 hour.</p>`
  );
  return sendTransactionalEmail({
    to,
    subject: "Password Reset — Yash Yaduvanshi",
    templateName: "RESET_PASSWORD",
    html,
  });
}

export async function sendOrderConfirmationEmail(opts: {
  to: string;
  customerName: string;
  orderNumber: string;
  formattedTotal: string;
  downloads: Array<{ title: string; downloadUrl: string; expiresAt: Date }>;
}) {
  const itemsList = opts.downloads
    .map(
      (d) => `
      <li style="margin:12px 0;padding:12px;background:#0f172a;border:1px solid rgba(59,130,246,0.2);border-radius:10px;">
        <div style="font-weight:600;color:#ffffff;">${sanitizeHtmlInput(d.title)}</div>
        <div style="margin-top:8px;">
          <a href="${d.downloadUrl}" style="display:inline-block;padding:8px 16px;background:#2563eb;color:#ffffff;text-decoration:none;border-radius:8px;font-size:13px;font-weight:600;">Download Watermarked PDF</a>
        </div>
        <div style="margin-top:6px;font-size:12px;color:#94a3b8;">Valid until ${d.expiresAt.toISOString().slice(0, 10)}</div>
      </li>`
    )
    .join("");

  const html = wrapEmailLayout(
    `Order Confirmed (${opts.orderNumber})`,
    `<p>Hi ${sanitizeHtmlInput(opts.customerName)},</p>
     <p>Thank you for your purchase! Payment of <strong>${sanitizeHtmlInput(opts.formattedTotal)}</strong> has been verified.</p>
     <p>Your personalized watermarked digital files are ready:</p>
     <ul style="list-style:none;padding:0;margin:16px 0;">${itemsList}</ul>
     <p><a href="${getSiteUrl()}/library" style="color:#60a5fa;">Open My Digital Library →</a></p>`
  );

  return sendTransactionalEmail({
    to: opts.to,
    subject: `Order Confirmed ${opts.orderNumber} — Your Digital Downloads`,
    templateName: "ORDER_CONFIRMATION",
    html,
    metadata: { orderNumber: opts.orderNumber },
  });
}

export async function sendGiftNotificationEmail(opts: {
  recipientEmail: string;
  recipientName: string;
  senderName: string;
  giftMessage: string;
  orderNumber: string;
  claimUrl: string;
  titles: string[];
}) {
  const html = wrapEmailLayout(
    `You Received a Digital Book Gift!`,
    `<p>Hi ${sanitizeHtmlInput(opts.recipientName || "Reader")},</p>
     <p><strong>${sanitizeHtmlInput(opts.senderName)}</strong> gifted you premium digital edition(s) from Yash Yaduvanshi:</p>
     <ul>${opts.titles.map((t) => `<li>${sanitizeHtmlInput(t)}</li>`).join("")}</ul>
     ${
       opts.giftMessage
         ? `<blockquote style="border-left:3px solid #7c3aed;padding-left:12px;color:#e2e8f0;margin:16px 0;">"${sanitizeHtmlInput(opts.giftMessage)}"</blockquote>`
         : ""
     }
     <p style="margin:24px 0;">
       <a href="${opts.claimUrl}" style="display:inline-block;padding:12px 24px;background:linear-gradient(90deg,#2563eb,#7c3aed);color:#fff;text-decoration:none;border-radius:10px;font-weight:600;">Claim & Download Your Gift</a>
     </p>`
  );

  return sendTransactionalEmail({
    to: opts.recipientEmail,
    subject: `${opts.senderName} sent you a digital book gift!`,
    templateName: "GIFT_NOTIFICATION",
    html,
    metadata: { orderNumber: opts.orderNumber },
  });
}

export async function sendNewsletterWelcomeEmail(to: string, unsubscribeToken: string) {
  const unsubUrl = `${getSiteUrl()}/api/newsletter/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}`;
  const html = wrapEmailLayout(
    "Welcome to Yash Yaduvanshi Insights",
    `<p>You are subscribed to new book releases, deep-dive study resources, and genuine seasonal offers.</p>
     <p><a href="${getSiteUrl()}/store" style="color:#60a5fa;">Explore the 3D Bookstore →</a></p>
     <p style="margin-top:24px;font-size:12px;color:#64748b;">Don't want updates? <a href="${unsubUrl}" style="color:#94a3b8;">Unsubscribe anytime</a>.</p>`
  );
  return sendTransactionalEmail({
    to,
    subject: "Welcome to Yash Yaduvanshi Digital Store",
    templateName: "NEWSLETTER_WELCOME",
    html,
  });
}

export async function sendRefundUpdateEmail(opts: {
  to: string;
  orderNumber: string;
  status: string;
  adminNote?: string;
}) {
  const html = wrapEmailLayout(
    `Refund Update — Order ${opts.orderNumber}`,
    `<p>Your refund request for order <strong>${sanitizeHtmlInput(opts.orderNumber)}</strong> has been updated to: <strong>${sanitizeHtmlInput(opts.status)}</strong>.</p>
     ${opts.adminNote ? `<p>Note from support: ${sanitizeHtmlInput(opts.adminNote)}</p>` : ""}`
  );
  return sendTransactionalEmail({
    to: opts.to,
    subject: `Refund Status Update (${opts.orderNumber})`,
    templateName: "REFUND_UPDATE",
    html,
  });
}
