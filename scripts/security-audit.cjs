#!/usr/bin/env node
/**
 * Fail-closed checks for deployed portfolio source. No secrets are read.
 * Scope: first-party TS/TSX, public assets, generated production HTML.
 * Dependency advisories are checked separately by Bun from the lockfile.
 */
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const fail = [];
const assert = (value, reason) => { if (!value) fail.push(reason); };
function walk(dir, suffixes) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) return walk(file, suffixes);
    return suffixes.some(s => file.endsWith(s)) ? [file] : [];
  });
}
const source = walk("src", [".ts", ".tsx"]);
const credentialSources = [...source, ...walk("public", [".js", ".html", ".json", ".txt", ".xml", ".css"]), ...walk("cloudflare", [".mjs", ".js", ".ts", ".json", ".jsonc", ".sql"])];
const bannedSecrets = [
  /\bAKIA[0-9A-Z]{16}\b/,
  /\bgh[opusr]_[a-zA-Z0-9]{36,255}\b/,
  /\bsk-(?:proj-)?[a-zA-Z0-9_-]{24,}\b/,
  /\bAIza[0-9A-Za-z_-]{35}\b/,
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/
];
for (const file of credentialSources) {
  const text = fs.readFileSync(file, "utf8");
  for (const pattern of bannedSecrets) assert(!pattern.test(text), `Potential credential detected in ${file}`);
}
for (const file of source) {
  const text = fs.readFileSync(file, "utf8");
  if (file.startsWith("src/test/")) continue;
  // All external destination links must protect against tabnabbing and referrer leakage.
  for (const anchor of text.matchAll(/<a\b[^>]*\btarget="_blank"[^>]*>/gs)) {
    assert(/\brel="[^"]*\bnoopener\b[^"]*\bnoreferrer\b[^"]*"/.test(anchor[0]), `External link missing noopener/noreferrer in ${file}`);
  }
  assert(!/\b(?:eval|document\.write)\s*\(/.test(text), `Unsafe eval/document.write in ${file}`);
  assert(!/\bnew\s+Function\s*\(/.test(text), `Dynamic Function execution in ${file}`);
}
const htmlPath = "dist/index.html";
assert(fs.existsSync(htmlPath), "Production HTML missing, run build + harden");
if (fs.existsSync(htmlPath)) {
  const html = fs.readFileSync(htmlPath, "utf8");
  const match = html.match(/<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]+)"/);
  assert(!!match, "Production CSP missing");
  if (match) {
    const policy = match[1];
    for (const part of ["default-src 'none'", "object-src 'none'", "connect-src 'self' https://api.github.com", "form-action 'none'", "base-uri 'self'", "frame-src https://giscus.app", "style-src 'self' 'unsafe-inline' https://giscus.app", "script-src-attr 'none'"]) {
      assert(policy.includes(part), `CSP lacks ${part}`);
    }
    assert(/script-src 'self' 'sha256-[A-Za-z0-9+/=]+'/.test(policy), "Trusted inline JSON-LD must be SHA-256 hash-pinned");
    const scripts = policy.split("; ").find(x => x.startsWith("script-src ")) ?? "";
    assert(!scripts.includes("'unsafe-inline'") && !scripts.replaceAll("https://giscus.app", "").includes("https:"), "CSP must not allow unrestricted inline/remote JavaScript");
    assert(scripts.includes(" https://giscus.app"), "Only approved giscus script host is permitted");
    assert(!policy.includes("https://*.") && !policy.includes(" * "), "Never wildcard third-party sources");
  }
  assert(html.includes('<meta name="referrer" content="no-referrer"'), "Privacy-preserving referrer policy missing");
  assert(!/http:\/\/(?!127\.0\.0\.1|localhost)/i.test(html), "Production HTML contains a plaintext HTTP destination");
}
// Every published HTML entry point needs its own policy: meta policies are
// per-document, not inherited from the SPA shell.
for (const file of walk("dist", [".html"])) {
  const html = fs.readFileSync(file, "utf8");
  const policy = html.match(/<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]+)"/i)?.[1] ?? "";
  assert(policy.includes("default-src 'none'"), `Restrictive CSP missing in ${file}`);
  assert(policy.includes("object-src 'none'"), `Object restriction missing in ${file}`);
  assert(policy.includes("form-action 'none'"), `Form restriction missing in ${file}`);
  assert(/<meta\s+name="referrer"\s+content="no-referrer"/i.test(html), `Referrer restriction missing in ${file}`);
  const script = policy.split(";").map(part => part.trim()).find(part => part.startsWith("script-src ")) ?? "";
  assert(!!script && !script.includes("'unsafe-inline'") && !script.includes("'unsafe-eval'"), `Unsafe or missing script policy in ${file}`);
}
const redirect = fs.readFileSync("dist/404.html", "utf8");
const fallbackScript = redirect.match(/<script>([\s\S]*?)<\/script>/);
assert(!!fallbackScript, "404 allowlisted redirect script missing");
if (fallbackScript) {
  const hash = crypto.createHash("sha256").update(fallbackScript[1], "utf8").digest("base64");
  assert(redirect.includes(`script-src 'sha256-${hash}'`), "404 redirect CSP hash does not match its script");
}
assert(redirect.includes("routes.indexOf(route) < 0"), "404 redirect must validate route against known allowlist");
assert(redirect.includes('language === "en" || language === "zh-CN"'), "404 redirect must only propagate validated language values");
if (fail.length) {
  for (const item of fail) console.error("SECURITY_FAIL " + item);
  process.exit(1);
}
console.log(`Security baseline passed: ${credentialSources.length} first-party text files scanned for common credential patterns; CSP, redirect and referrer policy enforced across production HTML.`);
