import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createPinnedTlsConnection } from "../scripts/hosted-browser-gateway-dialer.mjs";

describe("hosted browser gateway pinned TLS dialer", () => {
  it("dials the selected numeric IP while retaining the original hostname for TLS", () => {
    let options;
    const socket = { marker: "test-socket" };
    const plan = Object.freeze({
      hostname: "example.test",
      port: 443,
      tlsServerName: "example.test",
      addresses: Object.freeze([
        Object.freeze({ address: "8.8.8.8", family: 4 }),
        Object.freeze({ address: "2606:4700:4700::1111", family: 6 })
      ])
    });

    const result = createPinnedTlsConnection(plan, 1, supplied => {
      options = supplied;
      return socket;
    });

    assert.equal(result, socket);
    assert.equal(options.host, "2606:4700:4700::1111");
    assert.equal(options.port, 443);
    assert.equal(options.servername, "example.test");
    assert.equal(options.rejectUnauthorized, true);
  });

  it("rejects invalid plans instead of dialing a hostname", () => {
    let dialed = false;
    assert.throws(() => createPinnedTlsConnection({
      hostname: "example.test",
      port: 443,
      tlsServerName: "example.test",
      addresses: [{ address: "example.test", family: 0 }]
    }, 0, () => {
      dialed = true;
      return {};
    }), /validated numeric address/);
    assert.equal(dialed, false);
  });

  it("rejects out-of-range address selection", () => {
    let dialed = false;
    assert.throws(() => createPinnedTlsConnection({
      hostname: "example.test",
      port: 443,
      tlsServerName: "example.test",
      addresses: [{ address: "8.8.8.8", family: 4 }]
    }, 1, () => {
      dialed = true;
      return {};
    }), /address index/);
    assert.equal(dialed, false);
  });

  it("never falls back to a hostname dial when a numeric address is absent", () => {
    let dialed = false;
    assert.throws(() => createPinnedTlsConnection({
      hostname: "example.test",
      port: 443,
      tlsServerName: "example.test",
      addresses: []
    }, 0, () => {
      dialed = true;
      return {};
    }), /validated numeric address/);
    assert.equal(dialed, false);
  });
});
