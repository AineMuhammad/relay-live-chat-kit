import { Resend } from "resend";
import { serverEnv } from "./env";

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export type SendEmail = (message: EmailMessage) => Promise<void>;

/** Sends through Resend when RESEND_API_KEY is set, otherwise prints to the server log. */
export const sendEmail: SendEmail = async (message) => {
  const env = serverEnv();
  if (!env.RESEND_API_KEY) {
    console.info(`[email] (RESEND_API_KEY not set) to=${message.to} subject="${message.subject}"\n${message.text}`);
    return;
  }
  const { error } = await new Resend(env.RESEND_API_KEY).emails.send({ from: env.EMAIL_FROM, ...message });
  if (error) throw new Error(`Resend error: ${error.message}`);
};

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function newMessageEmail(input: {
  agentName: string;
  visitorName: string;
  siteName: string;
  preview: string;
  url: string;
}): Omit<EmailMessage, "to"> {
  const subject = `New message from ${input.visitorName} on ${input.siteName}`;
  const text = `Hi ${input.agentName},\n\n${input.visitorName} wrote on ${input.siteName}:\n\n"${input.preview}"\n\nReply: ${input.url}\n`;
  const html = `<!doctype html><html><body style="margin:0;background:#F6F4EE;font-family:-apple-system,Segoe UI,Roboto,sans-serif;color:#14201B">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" style="max-width:520px;background:#FFFFFF;border-radius:14px;border:1px solid #E2DDD1">
<tr><td style="padding:28px 28px 8px;font-size:14px;color:#5B6660">Hi ${escapeHtml(input.agentName)},</td></tr>
<tr><td style="padding:0 28px;font-size:18px;font-weight:600">${escapeHtml(input.visitorName)} is waiting on ${escapeHtml(input.siteName)}</td></tr>
<tr><td style="padding:16px 28px"><div style="background:#F6F4EE;border-left:3px solid #1F5E4B;border-radius:8px;padding:14px 16px;font-size:15px;line-height:1.5">${escapeHtml(input.preview)}</div></td></tr>
<tr><td style="padding:8px 28px 28px"><a href="${escapeHtml(input.url)}" style="display:inline-block;background:#1F5E4B;color:#FFFFFF;text-decoration:none;font-weight:600;padding:11px 18px;border-radius:10px">Open conversation</a></td></tr>
</table></td></tr></table></body></html>`;
  return { subject, text, html };
}
