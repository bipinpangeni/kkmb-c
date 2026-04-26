import nodemailer from 'nodemailer';

interface Env {
  GMAIL_USER: string;
  GMAIL_APP_PASSWORD: string;
}

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const { request, env } = context;
  
  try {
    const body: any = await request.json();
    const { email, code } = body;

    const user = env.GMAIL_USER;
    let pass = env.GMAIL_APP_PASSWORD;

    if (!user || !pass) {
      return new Response(JSON.stringify({ error: 'Email service is not configured.' }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    pass = pass.replace(/\s+/g, '');

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: user,
        pass: pass,
      },
    });

    const mailOptions = {
      from: `"AetherStay" <${user}>`,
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

    await transporter.sendMail(mailOptions);

    return new Response(JSON.stringify({ success: true, message: 'Reset code sent.' }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error: any) {
    console.error('Error sending email:', error);
    return new Response(JSON.stringify({ error: 'Failed to send reset email.', details: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
