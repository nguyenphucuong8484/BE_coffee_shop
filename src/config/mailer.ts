import nodemailer from 'nodemailer';
import { Resend } from 'resend';
import { env } from './env';

interface SendMailParams {
  to: string;
  subject: string;
  html: string;
}

export async function sendEmail({ to, subject, html }: SendMailParams): Promise<void> {
  const provider = (process.env.MAIL_PROVIDER || 'nodemailer').toLowerCase();
  const mailFrom = process.env.MAIL_FROM || 'Coffee Shop <no-reply@example.com>';

  if (provider === 'resend') {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey || apiKey === 're_your_resend_api_key') {
      if (env.nodeEnv === 'development') {
        console.log(`[DEV MAIL - RESEND MOCK] To: ${to} | Subject: ${subject}\n${html}`);
        return;
      }
      throw new Error('Thiếu RESEND_API_KEY hợp lệ');
    }
    const resend = new Resend(apiKey);
    await resend.emails.send({ from: mailFrom, to, subject, html });
    return;
  }

  const smtpHost = process.env.SMTP_HOST;
  if (!smtpHost || smtpHost === 'smtp.example.com') {
    if (env.nodeEnv === 'development') {
      console.log(`[DEV MAIL - SMTP MOCK] To: ${to} | Subject: ${subject}\n${html}`);
      return;
    }
    throw new Error('Thiếu cấu hình SMTP_HOST hợp lệ');
  }

  const transporter = nodemailer.createTransport({
    host: smtpHost,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  await transporter.sendMail({
    from: mailFrom,
    to,
    subject,
    html,
  });
}