import nodemailer from 'nodemailer';
import OTPGenerator from 'otp-generator';

const getGmailTransporter = () => {
    const user = process.env.EMAIL || process.env.SENDER_EMAIL;
    const rawPass = process.env.PASSWORD || '';
    const pass = rawPass.replace(/\s+/g, '');

    return nodemailer.createTransport({
        host: 'smtp.gmail.com',
        port: 465,
        secure: true,
        auth: {
            user,
            pass,
        },
        connectionTimeout: 6000,
        socketTimeout: 6000,
        greetingTimeout: 6000,
    });
};

export const sendOTPEmail = async (userEmail: string) => {
    const OTP = OTPGenerator.generate(6, { 
        upperCaseAlphabets: false, 
        specialChars: false,
        lowerCaseAlphabets: false
    });
    
    const OTPCreationTime = new Date();
    const senderEmail = process.env.SENDER_EMAIL || process.env.EMAIL;

    const emailHtml = `
    <!DOCTYPE html>
    <html lang="en" style="color-scheme: dark; supported-color-schemes: dark;">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <meta name="color-scheme" content="dark">
        <meta name="supported-color-schemes" content="dark">
        <title>DentSAM Security Verification</title>
        <style>
            :root {
                color-scheme: dark;
                supported-color-schemes: dark;
            }
            body {
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
                background-color: #030712 !important;
                margin: 0;
                padding: 0;
                color: #f8fafc !important;
                -webkit-font-smoothing: antialiased;
            }
            .email-wrapper {
                width: 100%;
                background-color: #030712 !important;
                padding: 40px 16px;
                box-sizing: border-box;
            }
            .container {
                max-width: 580px;
                margin: 0 auto;
                background-color: #0f172a !important;
                border-radius: 24px;
                border: 1px solid rgba(6, 182, 212, 0.4);
                box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.9), 0 0 35px rgba(6, 182, 212, 0.25);
                overflow: hidden;
            }
            .header {
                background: linear-gradient(135deg, #0284c7 0%, #0369a1 40%, #0f172a 100%) !important;
                padding: 42px 30px;
                text-align: center;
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
                color: #ffffff !important;
                letter-spacing: 1px;
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            }
            .logo-cyan {
                color: #38bdf8 !important;
                text-shadow: 0 0 10px rgba(56, 189, 248, 0.6);
            }
            .brand-badge {
                display: inline-block;
                margin-top: 14px;
                padding: 5px 16px;
                background: rgba(15, 23, 42, 0.7) !important;
                border: 1px solid rgba(56, 189, 248, 0.4);
                border-radius: 20px;
                font-size: 11px;
                font-weight: 700;
                color: #38bdf8 !important;
                letter-spacing: 1.5px;
                text-transform: uppercase;
            }
            .body-content {
                padding: 40px 32px;
                text-align: center;
                background-color: #0f172a !important;
            }
            .title {
                font-size: 24px;
                font-weight: 800;
                color: #ffffff !important;
                margin: 0 0 10px;
                letter-spacing: -0.5px;
            }
            .subtitle {
                font-size: 14px;
                color: #94a3b8 !important;
                line-height: 1.6;
                margin: 0 0 32px;
                max-width: 440px;
                margin-left: auto;
                margin-right: auto;
            }
            .otp-box {
                background-color: #090d16 !important;
                border: 1px solid rgba(6, 182, 212, 0.4);
                border-radius: 20px;
                padding: 28px 20px;
                margin-bottom: 28px;
            }
            .digit {
                width: 50px;
                height: 62px;
                line-height: 62px;
                font-size: 34px;
                font-weight: 800;
                color: #38bdf8 !important;
                background-color: #1e293b !important;
                border: 2px solid #0284c7;
                border-radius: 14px;
                text-align: center;
                text-shadow: 0 0 12px rgba(56, 189, 248, 0.6);
            }
            .timer-pill {
                display: inline-block;
                background-color: rgba(239, 68, 68, 0.15) !important;
                border: 1px solid rgba(239, 68, 68, 0.4);
                color: #fca5a5 !important;
                padding: 7px 18px;
                border-radius: 20px;
                font-size: 13px;
                font-weight: 700;
                margin-bottom: 24px;
            }
            .security-card {
                font-size: 12px;
                color: #94a3b8 !important;
                line-height: 1.6;
                padding: 18px 20px;
                background-color: #090d16 !important;
                border-radius: 14px;
                border-left: 4px solid #0284c7;
                text-align: left;
            }
            .footer {
                background-color: #030712 !important;
                padding: 28px 30px;
                text-align: center;
                border-top: 1px solid rgba(255, 255, 255, 0.08);
                font-size: 12px;
                color: #64748b !important;
                line-height: 1.7;
            }
            .footer-brand {
                color: #cbd5e1 !important;
                font-weight: 700;
                letter-spacing: 0.5px;
            }
        </style>
    </head>
    <body bgcolor="#030712" style="background-color: #030712; color: #f8fafc; margin: 0; padding: 0;">
        <div class="email-wrapper" style="background-color: #030712; padding: 40px 16px;">
            <div class="container" style="background-color: #0f172a; border-radius: 24px; border: 1px solid rgba(6, 182, 212, 0.4); max-width: 580px; margin: 0 auto; overflow: hidden;">
                <div class="header" style="background: linear-gradient(135deg, #0284c7 0%, #0369a1 40%, #0f172a 100%); padding: 42px 30px; text-align: center;">
                    <table align="center" border="0" cellpadding="0" cellspacing="0" style="margin: 0 auto;">
                        <tr>
                            <td style="vertical-align: middle; padding-right: 12px;">
                                <img src="https://cdn-icons-png.flaticon.com/512/3063/3063231.png" alt="DentSAM Logo" class="logo-img" style="width: 44px; height: 44px; filter: invert(1);">
                            </td>
                            <td style="vertical-align: middle;">
                                <span class="logo-text" style="font-size: 32px; font-weight: 900; color: #ffffff;">Dent<span class="logo-cyan" style="color: #38bdf8;">SAM</span></span>
                            </td>
                        </tr>
                    </table>
                    <div style="margin-top: 14px;">
                        <span class="brand-badge" style="padding: 5px 16px; background-color: rgba(15, 23, 42, 0.7); border: 1px solid rgba(56, 189, 248, 0.4); border-radius: 20px; font-size: 11px; font-weight: 700; color: #38bdf8; letter-spacing: 1.5px; text-transform: uppercase;">AI Dental Radiology & Diagnostics</span>
                    </div>
                </div>

                <div class="body-content" style="padding: 40px 32px; text-align: center; background-color: #0f172a;">
                    <div style="margin-bottom: 24px;">
                        <span class="timer-pill" style="background-color: rgba(239, 68, 68, 0.15); border: 1px solid rgba(239, 68, 68, 0.4); color: #fca5a5; padding: 7px 18px; border-radius: 20px; font-size: 13px; font-weight: 700;">
                            ⏱️ Passcode Expires in 5 Minutes
                        </span>
                    </div>

                    <h2 class="title" style="font-size: 24px; font-weight: 800; color: #ffffff; margin: 0 0 10px;">Security Verification Code</h2>
                    <p class="subtitle" style="font-size: 14px; color: #94a3b8; line-height: 1.6; margin: 0 0 32px;">
                        Enter the 6-digit authentication passcode below to verify your identity and access your DentSAM account.
                    </p>

                    <div class="otp-box" style="background-color: #090d16; border: 1px solid rgba(6, 182, 212, 0.4); border-radius: 20px; padding: 28px 20px; margin-bottom: 28px;">
                        <table class="otp-table" align="center" style="margin: 0 auto; border-spacing: 10px;">
                            <tr>
                                <td class="digit" style="width: 50px; height: 62px; line-height: 62px; font-size: 34px; font-weight: 800; color: #38bdf8; background-color: #1e293b; border: 2px solid #0284c7; border-radius: 14px; text-align: center;">${OTP[0]}</td>
                                <td class="digit" style="width: 50px; height: 62px; line-height: 62px; font-size: 34px; font-weight: 800; color: #38bdf8; background-color: #1e293b; border: 2px solid #0284c7; border-radius: 14px; text-align: center;">${OTP[1]}</td>
                                <td class="digit" style="width: 50px; height: 62px; line-height: 62px; font-size: 34px; font-weight: 800; color: #38bdf8; background-color: #1e293b; border: 2px solid #0284c7; border-radius: 14px; text-align: center;">${OTP[2]}</td>
                                <td class="digit" style="width: 50px; height: 62px; line-height: 62px; font-size: 34px; font-weight: 800; color: #38bdf8; background-color: #1e293b; border: 2px solid #0284c7; border-radius: 14px; text-align: center;">${OTP[3]}</td>
                                <td class="digit" style="width: 50px; height: 62px; line-height: 62px; font-size: 34px; font-weight: 800; color: #38bdf8; background-color: #1e293b; border: 2px solid #0284c7; border-radius: 14px; text-align: center;">${OTP[4]}</td>
                                <td class="digit" style="width: 50px; height: 62px; line-height: 62px; font-size: 34px; font-weight: 800; color: #38bdf8; background-color: #1e293b; border: 2px solid #0284c7; border-radius: 14px; text-align: center;">${OTP[5]}</td>
                            </tr>
                        </table>
                    </div>

                    <div class="security-card" style="font-size: 12px; color: #94a3b8; line-height: 1.6; padding: 18px 20px; background-color: #090d16; border-radius: 14px; border-left: 4px solid #0284c7; text-align: left;">
                        🔒 <strong style="color: #e2e8f0;">Security Advisory:</strong> This code is private and single-use. DentSAM staff will never ask for your verification passcode over phone or email.
                    </div>
                </div>

                <div class="footer" style="background-color: #030712; padding: 28px 30px; text-align: center; border-top: 1px solid rgba(255, 255, 255, 0.08); font-size: 12px; color: #64748b; line-height: 1.7;">
                    <span class="footer-brand" style="color: #cbd5e1; font-weight: 700;">DentSAM Clinical Suite</span> — Panoramic Radiograph Anomaly Detection<br>
                    Empowering Dental Diagnostics with Advanced Neural Vision<br>
                    &copy; 2026 DentSAM Diagnostics. All rights reserved.
                </div>
            </div>
        </div>
    </body>
    </html>
    `;

    // 1. Try Brevo Transactional Email API (Template ID: 3)
    try {
        const brevoApiKey = process.env.BREVO_API_KEY;
        const templateId = Number(process.env.BREVO_TEMPLATE_ID || 3);

        if (brevoApiKey) {
            const res = await fetch('https://api.brevo.com/v3/smtp/email', {
                method: 'POST',
                headers: {
                    'accept': 'application/json',
                    'api-key': brevoApiKey,
                    'content-type': 'application/json'
                },
                body: JSON.stringify({
                    to: [{ email: userEmail }],
                    templateId: templateId,
                    params: {
                        OTP_1: OTP[0],
                        OTP_2: OTP[1],
                        OTP_3: OTP[2],
                        OTP_4: OTP[3],
                        OTP_5: OTP[4],
                        OTP_6: OTP[5],
                        FULL_OTP: OTP
                    }
                })
            });

            const data: any = await res.json();
            if (res.ok && (data?.messageId || data?.messageIds)) {
                console.log(`✅ [Brevo API] OTP email delivered to ${userEmail} (ID: ${data.messageId || data.messageIds})`);
                return { otp: OTP, otpCreationTime: OTPCreationTime };
            } else {
                console.warn('⚠️ Brevo API response warning:', data);
            }
        }
    } catch (brevoErr: any) {
        console.warn('⚠️ Brevo API exception:', brevoErr?.message || brevoErr);
    }

    // 2. Try Vercel HTTP Serverless Email Relay
    try {
        const vercelRelayUrl = 'https://dent-sam-two.vercel.app/api/send-email';
        const res = await fetch(vercelRelayUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                toEmail: userEmail,
                otp: OTP,
                emailHtml
            })
        });

        const data: any = await res.json();
        if (res.ok && data?.success) {
            console.log(`✅ [Vercel HTTP Relay] OTP email delivered to ${userEmail} (ID: ${data.messageId})`);
            return { otp: OTP, otpCreationTime: OTPCreationTime };
        } else {
            console.warn('⚠️ Vercel HTTP Relay response warning:', data);
        }
    } catch (relayErr: any) {
        console.warn('⚠️ Vercel HTTP Relay exception:', relayErr?.message || relayErr);
    }

    // 3. Direct Gmail SMTP Fallback
    try {
        const transporter = getGmailTransporter();
        const info = await transporter.sendMail({
            from: `"DentSAM Diagnostics" <${senderEmail}>`,
            to: userEmail,
            subject: `${OTP} is your DentSAM Verification Passcode`,
            html: emailHtml,
        });
        console.log(`✅ [Google Gmail SMTP] OTP email delivered to ${userEmail} (ID: ${info.messageId})`);
    } catch (err: any) {
        console.error('❌ Google Gmail SMTP error:', err?.message || err);
        console.log(`🔑 [OTP CODE FOR VERIFICATION] Generated OTP for ${userEmail}: >>> ${OTP} <<<`);
    }

    return { otp: OTP, otpCreationTime: OTPCreationTime };
};