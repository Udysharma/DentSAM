import nodemailer from 'nodemailer';
import OTPGenerator from 'otp-generator';
import { Resend } from 'resend';

const getGmailTransporter = () => {
    const user = process.env.EMAIL || process.env.SENDER_EMAIL;
    const rawPass = process.env.PASSWORD || '';
    const pass = rawPass.replace(/\s+/g, '');

    if (!user || !pass) {
        return null;
    }

    return nodemailer.createTransport({
        service: 'gmail',
        auth: {
            user,
            pass,
        },
    });
};

const getBrevoTransporter = () => {
    const host = process.env.BREVO_SMTP_HOST || 'smtp-relay.brevo.com';
    const port = Number(process.env.BREVO_SMTP_PORT || 587);
    const user = process.env.BREVO_SMTP_USER;
    const pass = process.env.BREVO_SMTP_KEY || process.env.PASSWORD;

    if (!user || !pass) {
        return null;
    }

    return nodemailer.createTransport({
        host,
        port,
        secure: false, // 587 uses STARTTLS
        auth: {
            user,
            pass,
        },
    });
};

export const sendOTPEmail = async (userEmail: string) => {
    const OTP = OTPGenerator.generate(6, { 
        upperCaseAlphabets: false, 
        specialChars: false,
        lowerCaseAlphabets: false
    });
    
    const OTPCreationTime = new Date();
    const senderEmail = process.env.SENDER_EMAIL || process.env.EMAIL || 'noreply@dentsam.com';

    const emailHtml = `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #0b0f19; margin: 0; padding: 0; color: #e2e8f0; }
            .wrapper { width: 100%; padding: 40px 20px; box-sizing: border-box; background-color: #0b0f19; text-align: center; }
            .card { max-width: 600px; margin: 0 auto; text-align: center; }
            .title { font-size: 28px; font-weight: 700; color: #ffffff; margin-bottom: 12px; }
            .subtitle { font-size: 15px; color: #94a3b8; margin-bottom: 30px; }
            .otp-table { margin: 0 auto; border-spacing: 10px; }
            .digit { width: 48px; height: 56px; line-height: 56px; font-size: 28px; font-weight: 700; color: #a78bfa; background-color: #111827; border: 2px solid #6d28d9; border-radius: 10px; text-align: center; }
            .footer { font-size: 13px; color: #64748b; margin-top: 30px; }
        </style>
    </head>
    <body>
        <div class="wrapper">
            <div class="card">
                <h1 class="title">DentSAM Verification Code</h1>
                <p class="subtitle">Enter the 6-digit code below to complete your request.</p>
                <table class="otp-table">
                    <tr>
                        <td class="digit">${OTP[0]}</td>
                        <td class="digit">${OTP[1]}</td>
                        <td class="digit">${OTP[2]}</td>
                        <td class="digit">${OTP[3]}</td>
                        <td class="digit">${OTP[4]}</td>
                        <td class="digit">${OTP[5]}</td>
                    </tr>
                </table>
                <p style="font-size: 14px; color: #cbd5e1; margin-top: 20px;">This code expires in <strong>5 minutes</strong>.</p>
                <div class="footer">&copy; 2026 DentSAM Diagnostics. All rights reserved.</div>
            </div>
        </div>
    </body>
    </html>
    `;

    // 1. Try Gmail SMTP first
    try {
        const gmailTransporter = getGmailTransporter();
        if (gmailTransporter) {
            const info = await gmailTransporter.sendMail({
                from: `"DentSAM Diagnostics" <${senderEmail}>`,
                to: userEmail,
                subject: 'Your DentSAM Verification OTP Code',
                html: emailHtml,
            });
            console.log(`✅ OTP email delivered via Gmail SMTP to ${userEmail} (ID: ${info.messageId})`);
            return { otp: OTP, otpCreationTime: OTPCreationTime };
        }
    } catch (gmailErr: any) {
        console.warn('⚠️ Gmail SMTP failed, attempting Resend API fallback:', gmailErr?.message || gmailErr);
    }

    // 2. Fallback to Resend API
    const resendApiKey = process.env.RESEND_API_KEY;
    if (resendApiKey) {
        try {
            const resend = new Resend(resendApiKey);
            const resendSender = process.env.RESEND_SENDER || 'onboarding@resend.dev';
            const { data, error } = await resend.emails.send({
                from: `DentSAM Diagnostics <${resendSender}>`,
                to: [userEmail],
                subject: 'Your DentSAM Verification OTP Code',
                html: emailHtml,
            });

            if (error) {
                console.warn('⚠️ Resend API returned error, trying Brevo fallback:', error.message);
            } else {
                console.log(`✅ OTP email delivered via Resend API to ${userEmail} (ID: ${data?.id})`);
                return { otp: OTP, otpCreationTime: OTPCreationTime };
            }
        } catch (resendErr: any) {
            console.warn('⚠️ Resend API exception:', resendErr?.message || resendErr);
        }
    }

    // 3. Fallback to Brevo SMTP
    try {
        const brevoTransporter = getBrevoTransporter();
        if (brevoTransporter) {
            const info = await brevoTransporter.sendMail({
                from: `"DentSAM Diagnostics" <${senderEmail}>`,
                to: userEmail,
                subject: 'Verify your new DentSAM account',
                html: emailHtml,
            });
            console.log(`✅ OTP email delivered via Brevo SMTP to ${userEmail} (ID: ${info.messageId})`);
            return { otp: OTP, otpCreationTime: OTPCreationTime };
        }
    } catch (error: any) {
        console.error('❌ All email delivery methods failed:', error?.message || error);
    }

    console.log(`🔑 [OTP CODE FOR VERIFICATION] Generated OTP for ${userEmail}: >>> ${OTP} <<<`);
    return { otp: OTP, otpCreationTime: OTPCreationTime };
};