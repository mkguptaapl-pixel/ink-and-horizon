import { isIP } from "node:net";
import { lookup } from "node:dns/promises";
import { domainToASCII } from "node:url";

const HOSTNAME = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)(?:\.(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?))*$/i;

const IPV4_BLOCKED = [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10],
  ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12],
  ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.88.99.0", 24],
  ["192.168.0.0", 16], ["198.18.0.0", 15], ["198.51.100.0", 24],
  ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4]
];

function ipv4Number(address) {
  return address.split(".").reduce((value, part) => (value * 256) + Number(part), 0) >>> 0;
}

function inIpv4Range(address, network, prefix) {
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  return (ipv4Number(address) & mask) === (ipv4Number(network) & mask);
}

function ipv6Number(address) {
  let input = address.toLowerCase().split("%")[0];
  if (input.includes(".")) {
    const lastColon = input.lastIndexOf(":");
    const ipv4 = input.slice(lastColon + 1);
    if (isIP(ipv4) !== 4) return null;
    const octets = ipv4.split(".").map(Number);
    input = input.slice(0, lastColon) + ":" +
      ((octets[0] << 8) | octets[1]).toString(16) + ":" +
      ((octets[2] << 8) | octets[3]).toString(16);
  }
  const halves = input.split("::");
  if (halves.length > 2) return null;
  const left = halves[0] ? halves[0].split(":") : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  const missing = 8 - left.length - right.length;
  if ((halves.length === 1 && missing !== 0) || (halves.length === 2 && missing < 1)) return null;
  const groups = [...left, ...Array(missing).fill("0"), ...right];
  if (groups.length !== 8 || groups.some(group => !/^[0-9a-f]{1,4}$/.test(group))) return null;
  return groups.reduce((value, group) => (value << 16n) | BigInt("0x" + group), 0n);
}

export function isPublicAddress(address) {
  const family = isIP(address);
  if (family === 4) return !IPV4_BLOCKED.some(([network, prefix]) => inIpv4Range(address, network, prefix));
  if (family !== 6) return false;

  const value = ipv6Number(address);
  if (value === null) return false;
  // Only global-unicast 2000::/3 is considered public by this prototype.
  const globalUnicast = (value >> 125n) === 1n;
  const documentation = (value >> 32n) === 0x20010db8n;
  // RFC 9637 documentation prefix; never a routable browser destination.
  const documentationV6 = (value >> 108n) === 0x3fff0n;
  // Conservatively reject the IANA 2001::/23 protocol-assignment block.
  // It contains transition, benchmarking and other special-purpose ranges;
  // the prototype does not need these addresses as browser destinations.
  const protocolAssignments = (value >> 105n) === (0x2001n << 7n);
  // 6to4 embeds an IPv4 destination in the IPv6 address; reject the
  // transition prefix so it cannot be used to route around IPv4 policy.
  const sixToFour = (value >> 112n) === 0x2002n;
  return globalUnicast && !documentation && !documentationV6 && !protocolAssignments && !sixToFour;
}

export function normalizeTargetHost(hostname) {
  if (typeof hostname !== "string" || !hostname || hostname.length > 1024 || hostname.trim() !== hostname) return null;
  const withoutRootDot = hostname.endsWith(".") ? hostname.slice(0, -1) : hostname;
  const host = domainToASCII(withoutRootDot).toLowerCase();
  if (!host || host.length > 253 || isIP(host) !== 0 || !host.includes(".") || !HOSTNAME.test(host)) return null;
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) return null;
  return host;
}

export function isAllowedTarget(hostname, allowedHosts = []) {
  const host = normalizeTargetHost(hostname);
  if (!host || !Array.isArray(allowedHosts)) return false;
  return allowedHosts.some(entry => {
    if (typeof entry !== "string" || entry.includes("*") || entry.trim() !== entry) return false;
    return normalizeTargetHost(entry) === host;
  });
}

export function isAllowedPort(port, allowedPorts = [443]) {
  return Number.isInteger(port) && port >= 1 && port <= 65535 &&
    Array.isArray(allowedPorts) && allowedPorts.some(candidate => candidate === port);
}

export async function resolveAllowedTarget(hostname, allowedHosts = [], resolver = lookup) {
  const host = normalizeTargetHost(hostname);
  if (!host || !isAllowedTarget(host, allowedHosts)) throw new Error("Target host is not allowlisted.");
  let records;
  try {
    records = await resolver(host, { all: true, verbatim: true });
  } catch {
    throw new Error("Target DNS lookup failed.");
  }
  if (!Array.isArray(records) || records.length === 0) throw new Error("Target DNS returned no addresses.");
  if (records.some(record => !record || typeof record.address !== "string" ||
    isIP(record.address) === 0 || record.family !== isIP(record.address))) {
    throw new Error("Target DNS returned an invalid DNS record.");
  }
  if (records.some(record => !isPublicAddress(record.address))) {
    throw new Error("Target DNS resolved to a non-public address.");
  }
  return records;
}
export async function createPinnedConnectionPlan(
  hostname,
  port,
  allowedHosts = [],
  allowedPorts = [443],
  resolver = lookup
) {
  const host = normalizeTargetHost(hostname);
  if (!host || !isAllowedTarget(host, allowedHosts)) {
    throw new Error("Target host is not allowlisted.");
  }
  if (!isAllowedPort(port, allowedPorts)) {
    throw new Error("Target port is not allowed.");
  }

  const records = await resolveAllowedTarget(host, allowedHosts, resolver);
  const addresses = records.map(record => Object.freeze({
    address: record.address,
    family: record.family
  }));

  return Object.freeze({
    hostname: host,
    port,
    tlsServerName: host,
    addresses: Object.freeze(addresses)
  });
}
