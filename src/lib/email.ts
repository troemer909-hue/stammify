import { Resend } from "resend";
import nodemailer from "nodemailer";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

export async function sendEmail(message: { to: string; subject: string; text: string; html: string }) {
  const from = process.env.EMAIL_FROM ?? "Stammify <noreply@stammify.app>";
  if (resend) {
    const result = await resend.emails.send({ ...message, from });
    if (result.error) throw new Error(result.error.message);
    return;
  }
  if (!process.env.EMAIL_SERVER) throw new Error("Set RESEND_API_KEY or EMAIL_SERVER to enable email delivery.");
  const transporter = nodemailer.createTransport(process.env.EMAIL_SERVER);
  await transporter.sendMail({ ...message, from });
}
