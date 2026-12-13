// Email shabloni: kod xati (HTML + oddiy matn). Matnlarni shu yerda o'zgartirasiz.
const T = {
  verify: { subject: "ACM | OS: emailingizni tasdiqlang", title: "Emailingizni tasdiqlang", lead: "ACM | OS hisobingizni yaratishni yakunlash uchun quyidagi kodni kiriting:" },
  reset: { subject: "ACM | OS: parolni tiklash kodi", title: "Parolni tiklash", lead: "Parolingizni tiklash uchun quyidagi kodni kiriting:" },
};
export function codeEmail(kind, code, minutes = 15) {
  const t = T[kind];
  const text = `${t.title}\n\n${t.lead}\n\nKodingiz: ${code}\n\nKod ${minutes} daqiqa amal qiladi. Siz so'ramagan bo'lsangiz, bu xatga e'tibor bermang.\n\nACM | OS`;
  const html = `<!doctype html><html lang="uz"><body style="margin:0;padding:24px 12px;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e2e8f0;">
<tr><td style="background:#0f172a;padding:22px 28px;"><span style="color:#ffffff;font-size:20px;font-weight:800;letter-spacing:.5px;">ACM <span style="color:#818cf8;">|</span> OS</span></td></tr>
<tr><td style="padding:32px 28px 12px;">
<h1 style="margin:0 0 10px;font-size:22px;color:#0f172a;">${t.title}</h1>
<p style="margin:0 0 22px;font-size:15px;line-height:1.55;color:#475569;">${t.lead}</p>
<div style="background:#eef2ff;border:1px solid #c7d2fe;border-radius:12px;padding:18px;text-align:center;">
<span style="font-family:'Courier New',monospace;font-size:34px;font-weight:700;letter-spacing:10px;color:#4338ca;">${code}</span></div>
<p style="margin:18px 0 0;font-size:13px;color:#64748b;">Kod <b>${minutes} daqiqa</b> amal qiladi. Uni hech kimga bermang.</p>
</td></tr>
<tr><td style="padding:20px 28px 28px;"><p style="margin:0;font-size:12px;line-height:1.5;color:#94a3b8;border-top:1px solid #e2e8f0;padding-top:16px;">Agar bu amalni siz bajarmagan bo'lsangiz, xatga e'tibor bermang, hisobingiz xavfsiz.</p></td></tr>
</table></td></tr></table></body></html>`;
  return { subject: t.subject, text, html };
}
