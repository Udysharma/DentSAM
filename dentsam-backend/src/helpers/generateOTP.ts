import OTPGenerator from 'otp-generator';
import nodemailer from 'nodemailer';

/**
 * Builds the DentSAM Obsidian/Bone/Vermilion editorial OTP email template.
 * Pass `['{{ params.OTP_1 }}', ...]` to sync the exact design to Brevo Template #3.
 */
export function buildOtpEmailHtml(digits: string[]): string {
    const cells = digits
        .slice(0, 6)
        .map(
            (d) =>
                `<td align="center" valign="middle" style="width:46px;height:56px;background-color:#0d0d0c;border:1px solid #3a3731;font-family:'Courier New',Courier,monospace;font-size:28px;font-weight:700;color:#f1eee6;text-align:center;">${d}</td>`
        )
        .join('\n                                        ');

    return `<!DOCTYPE html>
<html lang="en" style="color-scheme:dark;supported-color-schemes:dark;">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1.0">
    <meta name="color-scheme" content="dark">
    <meta name="supported-color-schemes" content="dark">
    <title>DentSAM Security Verification</title>
</head>
<body style="margin:0;padding:0;background-color:#0d0d0c;color:#f1eee6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#0d0d0c;padding:36px 14px;">
        <tr>
            <td align="center">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:540px;background-color:#11110f;border:1px solid #2b2925;">
                    <!-- Vermilion Top Accent Rule -->
                    <tr>
                        <td height="3" style="background-color:#ff3126;font-size:0;line-height:0;">&nbsp;</td>
                    </tr>

                    <!-- Editorial Header -->
                    <tr>
                        <td style="padding:22px 28px;border-bottom:1px solid #2b2925;background-color:#11110f;">
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                <tr>
                                    <td align="left" valign="middle">
                                        <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                                            <tr>
                                                <td valign="middle" style="width:28px;height:28px;border:1px solid #f1eee6;text-align:center;font-family:'Courier New',Courier,monospace;font-size:11px;font-weight:700;color:#f1eee6;letter-spacing:0.5px;">
                                                    DS
                                                </td>
                                                <td valign="middle" style="padding-left:10px;font-size:17px;font-weight:600;color:#f1eee6;letter-spacing:-0.4px;">
                                                    DentSAM<span style="color:#ff3126;">.</span>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                    <td align="right" valign="middle" style="font-family:'Courier New',Courier,monospace;font-size:10px;letter-spacing:1.2px;text-transform:uppercase;color:#8a857b;">
                                        OPG WORKSPACE
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- Main Body -->
                    <tr>
                        <td style="padding:32px 28px 28px;background-color:#11110f;">
                            <p style="margin:0 0 10px;font-family:'Courier New',Courier,monospace;font-size:10px;letter-spacing:1.4px;text-transform:uppercase;color:#9e988e;">
                                <span style="color:#ff3126;">&#9679;</span> 01 / SECURITY VERIFICATION
                            </p>
                            <h1 style="margin:0 0 12px;font-size:28px;font-weight:600;color:#f1eee6;letter-spacing:-0.8px;line-height:1.1;">
                                Verify your identity.
                            </h1>
                            <p style="margin:0 0 26px;font-size:14px;line-height:1.55;color:#b5afa3;">
                                Enter the 6-digit single-use passcode below to authorize your DentSAM session. This verification code expires in <strong style="color:#f1eee6;">5 minutes</strong>.
                            </p>

                            <!-- Recessed OTP Container -->
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#161513;border:1px solid #2b2925;border-top:2px solid #ff3126;margin-bottom:24px;">
                                <tr>
                                    <td align="center" style="padding:24px 12px;">
                                        <table role="presentation" cellpadding="0" cellspacing="6" border="0" style="margin:0 auto;">
                                            <tr>
                                                ${cells}
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                            </table>

                            <!-- Security Notice Strip -->
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#161513;border:1px solid #262420;border-left:3px solid #ff3126;">
                                <tr>
                                    <td style="padding:14px 16px;font-size:12px;line-height:1.55;color:#9e988e;">
                                        <strong style="color:#f1eee6;font-family:'Courier New',Courier,monospace;font-size:10px;letter-spacing:1px;text-transform:uppercase;">Security Notice:</strong>
                                        Never share this passcode with anyone. DentSAM clinicians and support personnel will never ask for your verification code.
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- Editorial Footer -->
                    <tr>
                        <td style="padding:18px 28px;background-color:#0d0d0c;border-top:1px solid #24221e;">
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                <tr>
                                    <td align="left" style="font-family:'Courier New',Courier,monospace;font-size:9.5px;letter-spacing:1px;text-transform:uppercase;color:#6e6a61;">
                                        DENTSAM &middot; CLINICAL RADIOGRAPH SUITE
                                    </td>
                                    <td align="right" style="font-family:'Courier New',Courier,monospace;font-size:9.5px;letter-spacing:1px;text-transform:uppercase;color:#6e6a61;">
                                        YOLO11 &middot; MOBILESAM
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>`;
}

