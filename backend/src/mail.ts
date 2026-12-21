import { Logger } from '@nestjs/common';
import { networkInterfaces } from 'node:os';
import nodemailer from 'nodemailer';

const log = new Logger('Mail');

// Gmail over SMTP with an app password (free, ~500 mails/day).
// Without SMTP_USER/SMTP_PASS (local dev) mails are printed to the console.
const transport =
  process.env.SMTP_USER && process.env.SMTP_PASS
    ? nodemailer.createTransport({
        service: 'gmail',
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      })
    : null;

export type Mail = {
  to: string;
  subject: string;
  text: string;
  headers?: Record<string, string>;
};

export async function sendMail(mail: Mail): Promise<void> {
  if (!transport) {
    log.log(`\nTo: ${mail.to}\nSubject: ${mail.subject}\n\n${mail.text}\n`);
    return;
  }
  await transport.sendMail({
    from: process.env.MAIL_FROM ?? process.env.SMTP_USER,
    ...mail,
  });
}

// In dev without APP_URL, use the laptop's Wi-Fi address so links and QR codes
// also work on a phone on the same network.
const lanIp = Object.values(networkInterfaces())
  .flat()
  .find((a) => a?.family === 'IPv4' && !a.internal)?.address;
const baseUrl = process.env.APP_URL || `http://${lanIp ?? 'localhost'}:3003`;

export const appUrl = (path: string) => `${baseUrl}${path}`;
