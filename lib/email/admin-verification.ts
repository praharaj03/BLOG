type AdminVerificationEmail = {
  subject: string;
  text: string;
  html: string;
};

export function createAdminVerificationEmail(code: string): AdminVerificationEmail {
  const subject = "Your Praharaj Blog admin sign-in code";
  const text = [
    "PRAHARAJ BLOG | ADMIN ACCESS",
    "",
    "Use this verification code to continue to the admin dashboard:",
    "",
    `   ${code}`,
    "",
    "Copy the six-character code and paste it into the verification page.",
    "The code expires in 10 minutes and can only be used once.",
    "",
    "If you did not request this code, you can safely ignore this email.",
  ].join("\n");

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="color-scheme" content="light">
    <meta name="supported-color-schemes" content="light">
    <title>${subject}</title>
  </head>
  <body style="margin:0;padding:0;background:#080b09;font-family:Arial,Helvetica,sans-serif;color:#e8eee9;-webkit-font-smoothing:antialiased">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">Your one-time admin code is ${code}. It expires in 10 minutes.</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#080b09;width:100%">
      <tr>
        <td align="center" style="padding:36px 16px">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;width:100%;background:#101612;border:1px solid #26342b;border-radius:18px;overflow:hidden">
            <tr>
              <td style="padding:24px 28px;border-bottom:1px solid #26342b">
                <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                  <tr>
                    <td width="40" height="40" align="center" valign="middle" style="width:40px;height:40px;border:1px solid #355b43;color:#65e59a;font-family:Georgia,serif;font-size:16px;font-weight:bold">AP</td>
                    <td style="padding-left:12px;color:#f1f5f2;font-size:14px;font-weight:bold;letter-spacing:.2px">PRAHARAJ BLOG<br><span style="color:#84948a;font-size:10px;font-weight:normal;letter-spacing:1.6px">ADMIN ACCESS</span></td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:34px 28px 16px">
                <p style="margin:0 0 10px;color:#65e59a;font-size:11px;font-weight:bold;letter-spacing:1.8px">EMAIL VERIFICATION</p>
                <h1 style="margin:0;color:#f1f5f2;font-family:Georgia,'Times New Roman',serif;font-size:27px;line-height:1.25;font-weight:bold">Your sign-in code</h1>
                <p style="margin:16px 0 0;color:#b2bdb5;font-size:15px;line-height:1.7">Use this one-time code to continue to your blog admin dashboard.</p>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:14px 28px 8px">
                <div aria-label="Verification code" style="display:inline-block;padding:18px 24px;background:#080d09;border:1px solid #31533d;border-radius:12px;color:#80f0aa;font-family:'Courier New',Courier,monospace;font-size:30px;font-weight:bold;letter-spacing:9px;line-height:1.2">${code}</div>
                <p style="margin:14px 0 0;color:#aab6ad;font-size:13px;line-height:1.6">Copy the code above and paste it into the verification field.</p>
              </td>
            </tr>
            <tr>
              <td style="padding:24px 28px 30px">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#151e18;border:1px solid #26342b;border-radius:10px">
                  <tr><td style="padding:14px 16px;color:#b2bdb5;font-size:12px;line-height:1.7"><strong style="color:#e8eee9">Expires in 10 minutes.</strong> This code works once. If you did not request it, ignore this email; your account remains secure.</td></tr>
                </table>
                <p style="margin:22px 0 0;color:#69776e;font-size:11px;line-height:1.6">This message was sent because an admin sign-in was started for Praharaj Blog. For your security, never forward this code or share it with anyone.</p>
              </td>
            </tr>
          </table>
          <p style="margin:18px 0 0;color:#5d695f;font-size:11px;line-height:1.5">Praharaj Blog · Secure admin verification</p>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, text, html };
}
