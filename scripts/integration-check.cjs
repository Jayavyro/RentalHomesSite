const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { spawn } = require("node:child_process");

const base = "http://127.0.0.1:3107";
const dataFile = path.join(process.cwd(), "data", `integration-check-${process.pid}.json`);
if (fs.existsSync(dataFile)) throw new Error(`Refusing to overwrite ${dataFile}`);
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", "3107"], {
  env: { ...process.env, ANALYTICS_DB_PATH: dataFile },
  stdio: "ignore",
});

async function ready() {
  for (let attempt = 0; attempt < 40; attempt++) {
    if (server.exitCode !== null) throw new Error("Test server exited early");
    try {
      const response = await fetch(`${base}/dashboard`, { redirect: "manual" });
      if (response.status === 307) return;
    } catch { /* Waiting for server startup. */ }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error("Test server did not become ready");
}

async function post(pathname, body, cookie) {
  return fetch(base + pathname, {
    method: "POST",
    headers: { "content-type": "application/json", ...(cookie ? { cookie } : {}) },
    body: JSON.stringify(body),
  });
}

async function main() {
  await ready();
  const forged = await fetch(`${base}/api/analytics/stream`, {
    method: "HEAD", headers: { cookie: "marietta_admin_token=authenticated_marietta_admin" },
  });
  assert.equal(forged.status, 401);

  const bad = await post("/api/auth/login", { email: process.env.ADMIN_EMAIL, password: "wrong" });
  assert.equal(bad.status, 401);
  const login = await post("/api/auth/login", { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD });
  assert.equal(login.status, 200);
  const cookie = login.headers.get("set-cookie").split(";")[0];

  const dashboard = await fetch(`${base}/dashboard`, { headers: { cookie }, redirect: "manual" });
  assert.equal(dashboard.status, 200);
  const lead = await post("/api/leads", {
    name: "Integration Check", email: "check@example.com", interest: "Rental availability",
    message: "Test submission", pagePath: "/contact", formSource: "Contact Page (/contact)",
  });
  assert.equal(lead.status, 200);
  const { leadId } = await lead.json();
  const db = JSON.parse(fs.readFileSync(dataFile, "utf8"));
  assert(db.leads.some((item) => item.id === leadId && item.name === "Integration Check"));

  const controller = new AbortController();
  const stream = await fetch(`${base}/api/analytics/stream`, { headers: { cookie }, signal: controller.signal });
  assert.equal(stream.status, 200);
  const chunk = await stream.body.getReader().read();
  assert(new TextDecoder().decode(chunk.value).includes(leadId));
  controller.abort();
  console.log("PASS: dashboard guard, login, lead save, and dashboard stream");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
}).finally(() => {
  server.kill();
  try { fs.unlinkSync(dataFile); } catch { /* No test file. */ }
});
