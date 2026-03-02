import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import logger from './logger.util';

let transporter: Transporter | null = null;

function getTransporter(): Transporter {
  if (transporter) return transporter;

  const host = process.env.SMTP_HOST;
  if (!host) {
    throw new Error('SMTP_HOST is not configured. Email sending is unavailable.');
  }

  transporter = nodemailer.createTransport({
    host,
    port: parseInt(process.env.SMTP_PORT ?? '587', 10),
    secure: parseInt(process.env.SMTP_PORT ?? '587', 10) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASSWORD,
    },
  });

  return transporter;
}

export async function sendMail(to: string, subject: string, html: string): Promise<void> {
  const mailer = getTransporter();
  const from = process.env.SMTP_FROM_EMAIL ?? 'no-reply@localhost';

  await mailer.sendMail({ from, to, subject, html });
  logger.info({ to, subject }, 'Email sent');
}
