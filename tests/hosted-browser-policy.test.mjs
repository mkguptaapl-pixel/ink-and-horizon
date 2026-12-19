import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createPinnedConnectionPlan, isAllowedPort, isAllowedTarget, isPublicAddress, normalizeTargetHost, resolveAllowedTarget } from "../scripts/hosted-browser-policy.mjs";

describe("hosted browser network policy", () => {
  it("matches exact hosts only and rejects wildcard allowlist entries", () => {
    assert.equal(isAllowedTarget("example.test", ["example.test"]), true);
    assert.equal(isAllowedTarget("docs.example.test", ["example.test"]), false);
    assert.equal(isAllowedTarget("docs.example.test", ["*.example.test"]), false);
    assert.equal(isAllowedTarget("example.test", ["*.example.test"]), false);
    assert.equal(isAllowedTarget("notexample.test", ["example.test"]), false);
    assert.equal(isAllowedTarget("example.test.attacker.invalid", ["example.test"]), false);
  });

  it("rejects malformed and non-HTTP targets", () => {
    assert.equal(isAllowedTarget("127.0.0.1", ["127.0.0.1"]), false);
    assert.equal(isAllowedTarget("localhost", ["localhost"]), false);
    assert.equal(isAllowedTarget("metadata.google.internal", ["google.internal"]), false);
    assert.equal(isAllowedTarget("", ["example.test"]), false);
    assert.equal(isAllowedTarget("bad..example.test", ["bad..example.test"]), false);
  });

  it("rejects private, loopback, link-local, multicast and metadata IPv4 addresses", () => {
    for (const address of ["10.0.0.1", "172.16.0.1", "192.168.1.1", "127.0.0.1", "169.254.169.254", "224.0.0.1", "0.0.0.0"]) {
      assert.equal(isPublicAddress(address), false, address);
    }
    assert.equal(isPublicAddress("8.8.8.8"), true);
  });

  it("rejects representative IPv4 special-purpose and reserved ranges", () => {
    for (const address of [
      "0.1.2.3",
      "100.64.0.1",
      "100.127.255.254",
      "192.0.0.8",
      "192.0.2.1",
      "192.88.99.1",
      "198.18.0.1",
      "198.19.255.254",
      "198.51.100.1",
      "203.0.113.1",
      "224.0.0.1",
      "239.255.255.255",
      "240.0.0.1",
      "255.255.255.255"
    ]) {
      assert.equal(isPublicAddress(address), false, address);
    }
    assert.equal(isPublicAddress("8.8.8.8"), true);
  });

  it("rejects IPv6 special-purpose protocol-assignment space conservatively", () => {
    for (const address of ["2001:0002::1", "2001:0010::1", "2001:0020::1"]) {
      assert.equal(isPublicAddress(address), false, address);
    }
  });

  it("rejects IPv6 6to4 transition addresses that can encode IPv4 destinations", () => {
    for (const address of ["2002:0808:0808::1", "2002:0a00:0001::1"]) {
      assert.equal(isPublicAddress(address), false, address);
    }
  });

  it("rejects the IPv6 documentation prefix 3fff::/20", () => {
    for (const address of ["3fff::1", "3fff:0:ffff::1", "3fff:000f:ffff::1"]) {
      assert.equal(isPublicAddress(address), false, address);
    }
  });

  it("rejects IPv4-mapped and NAT64 IPv6 translation addresses", () => {
    for (const address of [
      "::ffff:127.0.0.1",
      "::ffff:169.254.169.254",
      "64:ff9b::7f00:1",
      "64:ff9b::a9fe:a9fe",
      "64:ff9b:1::7f00:1"
    ]) {
      assert.equal(isPublicAddress(address), false, address);
    }
  });

  it("rejects loopback, unique-local and link-local IPv6 addresses", () => {
    for (const address of ["::1", "fc00::1", "fd12::1", "fe80::1", "::"]) {
      assert.equal(isPublicAddress(address), false, address);
    }
    assert.equal(isPublicAddress("2606:4700:4700::1111"), true);
  });

  it("rejects a hostname if any DNS answer resolves to a non-public address", async () => {
    await assert.rejects(
      resolveAllowedTarget("mixed.example.test", ["mixed.example.test"], async () => [
        { address: "8.8.8.8", family: 4 },
        { address: "127.0.0.1", family: 4 }
      ]),
      /non-public/
    );
  });

  it("rejects a hostname with no DNS answers", async () => {
    await assert.rejects(
      resolveAllowedTarget("empty.example.test", ["empty.example.test"], async () => []),
      /DNS/
    );
  });
});


