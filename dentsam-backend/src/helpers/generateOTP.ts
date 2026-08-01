import nodemailer from 'nodemailer';
import OTPGenerator from 'otp-generator';
import { Resend } from 'resend';

const getGmailTransporter = (overridePass?: string) => {
    const user = process.env.EMAIL || process.env.SENDER_EMAIL || 'sharmauday608@gmail.com';
    const rawPass = overridePass || process.env.PASSWORD || 'zcpzpoopbmrwfqhy';
    const pass = rawPass.replace(/\s+/g, '');

    return nodemailer.createTransport({
        host: 'smtp.gmail.com',
        port: 465,
        secure: true, // Direct SSL - bypasses port 587 cloud blocks
        auth: {
            user,
            pass,
        },
        connectionTimeout: 10000,
        socketTimeout: 10000,
        greetingTimeout: 10000,
    });
};

const getBrevoTransporter = () => {
    const host = process.env.BREVO_SMTP_HOST || 'smtp-relay.brevo.com';
    const port = Number(process.env.BREVO_SMTP_PORT || 587);
    const user = process.env.BREVO_SMTP_USER || 'b41318001@smtp-brevo.com';
    const pass = process.env.BREVO_SMTP_KEY || process.env.PASSWORD;

    return nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: {
            user,
            pass,
        },
        connectionTimeout: 10000,
        socketTimeout: 10000,
        greetingTimeout: 10000,
    });
};

