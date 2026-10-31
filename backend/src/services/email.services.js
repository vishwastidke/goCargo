import Mailgen from 'mailgen';
import nodemailer from 'nodemailer';
import { getTransporter } from '../utils/mail.js';

const sendEmail = async (options) => {
  const mailGenerator = new Mailgen({
    theme: 'default',
    product: {
      // Appears in header & footer of e-mails
      name: 'Mailgen',
      link: 'https://mailgen.js/',
      // Optional product logo
      // logo: 'https://mailgen.js/img/logo.png'
    },
  });

  const emailtextual = mailGenerator.generatePlaintext(options.mailgenContent);

  const emailHtml = mailGenerator.generate(options.mailgenContent);

  const transport = await getTransporter();

  const mail = {
    from: 'gocargo@mail.com',
    to: options.email,
    subject: options.subject,
    text: emailtextual,
    html: emailHtml,
  };

  try {
    const info = await transport.sendMail(mail);
    if (!process.env.SMTP_HOST) {
      console.log('Preview email:', nodemailer.getTestMessageUrl(info));
    }
  } catch (error) {
    console.error('Email service failed , maybe wrong credentials in.env file');
    console.error('Error:', error);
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
          color: '#22BC66', // Optional action button color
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
