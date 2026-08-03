#!/usr/bin/env node
/**
 * Smoke-test: hit /health on all v0 services (must already be running).
 * Usage: node scripts/smoke.mjs
 */
const ports = {
  gateway: 8080,
  accounts: 8081,
  worldServer: 8082,
  authority: 8083,
  social: 8084,
  economy: 8085,
  skills: 8086,
};

let failed = 0;
for (const [name, port] of Object.entries(ports)) {
  const url = `http://127.0.0.1:${port}/health`;
  try {
    const res = await fetch(url);
    const body = await res.text();
    const ok = res.ok;
    console.log(`${ok ? "OK" : "FAIL"} ${name} :${port} ${res.status} ${body.slice(0, 120)}`);
    if (!ok) failed += 1;
  } catch (err) {
    console.log(`FAIL ${name} :${port} ${err.message}`);
    failed += 1;
  }
}
process.exit(failed === 0 ? 0 : 1);
