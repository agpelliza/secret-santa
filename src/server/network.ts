import { isIPv4, isIPv6 } from "node:net";
import { trustProxyHeaders } from "./env";

/**
 * The network an address belongs to, for limits: an IPv4 address whole, an IPv6 address
 * by its first 64 bits (written "a:b:c:d::/64"), an IPv4-mapped IPv6 address as its IPv4.
 * Anything unreadable shares one key, which only makes limits stricter.
 */
export function networkOf(address: string): string {
  const ip = address.trim();
  if (isIPv4(ip)) return ip;
  if (!isIPv6(ip)) return "unknown";
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip);
  if (mapped && isIPv4(mapped[1]!)) return mapped[1]!;
  return `${expandIPv6(ip).slice(0, 4).join(":")}::/64`;
}

/** The eight groups of an IPv6 address, lower case, without leading zeros. */
function expandIPv6(ip: string): string[] {
  const withoutZone = ip.split("%")[0]!;
  const [head, tail] = withoutZone.includes("::") ? withoutZone.split("::") : [withoutZone, undefined];
  const left = head ? head.split(":") : [];
  const right = tail === undefined ? [] : tail ? tail.split(":") : [];
  // An embedded IPv4 tail (a.b.c.d) takes two groups.
  const ipv4Tail = (groups: string[]) => {
    const last = groups[groups.length - 1];
    if (!last || !isIPv4(last)) return groups;
    const [a, b, c, d] = last.split(".").map(Number) as [number, number, number, number];
    return [...groups.slice(0, -1), ((a << 8) | b).toString(16), ((c << 8) | d).toString(16)];
  };
  const l = tail === undefined ? ipv4Tail(left) : left;
  const r = ipv4Tail(right);
  const zeros = tail === undefined ? [] : Array(8 - l.length - r.length).fill("0");
  return [...l, ...zeros, ...r].map((g) => parseInt(g, 16).toString(16));
}

/** The client's network, from the address the platform reports; one shared key otherwise. */
export function networkAddress(headers: Headers): string {
  if (trustProxyHeaders()) {
    const ip = headers.get("x-real-ip")?.trim();
    if (ip) return networkOf(ip);
  }
  return "unknown";
}
