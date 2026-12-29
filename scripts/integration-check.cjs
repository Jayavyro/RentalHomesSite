const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");

const base = "http://127.0.0.1:3107";
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", "3107"], {
  env: process.env,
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
  const forged = await fetch(`${base}/api/leads`, {
    headers: { cookie: "marietta_admin_token=authenticated_marietta_admin" },
  });
  assert.equal(forged.status, 401);

  const bad = await post("/api/auth/login", { email: process.env.ADMIN_EMAIL, password: "wrong" });
  assert.equal(bad.status, 401);
  const login = await post("/api/auth/login", { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD });
  assert.equal(login.status, 200);
  const cookie = login.headers.get("set-cookie").split(";")[0];

  const dashboard = await fetch(`${base}/dashboard`, { headers: { cookie }, redirect: "manual" });
  assert.equal(dashboard.status, 200);
  const sessionId = `sess_check_${Date.now()}`;
  const track = await post("/api/analytics/track", { sessionId, type: "page_view", path: "/cottages/two-bedroom/plan" });
  assert.equal(track.status, 200);
  assert.equal((await track.json()).preferredCottage, "2BHK");

  const name = `Integration Check ${Date.now()}`;
  const lead = await post("/api/leads", {
    sessionId, name, email: "check@example.com", interest: "Rental availability",
    message: "Test submission", pagePath: "/contact", formSource: "Contact Page (/contact)",
  });
  assert.equal(lead.status, 200);
  const { leadId } = await lead.json();
  const list = await (await fetch(`${base}/api/leads?q=${encodeURIComponent(name)}`, { headers: { cookie } })).json();
  assert.equal(list.matching, 1);
  assert.equal(list.leads[0].id, leadId);
  assert.equal(list.leads[0].preferredCottage, "2BHK");
  assert.equal(list.leads[0].journeySnapshot.length, 2);
  const none = await (await fetch(`${base}/api/leads?q=${encodeURIComponent(name)}&filter=1BHK`, { headers: { cookie } })).json();
  assert.equal(none.matching, 0);

  const spam = await post("/api/leads", { website: "x", name: "Bot", email: "bot@example.com" });
  assert.equal((await spam.json()).leadId, undefined);

  let limited = false;
  for (let i = 0; i < 6; i++) {
    limited ||= (await post("/api/leads", { name, email: "check@example.com" })).status === 429;
  }
  assert(limited);
  console.log("PASS: dashboard guard, login, tracking, lead save and listing, spam trap, and rate limit");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
}).finally(() => {
  server.kill();
});
