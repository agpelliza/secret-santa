import { trustProxyHeaders } from "./env";

/** The client's network address, as the platform reports it; one shared key otherwise. */
export function networkAddress(headers: Headers): string {
  if (trustProxyHeaders()) {
    const ip = headers.get("x-real-ip")?.trim();
    if (ip) return ip;
  }
  return "unknown";
}