export const sendOTPEmail = async (userEmail: string) => {
    const OTP = OTPGenerator.generate(6, {
        upperCaseAlphabets: false,
        specialChars: false,
        lowerCaseAlphabets: false,
    });

    const OTPCreationTime = new Date();
    const senderEmail = (process.env.SENDER_EMAIL || process.env.EMAIL || 'sharmauday608@gmail.com').trim();
    const subject = `${OTP} is your DentSAM Verification Passcode`;
    const emailHtml = buildOtpEmailHtml(OTP.split(''));

    // 1. Try Brevo Transactional REST API (editorial HTML first, then Template ID fallback)
    try {
        const brevoApiKey = process.env.BREVO_API_KEY;
        const templateId = Number(process.env.BREVO_TEMPLATE_ID || 3);

        if (brevoApiKey) {
            const res = await fetch('https://api.brevo.com/v3/smtp/email', {
                method: 'POST',
                headers: {
                    accept: 'application/json',
                    'api-key': brevoApiKey,
                    'content-type': 'application/json',
                },
                body: JSON.stringify({
                    sender: { name: 'DentSAM', email: senderEmail },
                    to: [{ email: userEmail }],
                    subject,
                    htmlContent: emailHtml,
                }),
            });

            const data: any = await res.json();
            if (res.ok && (data?.messageId || data?.messageIds)) {
                console.log(`✅ [Brevo API HTML] OTP email delivered to ${userEmail} (ID: ${data.messageId || data.messageIds})`);
                return { otp: OTP, otpCreationTime: OTPCreationTime };
            }

            const tplRes = await fetch('https://api.brevo.com/v3/smtp/email', {
                method: 'POST',
                headers: {
                    accept: 'application/json',
                    'api-key': brevoApiKey,
                    'content-type': 'application/json',
                },
                body: JSON.stringify({
                    sender: { name: 'DentSAM', email: senderEmail },
                    to: [{ email: userEmail }],
                    templateId,
                    params: {
                        OTP_1: OTP[0],
                        OTP_2: OTP[1],
                        OTP_3: OTP[2],
                        OTP_4: OTP[3],
                        OTP_5: OTP[4],
                        OTP_6: OTP[5],
                        FULL_OTP: OTP,
                    },
                }),
            });
            const tplData: any = await tplRes.json();
            if (tplRes.ok && (tplData?.messageId || tplData?.messageIds)) {
                console.log(`✅ [Brevo Template] OTP email delivered to ${userEmail} (ID: ${tplData.messageId || tplData.messageIds})`);
                return { otp: OTP, otpCreationTime: OTPCreationTime };
            }
            console.warn('⚠️ Brevo API response warning:', tplData || data);
        }
    } catch (brevoErr: any) {
        console.warn('⚠️ Brevo API exception:', brevoErr?.message || brevoErr);
    }

    // 2. Fallback: Gmail SMTP via Nodemailer (requires valid 16-char Gmail App Password in PASSWORD)
    if (process.env.EMAIL && process.env.PASSWORD) {
        try {
            const transporter = nodemailer.createTransport({
                host: 'smtp.gmail.com',
                port: 465,
                secure: true,
                auth: {
                    user: process.env.EMAIL.trim(),
                    pass: process.env.PASSWORD.trim(),
                },
                connectionTimeout: 6000,
                greetingTimeout: 6000,
                socketTimeout: 8000,
            });
            const info = await transporter.sendMail({
                from: `"DentSAM" <${process.env.EMAIL.trim()}>`,
                to: userEmail,
                subject,
                html: emailHtml,
            });
            console.log(`✅ [Gmail SMTP] OTP email delivered to ${userEmail} (ID: ${info.messageId})`);
            return { otp: OTP, otpCreationTime: OTPCreationTime };
        } catch (gmailErr: any) {
            console.warn('⚠️ Gmail SMTP warning:', gmailErr?.message || gmailErr);
        }
    }

    // 3. Fallback: Resend REST API
    if (process.env.RESEND_API_KEY) {
        try {
            const res = await fetch('https://api.resend.com/emails', {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${process.env.RESEND_API_KEY.trim()}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    from: 'DentSAM <onboarding@resend.dev>',
                    to: [userEmail],
                    subject,
                    html: emailHtml,
                }),
            });
            const data: any = await res.json();
            if (res.ok && data?.id) {
                console.log(`✅ [Resend API] OTP email delivered to ${userEmail} (ID: ${data.id})`);
                return { otp: OTP, otpCreationTime: OTPCreationTime };
            }
        } catch (resendErr: any) {
            console.warn('⚠️ Resend API exception:', resendErr?.message || resendErr);
        }
    }

    console.log(`🔑 [OTP CODE FOR VERIFICATION] Generated OTP for ${userEmail}: >>> ${OTP} <<<`);
    return { otp: OTP, otpCreationTime: OTPCreationTime };
};
