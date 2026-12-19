import { isIP } from "node:net";
import tls from "node:tls";
import { isPublicAddress, normalizeTargetHost } from "./hosted-browser-policy.mjs";

const TLS_MIN_VERSION = "TLSv1.2";

/**
 * Open a TLS socket to one numeric address from a previously validated
 * connection plan. The hostname is used only as TLS identity (SNI and
 * certificate hostname verification); it is never passed as the dial target.
 *
 * This helper does not provide an HTTP proxy, redirect mediation, gateway
 * authentication, firewall isolation, quotas, or workload sandboxing.
 */
export function createPinnedTlsConnection(plan, addressIndex = 0, connect = tls.connect) {
  const hostname = normalizeTargetHost(plan?.hostname);
  if (!hostname || plan?.tlsServerName !== hostname) {
    throw new Error("Connection plan has an invalid TLS hostname.");
  }

  if (!Number.isInteger(plan?.port) || plan.port < 1 || plan.port > 65535) {
    throw new Error("Connection plan has an invalid destination port.");
  }

  if (!Array.isArray(plan?.addresses) || plan.addresses.length === 0) {
    throw new Error("Connection plan must contain a validated numeric address.");
  }
  if (!Number.isInteger(addressIndex) || addressIndex < 0 || addressIndex >= plan.addresses.length) {
    throw new Error("Connection plan address index is invalid.");
  }

  const selected = plan.addresses[addressIndex];
  const actualFamily = typeof selected?.address === "string" ? isIP(selected.address) : 0;
  if (!actualFamily || selected.family !== actualFamily || !isPublicAddress(selected.address)) {
    throw new Error("Connection plan must contain a validated numeric address.");
  }

  // The dial target is the numeric address. Never substitute the hostname:
  // that would allow the runtime resolver to select a different destination.
  return connect({
    host: selected.address,
    family: actualFamily,
    port: plan.port,
    servername: hostname,
    rejectUnauthorized: true,
    minVersion: TLS_MIN_VERSION
  });
}
