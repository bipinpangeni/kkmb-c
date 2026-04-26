import nodemailer from 'nodemailer';

interface Env {
  GMAIL_USER: string;
  GMAIL_APP_PASSWORD: string;
}

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const { request, env } = context;
  
  try {
    const body: any = await request.json();
    const { to, hostEmail, propertyName, checkIn, checkOut, guestName } = body;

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

    const mailOptionsGuest = {
      from: `"AetherStay" <${user}>`,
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
      from: `"AetherStay" <${user}>`,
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

    await transporter.sendMail(mailOptionsGuest);
    if (mailOptionsHost) {
      await transporter.sendMail(mailOptionsHost);
    }

    return new Response(JSON.stringify({ success: true, message: 'Confirmation emails sent.' }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error: any) {
    console.error('Error sending email:', error);
    return new Response(JSON.stringify({ error: 'Failed to send email.', details: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
