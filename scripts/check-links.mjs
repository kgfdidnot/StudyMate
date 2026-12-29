#!/usr/bin/env node
/**
 * Link Guard for StudyMate AI.
 * Usage: node scripts/check-links.mjs <base-url>
 *
 * Checks:
 * - Public pages (/, /login, /signup) return 200
 * - Protected pages return 200 or redirect to /login (never 404/500)
 * - /api/health returns 200 and { ok: true }
 * - External <a href="http..."> links on the landing page return 200/301/302
 */

const baseArg = process.argv[2];
if (!baseArg) {
  console.error("Usage: node scripts/check-links.mjs <base-url>");
  process.exit(1);
}

const baseUrl = baseArg.replace(/\/+$/, "");

const PUBLIC_PAGES = ["/", "/login", "/signup"];
const PROTECTED_PAGES = [
  "/dashboard",
  "/subjects",
  "/tasks",
  "/notes",
  "/chat",
  "/settings",
];

const results = [];

function record(check, status, detail, ms) {
  results.push({ check, status, detail, ms });
}

async function timedFetch(url, options = {}) {
  const start = performance.now();
  const res = await fetch(url, { ...options, redirect: "manual" });
  const ms = Math.round(performance.now() - start);
  return { res, ms };
}

async function checkPublicPages() {
  for (const path of PUBLIC_PAGES) {
    try {
      const { res, ms } = await timedFetch(`${baseUrl}${path}`);
      const ok = res.status === 200;
      record(`PUBLIC ${path}`, ok ? "PASS" : "FAIL", `HTTP ${res.status}`, ms);
    } catch (err) {
      record(`PUBLIC ${path}`, "FAIL", String(err.message ?? err), 0);
    }
  }
}

async function checkProtectedPages() {
  for (const path of PROTECTED_PAGES) {
    try {
      const { res, ms } = await timedFetch(`${baseUrl}${path}`);
      const location = res.headers.get("location") ?? "";
      const isRedirectToLogin =
        [301, 302, 303, 307, 308].includes(res.status) &&
        location.includes("/login");
      const ok = res.status === 200 || isRedirectToLogin;
      const detail = isRedirectToLogin
        ? `HTTP ${res.status} -> ${location}`
        : `HTTP ${res.status}`;
      record(`PROTECTED ${path}`, ok ? "PASS" : "FAIL", detail, ms);
    } catch (err) {
      record(`PROTECTED ${path}`, "FAIL", String(err.message ?? err), 0);
    }
  }
}

async function checkHealth() {
  try {
    const { res, ms } = await timedFetch(`${baseUrl}/api/health`);
    const body = await res.json().catch(() => ({}));
    const ok = res.status === 200 && body.ok === true;
    record(
      "API /api/health",
      ok ? "PASS" : "FAIL",
      `HTTP ${res.status} ${JSON.stringify(body)}`,
      ms
    );
  } catch (err) {
    record("API /api/health", "FAIL", String(err.message ?? err), 0);
  }
}

async function checkExternalLinks() {
  try {
    const res = await fetch(`${baseUrl}/`);
    const html = await res.text();
    const matches = [...html.matchAll(/href=["'](https?:\/\/[^"']+)["']/gi)];
    const urls = [...new Set(matches.map((m) => m[1]))].filter(
      (u) => !u.startsWith(baseUrl)
    );

    if (urls.length === 0) {
      record("EXTERNAL links (/)", "PASS", "0 external <a href> links found", 0);
      return;
    }

    for (const url of urls) {
      try {
        const { res: extRes, ms } = await timedFetch(url, { method: "HEAD" });
        const ok = [200, 301, 302].includes(extRes.status);
        record(`EXT ${url}`, ok ? "PASS" : "FAIL", `HTTP ${extRes.status}`, ms);
      } catch (err) {
        record(`EXT ${url}`, "FAIL", String(err.message ?? err), 0);
      }
    }
  } catch (err) {
    record("EXTERNAL links (/)", "FAIL", String(err.message ?? err), 0);
  }
}

async function main() {
  console.log(`\nLink Guard checking: ${baseUrl}\n`);
  await checkPublicPages();
  await checkProtectedPages();
  await checkHealth();
  await checkExternalLinks();

  const checkWidth = Math.max(
    5,
    ...results.map((r) => r.check.length)
  );
  const statusWidth = 6;
  const msWidth = 6;

  console.log(
    `${"Check".padEnd(checkWidth)} | ${"Status".padEnd(statusWidth)} | ${"Time".padStart(msWidth)} | Detail`
  );
  console.log(
    `${"-".repeat(checkWidth)}-+-${"-".repeat(statusWidth)}-+-${"-".repeat(msWidth)}-+----------------`
  );
  for (const r of results) {
    console.log(
      `${r.check.padEnd(checkWidth)} | ${r.status.padEnd(statusWidth)} | ${`${r.ms}ms`.padStart(msWidth)} | ${r.detail}`
    );
  }

  const failed = results.filter((r) => r.status === "FAIL").length;
  console.log(
    `\nSummary: ${results.length - failed}/${results.length} passed, ${failed} failed.\n`
  );

  if (failed > 0) process.exit(1);
}

main();
