const nodemailer = require('nodemailer');

module.exports = async (req, res) => {
    // CORS headers
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }

    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const { toEmail, otp, emailHtml } = req.body || {};

    if (!toEmail || !otp) {
        return res.status(400).json({ error: 'Missing required fields' });
    }

    const senderEmail = process.env.SENDER_EMAIL || process.env.EMAIL;
    const emailPassword = process.env.PASSWORD || process.env.EMAIL_PASSWORD;

    const transporter = nodemailer.createTransport({
        host: 'smtp.gmail.com',
        port: 465,
        secure: true,
        auth: {
            user: senderEmail,
            pass: emailPassword ? emailPassword.replace(/\s+/g, '') : '',
        },
        connectionTimeout: 8000,
        socketTimeout: 8000,
    });

    try {
        const info = await transporter.sendMail({
            from: `"DentSAM Diagnostics" <${senderEmail}>`,
            to: toEmail,
            subject: `${otp} is your DentSAM Verification Passcode`,
            html: emailHtml,
        });
        console.log(`✅ [Vercel Relay] OTP email delivered to ${toEmail} (ID: ${info.messageId})`);
        return res.status(200).json({ success: true, messageId: info.messageId });
    } catch (err) {
        console.error('❌ [Vercel Relay Error]:', err.message);
        return res.status(500).json({ error: err.message });
    }
};
