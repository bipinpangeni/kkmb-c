import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware
  app.use(cors());
  app.use(express.json());

  // Email Transport Setup (Lazy)
  let transporter: nodemailer.Transporter | null = null;

  const getTransporter = () => {
    if (!transporter) {
      const user = process.env.GMAIL_USER;
      let pass = process.env.GMAIL_APP_PASSWORD;

      if (!user || !pass) {
        console.warn('Gmail credentials not found in environment. Email system disabled.');
        return null;
      }

      // Strip spaces from app password if present
      pass = pass.replace(/\s+/g, '');

      console.log(`Initializing Gmail transporter for: ${user}`);
      
      transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: user,
          pass: pass,
        },
      });
    }
    return transporter;
  };

  // API Routes
  app.post('/api/send-confirmation', async (req, res) => {
    const { to, hostEmail, propertyName, checkIn, checkOut, guestName } = req.body;

    const emailTransporter = getTransporter();
    if (!emailTransporter) {
      return res.status(503).json({ error: 'Email service is not configured.' });
    }

    const mailOptionsGuest = {
      from: `"AetherStay" <${process.env.GMAIL_USER}>`,
      to,
      subject: `Booking Confirmed: ${propertyName}`,
      html: `
        <div style="font-family: sans-serif; color: #333; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
          <h2 style="color: #6366f1;">Booking Confirmed!</h2>
          <p>Hi <strong>${guestName}</strong>,</p>
          <p>Your stay at <strong>${propertyName}</strong> has been successfully booked.</p>
          <div style="background: #f9f9f9; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 5px 0;"><strong>Check-in:</strong> ${checkIn}</p>
            <p style="margin: 5px 0;"><strong>Check-out:</strong> ${checkOut}</p>
          </div>
          <p>We're excited to host you! If you have any questions, feel free to contact us through the app.</p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
          <p style="font-size: 12px; color: #999;">AetherStay - Modern Property Management</p>
        </div>
      `,
    };

    const mailOptionsHost = hostEmail ? {
      from: `"AetherStay" <${process.env.GMAIL_USER}>`,
      to: hostEmail,
      subject: `New Booking: ${propertyName}`,
      html: `
        <div style="font-family: sans-serif; color: #333; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
          <h2 style="color: #10b981;">New Booking Received!</h2>
          <p>You have a new booking for <strong>${propertyName}</strong>.</p>
          <div style="background: #f9f9f9; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 5px 0;"><strong>Guest:</strong> ${guestName} (${to})</p>
            <p style="margin: 5px 0;"><strong>Check-in:</strong> ${checkIn}</p>
            <p style="margin: 5px 0;"><strong>Check-out:</strong> ${checkOut}</p>
          </div>
          <p>Please prepare the property for your upcoming guest.</p>
        </div>
      `,
    } : null;

    try {
      await emailTransporter.sendMail(mailOptionsGuest);
      if (mailOptionsHost) {
        await emailTransporter.sendMail(mailOptionsHost);
      }
      res.json({ success: true, message: 'Confirmation emails sent.' });
    } catch (error) {
      console.error('Error sending email:', error);
      res.status(500).json({ error: 'Failed to send email.' });
    }
  });

  app.post('/api/send-reset-code', async (req, res) => {
    const { email, code } = req.body;

    const emailTransporter = getTransporter();
    if (!emailTransporter) {
      return res.status(503).json({ error: 'Email service is not configured.' });
    }

    const mailOptions = {
      from: `"AetherStay" <${process.env.GMAIL_USER}>`,
      to: email,
      subject: `Your Password Reset Code`,
      html: `
        <div style="font-family: sans-serif; color: #fff; background-color: #0A0F1C; max-width: 600px; margin: auto; padding: 40px; border-radius: 16px; border: 1px solid #1a1a2e; text-align: center;">
          <h2 style="color: #a855f7; font-size: 24px; margin-top: 0;">Password Reset Request</h2>
          <p style="color: #94a3b8; font-size: 16px; margin-bottom: 30px;">We received a request to reset your password. Here is your 6-digit confirmation code:</p>
          
          <div style="background: rgba(168, 85, 247, 0.1); border: 1px solid rgba(168, 85, 247, 0.2); padding: 20px; border-radius: 12px; display: inline-block; margin-bottom: 30px;">
            <span style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #fff;">${code}</span>
          </div>
          
          <p style="color: #94a3b8; font-size: 14px; margin-bottom: 40px;">If you didn't request this, you can safely ignore this email.</p>
          <hr style="border: none; border-top: 1px solid #1a1a2e; margin: 20px 0;" />
          <p style="font-size: 12px; color: #475569;">AetherStay - Premium Property Rentals</p>
        </div>
      `,
    };

    try {
      await emailTransporter.sendMail(mailOptions);
      res.json({ success: true, message: 'Reset code sent.' });
    } catch (error) {
      console.error('Error sending reset email:', error);
      res.status(500).json({ error: 'Failed to send reset email.' });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  });
}

startServer();
