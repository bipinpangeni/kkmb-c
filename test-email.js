import nodemailer from 'nodemailer';
import fs from 'fs';

const envExample = fs.readFileSync('.env.example', 'utf8');
const userMatch = envExample.match(/GMAIL_USER=(.+)/);
const passMatch = envExample.match(/GMAIL_APP_PASSWORD=(.+)/);

const user = userMatch ? userMatch[1].trim() : null;
let pass = passMatch ? passMatch[1].trim() : null;

if (!user || !pass) {
  console.log('No credentials found in .env.example');
  process.exit(1);
}

pass = pass.replace(/\s+/g, '');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: { user, pass }
});

console.log('Testing SMTP connection for:', user);

transporter.verify(function (error, success) {
  if (error) {
    console.error("SMTP VERIFICATION ERROR:", error.message);
  } else {
    console.log("SMTP login successful. Attempting to send a test email...");
    
    transporter.sendMail({
      from: user,
      to: user,
      subject: "Diagnostic Email - AetherStay",
      text: "If you receive this, the Nodemailer backend is completely functional!"
    }, (err, info) => {
      if (err) {
        console.error("SEND ERROR:", err.message);
      } else {
        console.log("TEST EMAIL SENT SUCCESSFULLY:", info.response);
      }
    });
  }
});
