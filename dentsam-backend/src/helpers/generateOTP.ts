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
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>DentSAM Security Code</title>
        <style>
            body {
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
                background-color: #060913;
                margin: 0;
                padding: 0;
                color: #f1f5f9;
                -webkit-font-smoothing: antialiased;
            }
            .container {
                max-width: 600px;
                margin: 30px auto;
                background: #0f172a;
                border-radius: 20px;
                border: 1px solid rgba(6, 182, 212, 0.3);
                box-shadow: 0 20px 40px rgba(0, 0, 0, 0.6), 0 0 30px rgba(6, 182, 212, 0.15);
                overflow: hidden;
            }
            .header {
                background: linear-gradient(135deg, #0f172a 0%, #0369a1 50%, #0f172a 100%);
                padding: 36px 30px;
                text-align: center;
                border-bottom: 1px solid rgba(6, 182, 212, 0.2);
            }
            .brand-badge {
                display: inline-block;
                margin-top: 10px;
                padding: 4px 14px;
                background: rgba(6, 182, 212, 0.15);
                border: 1px solid rgba(6, 182, 212, 0.3);
                backdrop-filter: blur(8px);
                border-radius: 20px;
                font-size: 11px;
                font-weight: 700;
                color: #38bdf8;
                letter-spacing: 1px;
                text-transform: uppercase;
            }
            .body-content {
                padding: 36px 28px;
                text-align: center;
            }
            .title {
                font-size: 22px;
                font-weight: 700;
                color: #f8fafc;
                margin: 0 0 10px;
            }
            .subtitle {
                font-size: 14px;
                color: #94a3b8;
                line-height: 1.6;
                margin: 0 0 28px;
            }
            .otp-box {
                background: #090d16;
                border: 1px solid rgba(6, 182, 212, 0.3);
                border-radius: 16px;
                padding: 24px 16px;
                margin-bottom: 28px;
                display: block;
                box-shadow: inset 0 2px 10px rgba(0, 0, 0, 0.6);
            }
            .otp-table {
                margin: 0 auto;
                border-spacing: 8px;
            }
            .digit {
                width: 48px;
                height: 58px;
                line-height: 58px;
                font-size: 32px;
                font-weight: 800;
                color: #38bdf8;
                background: #1e293b;
                border: 1.5px solid #06b6d4;
                border-radius: 12px;
                text-align: center;
                box-shadow: 0 0 15px rgba(6, 182, 212, 0.25);
            }
            .expiry-badge {
                display: inline-block;
                background: rgba(239, 68, 68, 0.12);
                border: 1px solid rgba(239, 68, 68, 0.3);
                color: #fca5a5;
                padding: 6px 16px;
                border-radius: 20px;
                font-size: 13px;
                font-weight: 600;
                margin-bottom: 24px;
            }
            .security-notice {
                font-size: 12px;
                color: #64748b;
                line-height: 1.5;
                padding: 16px;
                background: #090d16;
                border-radius: 12px;
                border-left: 3px solid #06b6d4;
                text-align: left;
            }
            .footer {
                background: #090d16;
                padding: 24px 30px;
                text-align: center;
                border-top: 1px solid rgba(255, 255, 255, 0.05);
                font-size: 12px;
                color: #475569;
                line-height: 1.6;
            }
            .footer-brand {
                color: #94a3b8;
                font-weight: 600;
            }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <table align="center" border="0" cellpadding="0" cellspacing="0" style="margin: 0 auto;">
                    <tr>
                        <td style="vertical-align: middle; padding-right: 10px;">
                            <img src="https://cdn-icons-png.flaticon.com/512/3063/3063231.png" alt="DentSAM Logo" style="width: 38px; height: 38px; filter: invert(1) drop-shadow(0 0 8px rgba(6, 182, 212, 0.8)); display: block;">
                        </td>
                        <td style="vertical-align: middle;">
                            <span style="font-size: 28px; font-weight: 800; color: #ffffff; letter-spacing: 0.5px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                                Dent<span style="color: #06b6d4;">SAM</span>
                            </span>
                        </td>
                    </tr>
                </table>
                <div>
                    <span class="brand-badge">AI Dental Diagnostics & Security</span>
                </div>
            </div>
            <div class="body-content">
                <h2 class="title">Security Verification Passcode</h2>
                <p class="subtitle">
                    Use the 6-digit authentication code below to verify your account or complete your request.
                </p>
                
                <div class="otp-box">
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
                </div>

                <div>
                    <span class="expiry-badge">
                        ⏱️ Expires in 5 minutes
                    </span>
                </div>

                <div class="security-notice">
                    🔒 <strong>Security Reminder:</strong> Never share this code with anyone. DentSAM staff will never ask for your verification passcode.
                </div>
            </div>

            <div class="footer">
                <span class="footer-brand">DentSAM — AI-Powered Dental Anomaly Detection Suite</span><br>
                Panoramic Radiographs & Clinical Diagnostics<br>
                &copy; 2026 DentSAM Diagnostics. All rights reserved.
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