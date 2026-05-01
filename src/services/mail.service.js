import nodemailer from 'nodemailer';
import { config } from '../config/index.js';

let transporter;

const getTransporter = () => {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.port === 465,
      auth: {
        user: config.smtp.user,
        pass: config.smtp.pass
      }
    });
  }
  return transporter;
};

export const sendVerificationEmail = async (to, code) => {
  if (!config.smtp.host) {
    console.log(`[MAIL] Verification code for ${to}: ${code}`);
    return;
  }

  const mailOptions = {
    from: config.smtp.from,
    to,
    subject: 'BildyApp - Código de verificación',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Bienvenido a BildyApp</h2>
        <p>Tu código de verificación es:</p>
        <div style="background: #f4f4f4; padding: 20px; text-align: center; font-size: 32px; font-weight: bold; letter-spacing: 5px; margin: 20px 0;">
          ${code}
        </div>
        <p>Este código expirará en 15 minutos.</p>
        <p>Si no has solicitado este código, ignora este email.</p>
      </div>
    `
  };

  try {
    await getTransporter().sendMail(mailOptions);
  } catch (err) {
    console.error('[MAIL] Error sending email:', err.message);
  }
};
