#!/usr/bin/env node
// Render the public legal pages from the same JSON the app screen uses.
// Output: site/  (gitignored — built in CI immediately before deployment)
import { mkdir, writeFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const OUT = join(ROOT, 'site');
const data = JSON.parse(
  readFileSync(
    join(ROOT, 'features/profile/screens/TermsPrivacyScreen/legal-content.json'),
    'utf8',
  ),
);

const esc = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const CSS = `
:root { color-scheme: light dark; --bg:#F8FAFC; --fg:#1E293B; --muted:#475569;
        --card:#fff; --border:#E2E8F0; --brand:#0D9488; }
@media (prefers-color-scheme: dark) {
  :root { --bg:#0B1220; --fg:#E2E8F0; --muted:#94A3B8; --card:#111C2E; --border:#1E293B; }
}
* { box-sizing: border-box; }
body { margin:0; background:var(--bg); color:var(--fg);
       font:16px/1.65 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif; }
header { background:linear-gradient(135deg,#0F766E,#0E7490); color:#fff; padding:48px 24px; }
header .wrap { max-width:760px; margin:0 auto; }
h1 { margin:0 0 8px; font-size:32px; letter-spacing:-0.02em; }
header p { margin:0; opacity:.9; color:#fff; }
main { max-width:760px; margin:0 auto; padding:32px 24px 72px; }
section { background:var(--card); border:1px solid var(--border); border-radius:16px;
          padding:20px 24px; margin-bottom:16px; }
h2 { margin:0 0 8px; font-size:18px; color:var(--brand); }
p { margin:0; color:var(--muted); }
nav { margin-bottom:24px; display:flex; gap:16px; flex-wrap:wrap; }
nav a { color:var(--brand); text-decoration:none; font-weight:600; }
nav a:hover { text-decoration:underline; }
footer { max-width:760px; margin:0 auto; padding:0 24px 48px; color:var(--muted); font-size:14px; }
`;

function page({ title, subtitle, sections }) {
  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} — ${esc(data.meta.appName)}</title>
<link rel="icon" href="data:,">
<style>${CSS}</style>
</head><body>
<header><div class="wrap">
  <h1>${esc(title)}</h1>
  <p>${esc(subtitle)}</p>
</div></header>
<main>
  <nav>
    <a href="./index.html">Home</a>
    <a href="./privacy-policy.html">Privacy Policy</a>
    <a href="./terms.html">Terms of Service</a>
    <a href="./delete-account.html">Delete your account</a>
  </nav>
${sections
  .map((s) => `  <section><h2>${esc(s.title)}</h2><p>${esc(s.body)}</p></section>`)
  .join('\n')}
</main>
<footer>
  <p>Questions? ${esc(data.meta.contactEmail)} · Privacy requests: ${esc(data.meta.privacyEmail)}</p>
</footer>
</body></html>
`;
}

const effective = `Effective ${data.meta.effectiveDate}`;

await mkdir(OUT, { recursive: true });
await writeFile(join(OUT, 'privacy-policy.html'),
  page({ title: 'Privacy Policy', subtitle: effective, sections: data.privacy }));
await writeFile(join(OUT, 'terms.html'),
  page({ title: 'Terms of Service', subtitle: effective, sections: data.terms }));
// Google Play asks for an address where somebody without the app can do this too.
await writeFile(join(OUT, 'delete-account.html'),
  page({ title: 'Delete your account', subtitle: effective, sections: data.deletion }));
await writeFile(join(OUT, 'index.html'),
  page({
    title: data.meta.appName,
    subtitle: 'Drone delivery — legal documents',
    sections: [
      { title: 'Privacy Policy', body: 'How Drovery collects, uses, and protects your data. See the link above.' },
      { title: 'Terms of Service', body: 'The terms governing your use of Drovery. See the link above.' },
      { title: 'Delete your account', body: 'How to delete your Drovery account and your data. See the link above.' },
    ],
  }));

console.log('wrote site/index.html, site/privacy-policy.html, site/terms.html, site/delete-account.html');
