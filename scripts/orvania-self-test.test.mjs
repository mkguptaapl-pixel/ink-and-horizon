import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";

const script = fileURLToPath(new URL("../scripts/orvania-self-test.mjs", import.meta.url));

function listen(server) {
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => {
    const address = server.address();
    resolve("http://127.0.0.1:" + address.port + "/");
  }));
}

function close(server) {
  return new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
}

function runSelfTest(url) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [script, "--url", url], { stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    child.stdout.setEncoding("utf8").on("data", (chunk) => stdout += chunk);
    child.stderr.setEncoding("utf8").on("data", (chunk) => stderr += chunk);
    child.on("error", reject);
    child.on("close", (code) => resolve({ code, stdout, stderr }));
  });
}

test("checks a local page and its same-origin linked page", async () => {
  const server = createServer((req, res) => {
    if (req.url === "/") {
      res.writeHead(200, { "content-type": "text/html" });
      res.end('<a href="/about">About</a>');
    } else if (req.url === "/about") {
      res.writeHead(200, { "content-type": "text/html" });
      res.end("<h1>About</h1>");
    } else {
      res.writeHead(404).end("Not found");
    }
  });
  const base = await listen(server);
  try {
    const result = await runSelfTest(base);
    assert.equal(result.code, 0, result.stderr);
    assert.match(result.stdout, /Checked: 2 \| Passed: 2 \| Failed: 0/);
  } finally {
    await close(server);
  }
});

test("rejects an external redirect without requesting its destination", async () => {
  let externalHits = 0;
  const external = createServer((_req, res) => {
    externalHits += 1;
    res.writeHead(200).end("must not be requested");
  });
  const externalBase = await listen(external);
  const local = createServer((_req, res) => {
    res.writeHead(302, { location: externalBase }).end();
  });
  const localBase = await listen(local);
  try {
    const result = await runSelfTest(localBase);
    assert.notEqual(result.code, 0);
    assert.match(result.stderr, /redirect outside local site/i);
    assert.equal(externalHits, 0);
  } finally {
    await close(local);
    await close(external);
  }
});

test("rejects non-local targets before making a request", async () => {
  const result = await runSelfTest("https://example.com/");
  assert.equal(result.code, 2);
  assert.match(result.stderr, /target must be local HTTP/i);
});


const readRepoFile = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("zero-cost agent policy blocks paid dependencies and automatic upgrades", () => {
  const policy = readRepoFile("docs/FREE-AGENT-COST-POLICY.md");
  assert.match(policy, /zero additional spend/i);
  assert.match(policy, /No paid AI\/model APIs/i);
  assert.match(policy, /Never auto-upgrade/i);
  assert.match(policy, /local\/manual fallback/i);
  assert.match(policy, /Do not treat a request to proceed as permission to spend/i);
});

test("central agent instructions and AI role inherit the zero-cost policy", () => {
  const operatingManual = readRepoFile("AGENTS.md");
  const team = readRepoFile("docs/ORVANIA-AGENT-TEAM.md");
  const aiAgent = readRepoFile(".github/agents/orvania-ai-platform.md");
  assert.match(operatingManual, /docs\/FREE-AGENT-COST-POLICY\.md/);
  assert.match(team, /docs\/FREE-AGENT-COST-POLICY\.md/);
  assert.match(aiAgent, /docs\/FREE-AGENT-COST-POLICY\.md/);
  assert.doesNotMatch(team, /Higher-cost AI work is metered/i);
});
