export const maintenanceOn = () => process.env.MAINTENANCE_MODE !== 'off';

const APP_URL = 'https://app.greenboy.co.in';

const PAGE = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Green Boy India | Under maintenance</title>
<link rel="icon" href="/favicon.ico">
<style>
*{box-sizing:border-box}
html,body{margin:0;height:100%}
body{display:flex;align-items:center;justify-content:center;padding:24px;background:#131b11;color:#f1f6ee;font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;line-height:1.5}
main{width:100%;max-width:560px;text-align:center}
img{width:72px;height:72px;object-fit:contain;margin:0 auto 20px;display:block}
.brand{margin:0 0 28px;font-size:14px;letter-spacing:.18em;text-transform:uppercase;color:#99ec65}
h1{margin:0 0 12px;font-size:clamp(28px,6vw,40px);line-height:1.15;font-weight:700}
p{margin:0 0 32px;font-size:18px;color:#becbb9}
.rule{width:56px;height:3px;margin:0 auto 28px;background:#f2a93b;border:0}
.card{padding:24px;border:1px solid #2f3f2b;border-radius:14px;background:#1a2617}
.card p{margin:0 0 16px;font-size:16px}
a.btn{display:inline-block;padding:14px 28px;border-radius:10px;background:#99ec65;color:#0e170c;font-size:17px;font-weight:700;text-decoration:none}
a.btn:hover,a.btn:focus-visible{background:#b9f292;outline:2px solid #f2a93b;outline-offset:3px}
</style>
</head>
<body>
<main>
<img src="/assets/images/gb-logo.webp" alt="" width="72" height="72">
<div class="brand">Green Boy India</div>
<h1>Our website is under maintenance</h1>
<hr class="rule">
<p>We are updating greenboy.co.in and will be back soon. Thank you for your patience.</p>
<div class="card">
<p>Green Boy employee? Sign in to the business app.</p>
<a class="btn" href="${APP_URL}">Employee sign in - click here</a>
</div>
</main>
</body>
</html>`;

export function maintenanceResponse(method: string): Response {
  return new Response(method === 'HEAD' ? null : PAGE, {
    status: 503,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Retry-After': '3600',
      'X-Robots-Tag': 'noindex',
    },
  });
}