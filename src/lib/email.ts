import "server-only";

export type EmailMessage = { to: string; subject: string; text: string; html: string };

/** True when automatic email sending is configured (Resend). */
export function emailEnabled(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

/**
 * Sends an email through Resend (https://resend.com) when RESEND_API_KEY and
 * EMAIL_FROM are set. Returns false when sending is not configured or fails,
 * so callers can fall back to letting the admin share the message themselves.
 */
export async function sendEmail(message: EmailMessage): Promise<boolean> {
  if (!emailEnabled()) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [message.to], subject: message.subject, text: message.text, html: message.html }),
      cache: "no-store",
    });
    if (!res.ok) console.error("sendEmail failed", res.status, await res.text());
    return res.ok;
  } catch (error) {
    console.error("sendEmail failed", error);
    return false;
  }
}
