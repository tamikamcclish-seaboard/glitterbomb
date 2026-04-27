/**
 * @module email
 * Nodemailer transport configured for the SMTP relay via Hybrid Connection.
 */
import nodemailer from 'nodemailer';
import { config } from './config.js';
import { logger } from './logger.js';

const transporter = nodemailer.createTransport({
  host: config.smtpHost,
  port: config.smtpPort,
  secure: false,
  tls: { rejectUnauthorized: false },
});

export interface SendEmailOptions {
  to: string;
  cc?: string[];
  subject: string;
  html: string;
}

/**
 * Sends an email via the SMTP relay.
 * @param options - Email options (to, cc, subject, html body)
 */
export async function sendEmail(options: SendEmailOptions): Promise<void> {
  const mailOptions = {
    from: config.emailFrom,
    to: options.to,
    cc: options.cc?.join(', '),
    subject: options.subject,
    html: options.html,
  };

  logger.info('Sending email', {
    module: 'email',
    to: mailOptions.to,
    cc: mailOptions.cc,
    subject: mailOptions.subject,
  });

  await transporter.sendMail(mailOptions);

  logger.info('Email sent successfully', {
    module: 'email',
    to: mailOptions.to,
  });
}
