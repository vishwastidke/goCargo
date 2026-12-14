import Mailgen from 'mailgen';
import nodemailer from 'nodemailer';
import { getTransporter } from '../utils/mail.js';

const sendViaBrevo = async ({ to, subject, html, text }) => {
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'api-key': process.env.BREVO_API_KEY,
      'content-type': 'application/json',
      accept: 'application/json',
    },
    body: JSON.stringify({
      sender: { name: 'GoCargo', email: process.env.MAIL_FROM_EMAIL },
      to: [{ email: to }],
      subject,
      htmlContent: html,
      textContent: text,
    }),
    signal: AbortSignal.timeout(20000), 
  });

  if (!res.ok) {
    throw new Error(`Brevo error ${res.status}: ${await res.text()}`);
  }
};

const sendEmail = async (options) => {
  const mailGenerator = new Mailgen({
    theme: 'default',
    product: {
      name: 'GoCargo',
      link: process.env.APP_URL || 'http://localhost:8000',
    },
  });

  const mail = {
    to: options.email,
    subject: options.subject,
    text: mailGenerator.generatePlaintext(options.mailgenContent),
    html: mailGenerator.generate(options.mailgenContent),
  };

  try {
    if (process.env.BREVO_API_KEY) {
      await sendViaBrevo(mail);
      return;
    }

    // Local testing only
    const transport = await getTransporter();
    const info = await transport.sendMail({ from: 'gocargo@mail.com', ...mail });
    console.log('Preview email:', nodemailer.getTestMessageUrl(info));
  } catch (error) {
    console.error('Email service failed:', error.message);
  }
};

const emailVerficationMailGen = (username, verificationUrl) => {
  return {
    body: {
      name: username,
      intro: "Welcome to GoCargo We're very excited to have you on board.",
      action: {
        instructions: 'To verify email, please click here:',
        button: {
          color: '#22BC66', 
          text: 'Verify Email',
          link: verificationUrl,
        },
      },
      outro: "Need help, or have questions? Just reply to this email, we'd love to help.",
    },
  };
};

const forgotPasswordMailGen = (username, verificationUrl) => {
  return {
    body: {
      name: username,
      intro: 'We got request to reset your account password',
      action: {
        instructions: 'To reset password, please click here:',
        button: {
          color: '#4d6eff',
          text: 'Reset password',
          link: verificationUrl,
        },
      },
      outro: "Need help, or have questions? Just reply to this email, we'd love to help.",
    },
  };
};

export { emailVerficationMailGen, forgotPasswordMailGen, sendEmail };