describe("hosted browser egress gateway policy core", () => {
  it("canonicalizes DNS hostnames, including IDNs and a single trailing dot", () => {
    assert.equal(normalizeTargetHost("Example.TEST."), "example.test");
    assert.equal(normalizeTargetHost("bücher.example"), "xn--bcher-kva.example");
    assert.equal(normalizeTargetHost("bad..example"), null);
    assert.equal(normalizeTargetHost("127.0.0.1"), null);
  });

  it("compares canonical hostnames against exact canonical allowlist entries", () => {
    assert.equal(isAllowedTarget("EXAMPLE.test.", ["example.test"]), true);
    assert.equal(isAllowedTarget("bücher.example", ["xn--bcher-kva.example"]), true);
    assert.equal(isAllowedTarget("sub.example.test", ["example.test"]), false);
  });

  it("allows only explicitly configured TCP destination ports", () => {
    assert.equal(isAllowedPort(443), true);
    assert.equal(isAllowedPort(8443, [443, 8443]), true);
    for (const port of [80, 22, 2375, 5432, 65536, 0, "443", 1.5]) {
      assert.equal(isAllowedPort(port), false, String(port));
    }
    assert.equal(isAllowedPort(8443, [443]), false);
  });

  it("creates an immutable pinned-destination plan only after validating every DNS answer", async () => {
    let resolvedHost;
    const plan = await createPinnedConnectionPlan(
      "Example.TEST.",
      443,
      ["example.test"],
      [443],
      async host => {
        resolvedHost = host;
        return [
          { address: "8.8.8.8", family: 4 },
          { address: "2606:4700:4700::1111", family: 6 }
        ];
      }
    );
    assert.equal(resolvedHost, "example.test");
    assert.equal(plan.hostname, "example.test");
    assert.equal(plan.port, 443);
    assert.equal(plan.tlsServerName, "example.test");
    assert.deepEqual(plan.addresses, [
      { address: "8.8.8.8", family: 4 },
      { address: "2606:4700:4700::1111", family: 6 }
    ]);
    assert.equal(Object.isFrozen(plan), true);
    assert.equal(Object.isFrozen(plan.addresses), true);
    assert.equal(Object.isFrozen(plan.addresses[0]), true);
  });

  it("rejects an unauthorized port before DNS resolution", async () => {
    let called = false;
    await assert.rejects(
      createPinnedConnectionPlan("example.test", 5432, ["example.test"], [443], async () => {
        called = true;
        return [{ address: "8.8.8.8", family: 4 }];
      }),
      /port/
    );
    assert.equal(called, false);
  });

  it("rejects the entire DNS answer set if even one address is private", async () => {
    await assert.rejects(
      createPinnedConnectionPlan("mixed.example.test", 443, ["mixed.example.test"], [443], async () => [
        { address: "8.8.8.8", family: 4 },
        { address: "10.0.0.8", family: 4 }
      ]),
      /non-public/
    );
  });

  it("rejects malformed resolver records rather than producing a dial plan", async () => {
    await assert.rejects(
      createPinnedConnectionPlan("example.test", 443, ["example.test"], [443], async () => [
        { address: "8.8.8.8", family: 6 }
      ]),
      /invalid DNS/
    );
  });
});


describe("gateway DNS record integrity", () => {
  it("rejects null or malformed DNS answer objects with a controlled policy error", async () => {
    await assert.rejects(
      createPinnedConnectionPlan("example.test", 443, ["example.test"], [443], async () => [null]),
      /invalid DNS/
    );
  });
});


describe("canonical DNS lookup boundary", () => {
  it("resolves only the canonical hostname after exact allowlist validation", async () => {
    let queried;
    await resolveAllowedTarget("Example.TEST.", ["example.test"], async host => {
      queried = host;
      return [{ address: "8.8.8.8", family: 4 }];
    });
    assert.equal(queried, "example.test");
  });
});