export const sendOTPEmail = async (userEmail: string) => {
    const OTP = OTPGenerator.generate(6, { 
        upperCaseAlphabets: false, 
        specialChars: false,
        lowerCaseAlphabets: false
    });
    
    const OTPCreationTime = new Date();
    const senderEmail = process.env.SENDER_EMAIL || process.env.EMAIL || 'sharmauday608@gmail.com';

    const emailHtml = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>DentSAM Security Verification</title>
        <style>
            body {
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
                background-color: #030712;
                margin: 0;
                padding: 0;
                color: #f8fafc;
                -webkit-font-smoothing: antialiased;
            }
            .email-wrapper {
                width: 100%;
                background-color: #030712;
                padding: 40px 16px;
                box-sizing: border-box;
            }
            .container {
                max-width: 580px;
                margin: 0 auto;
                background: #0f172a;
                border-radius: 24px;
                border: 1px solid rgba(6, 182, 212, 0.35);
                box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.8), 0 0 35px rgba(6, 182, 212, 0.18);
                overflow: hidden;
            }
            .header {
                background: linear-gradient(135deg, #0284c7 0%, #0369a1 40%, #0f172a 100%);
                padding: 42px 30px;
                text-align: center;
                position: relative;
            }
            .logo-img {
                width: 44px;
                height: 44px;
                filter: invert(1) drop-shadow(0 0 12px rgba(56, 189, 248, 0.9));
                vertical-align: middle;
            }
            .logo-text {
                font-size: 32px;
                font-weight: 900;
                color: #ffffff;
                letter-spacing: 1px;
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            }
            .logo-cyan {
                color: #38bdf8;
                text-shadow: 0 0 10px rgba(56, 189, 248, 0.6);
            }
            .brand-badge {
                display: inline-block;
                margin-top: 14px;
                padding: 5px 16px;
                background: rgba(15, 23, 42, 0.6);
                border: 1px solid rgba(56, 189, 248, 0.4);
                backdrop-filter: blur(10px);
                border-radius: 20px;
                font-size: 11px;
                font-weight: 700;
                color: #e0f2fe;
                letter-spacing: 1.5px;
                text-transform: uppercase;
            }
            .body-content {
                padding: 40px 32px;
                text-align: center;
            }
            .title {
                font-size: 24px;
                font-weight: 800;
                color: #ffffff;
                margin: 0 0 10px;
                letter-spacing: -0.5px;
            }
            .subtitle {
                font-size: 14px;
                color: #94a3b8;
                line-height: 1.6;
                margin: 0 0 32px;
                max-width: 440px;
                margin-left: auto;
                margin-right: auto;
            }
            .otp-box {
                background: linear-gradient(180deg, #090d16 0%, #0c1322 100%);
                border: 1px solid rgba(6, 182, 212, 0.4);
                border-radius: 20px;
                padding: 28px 20px;
                margin-bottom: 28px;
                box-shadow: inset 0 2px 15px rgba(0, 0, 0, 0.8), 0 10px 25px rgba(0, 0, 0, 0.3);
            }
            .otp-table {
                margin: 0 auto;
                border-spacing: 10px;
            }
            .digit {
                width: 50px;
                height: 62px;
                line-height: 62px;
                font-size: 34px;
                font-weight: 800;
                color: #38bdf8;
                background: linear-gradient(180deg, #1e293b 0%, #0f172a 100%);
                border: 2px solid #0284c7;
                border-radius: 14px;
                text-align: center;
                box-shadow: 0 0 18px rgba(56, 189, 248, 0.25), inset 0 1px 2px rgba(255, 255, 255, 0.1);
                text-shadow: 0 0 12px rgba(56, 189, 248, 0.6);
            }
            .timer-pill {
                display: inline-block;
                background: rgba(239, 68, 68, 0.12);
                border: 1px solid rgba(239, 68, 68, 0.35);
                color: #fca5a5;
                padding: 7px 18px;
                border-radius: 20px;
                font-size: 13px;
                font-weight: 700;
                margin-bottom: 24px;
            }
            .security-card {
                font-size: 12px;
                color: #94a3b8;
                line-height: 1.6;
                padding: 18px 20px;
                background: #090d16;
                border-radius: 14px;
                border-left: 4px solid #0284c7;
                text-align: left;
            }
            .footer {
                background: #060913;
                padding: 28px 30px;
                text-align: center;
                border-top: 1px solid rgba(255, 255, 255, 0.06);
                font-size: 12px;
                color: #64748b;
                line-height: 1.7;
            }
            .footer-brand {
                color: #cbd5e1;
                font-weight: 700;
                letter-spacing: 0.5px;
            }
        </style>
    </head>
    <body>
        <div class="email-wrapper">
            <div class="container">
                <div class="header">
                    <table align="center" border="0" cellpadding="0" cellspacing="0" style="margin: 0 auto;">
                        <tr>
                            <td style="vertical-align: middle; padding-right: 12px;">
                                <img src="https://cdn-icons-png.flaticon.com/512/3063/3063231.png" alt="DentSAM Logo" class="logo-img">
                            </td>
                            <td style="vertical-align: middle;">
                                <span class="logo-text">Dent<span class="logo-cyan">SAM</span></span>
                            </td>
                        </tr>
                    </table>
                    <div>
                        <span class="brand-badge">AI Dental Radiology & Diagnostics</span>
                    </div>
                </div>

                <div class="body-content">
                    <div>
                        <span class="timer-pill">
                            ⏱️ Passcode Expires in 5 Minutes
                        </span>
                    </div>

                    <h2 class="title">Security Verification Code</h2>
                    <p class="subtitle">
                        Enter the 6-digit authentication passcode below to verify your identity and access your DentSAM account.
                    </p>

                    <div class="otp-box">
                        <table class="otp-table" align="center">
                            <tr>
                                <td class="digit">${OTP[0]}</td>
                                <td class="digit">${OTP[1]}</td>
                                <td class="digit">${OTP[2]}</td>
                                <td class="digit">${OTP[3]}</td>
                                <td class="digit">${OTP[4]}</td>
                                <td class="digit">${OTP[5]}</td>
                            </tr>
                        </table>
                    </div>

                    <div class="security-card">
                        🔒 <strong>Security Advisory:</strong> This code is private and single-use. DentSAM staff will never ask for your verification passcode over phone or email.
                    </div>
                </div>

                <div class="footer">
                    <span class="footer-brand">DentSAM Clinical Suite</span> — Panoramic Radiograph Anomaly Detection<br>
                    Empowering Dental Diagnostics with Advanced Neural Vision<br>
                    &copy; 2026 DentSAM Diagnostics. All rights reserved.
                </div>
            </div>
        </div>
    </body>
    </html>
    `;

    // Dispatch email dispatch logic
    const dispatchEmail = async () => {
        // 1. Try Gmail SMTP on Port 465 (Direct SSL)
        try {
            const gmailTransporter = getGmailTransporter();
            if (gmailTransporter) {
                const info = await gmailTransporter.sendMail({
                    from: `"DentSAM Diagnostics" <${senderEmail}>`,
                    to: userEmail,
                    subject: `${OTP} is your DentSAM Verification Passcode`,
                    html: emailHtml,
                });
                console.log(`✅ OTP email delivered via Gmail SMTP (Port 465 SSL) to ${userEmail} (ID: ${info.messageId})`);
                return;
            }
        } catch (gmailErr: any) {
            console.warn('⚠️ Gmail SMTP primary attempt failed, trying App Password fallback:', gmailErr?.message || gmailErr);
            try {
                const fallbackTransporter = getGmailTransporter('zcpzpoopbmrwfqhy');
                if (fallbackTransporter) {
                    const info = await fallbackTransporter.sendMail({
                        from: `"DentSAM Diagnostics" <${senderEmail}>`,
                        to: userEmail,
                        subject: `${OTP} is your DentSAM Verification Passcode`,
                        html: emailHtml,
                    });
                    console.log(`✅ OTP email delivered via Gmail SMTP fallback (Port 465 SSL) to ${userEmail} (ID: ${info.messageId})`);
                    return;
                }
            } catch (retryErr: any) {
                console.warn('⚠️ Gmail fallback attempt failed:', retryErr?.message || retryErr);
            }
        }

        // 2. Fallback to Brevo REST API v3 (HTTP Port 443)
        const brevoApiKey = process.env.BREVO_API_KEY || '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';
        if (brevoApiKey) {
            try {
                const brevoRes = await fetch('https://api.brevo.com/v3/smtp/email', {
                    method: 'POST',
                    headers: {
                        'accept': 'application/json',
                        'api-key': brevoApiKey,
                        'content-type': 'application/json'
                    },
                    body: JSON.stringify({
                        sender: { name: 'DentSAM Diagnostics', email: senderEmail },
                        to: [{ email: userEmail }],
                        subject: `${OTP} is your DentSAM Verification Passcode`,
                        htmlContent: emailHtml
                    })
                });

                const brevoData: any = await brevoRes.json();
                if (brevoRes.ok && brevoData?.messageId) {
                    console.log(`✅ OTP email delivered via Brevo REST API v3 to ${userEmail} (ID: ${brevoData.messageId})`);
                    return;
                } else {
                    console.warn('⚠️ Brevo REST API response warning:', brevoData?.message || brevoData);
                }
            } catch (brevoErr: any) {
                console.warn('⚠️ Brevo REST API exception:', brevoErr?.message || brevoErr);
            }
        }

        // 3. Fallback to Resend API
        const resendApiKey = process.env.RESEND_API_KEY || 're_cRnbZqMB_JET1eoimvdM4zPobNXR7E9Xa';
        if (resendApiKey) {
            try {
                const resend = new Resend(resendApiKey);
                const resendSender = process.env.RESEND_SENDER || 'onboarding@resend.dev';
                const { data, error } = await resend.emails.send({
                    from: `DentSAM Diagnostics <${resendSender}>`,
                    to: [userEmail],
                    subject: `${OTP} is your DentSAM Verification Passcode`,
                    html: emailHtml,
                });

                if (error) {
                    console.warn('⚠️ Resend API returned error:', error.message);
                } else {
                    console.log(`✅ OTP email delivered via Resend API to ${userEmail} (ID: ${data?.id})`);
                    return;
                }
            } catch (resendErr: any) {
                console.warn('⚠️ Resend API exception:', resendErr?.message || resendErr);
            }
        }

        // 4. Fallback to Brevo SMTP
        try {
            const brevoTransporter = getBrevoTransporter();
            if (brevoTransporter) {
                const info = await brevoTransporter.sendMail({
                    from: `"DentSAM Diagnostics" <${senderEmail}>`,
                    to: userEmail,
                    subject: `${OTP} is your DentSAM Verification Passcode`,
                    html: emailHtml,
                });
                console.log(`✅ OTP email delivered via Brevo SMTP to ${userEmail} (ID: ${info.messageId})`);
                return;
            }
        } catch (error: any) {
            console.error('❌ All email delivery methods failed:', error?.message || error);
        }

        console.log(`🔑 [OTP CODE FOR VERIFICATION] Generated OTP for ${userEmail}: >>> ${OTP} <<<`);
    };

    // Trigger dispatch asynchronously so socket timeouts don't block HTTP responses
    dispatchEmail().catch((e) => console.error('Dispatch error:', e));

    return { otp: OTP, otpCreationTime: OTPCreationTime };
};