// config/mailer.js - sending emails
// Two ways:
// 1. BREVO_API_KEY is set (the live site on Render) -> Brevo sends a real email.
//    Render's free plan blocks the SMTP ports (25, 465, 587), and Brevo's API works over https.
// 2. no Brevo key (my computer) -> Nodemailer with an Ethereal test inbox.
//    Ethereal is a fake SMTP server: nothing is really delivered, but every email gets a link to see it.
const nodemailer = require("nodemailer");

let transporter = null;

// make the Nodemailer transporter only once (on the first email) with a new Ethereal account
const getTransporter = async () => {
  if (!transporter) {
    const testAccount = await nodemailer.createTestAccount();
    transporter = nodemailer.createTransport({
      host: testAccount.smtp.host,
      port: testAccount.smtp.port,
      secure: testAccount.smtp.secure,
      auth: { user: testAccount.user, pass: testAccount.pass },
    });
    console.log("Ethereal test inbox ready:", testAccount.user);
  }
  return transporter;
};

// send one email.
// returns the Ethereal link to see it, or null when Brevo sent it to a real inbox
const sendMail = async (to, subject, html) => {
  if (process.env.BREVO_API_KEY) {
    // Brevo's "send email" API, called with fetch (no extra library)
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": process.env.BREVO_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({
        sender: { name: "Book My Show", email: process.env.BREVO_FROM },
        to: [{ email: to }],
        subject: subject,
        htmlContent: html,
      }),
    });
    if (!res.ok) {
      throw new Error("Brevo error " + res.status + ": " + (await res.text()));
    }
    return null;
  }

  const mailer = await getTransporter();
  const info = await mailer.sendMail({
    from: '"Book My Show" <tickets@bookmyshow.test>',
    to: to,
    subject: subject,
    html: html,
  });
  return nodemailer.getTestMessageUrl(info);
};

module.exports = { sendMail };
