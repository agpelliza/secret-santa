// Network addresses (organizer-sign-in, task 5.2): IPv4 whole, IPv6 by its /64 prefix.
import { afterEach, describe, expect, it } from "vitest";
import { networkAddress, networkOf } from "@/server/network";

describe("network address", () => {
  it("[accounts/limits-on-sign-in-codes#ipv6-addresses-in-one-block] groups IPv6 addresses by their first 64 bits", () => {
    expect(networkOf("2001:db8:abcd:12::1")).toBe("2001:db8:abcd:12::/64");
    expect(networkOf("2001:0DB8:ABCD:0012:ffff:1:2:3")).toBe("2001:db8:abcd:12::/64");
    expect(networkOf("2001:db8:abcd:13::1")).toBe("2001:db8:abcd:13::/64");
    expect(networkOf("2001:db8::1")).toBe("2001:db8:0:0::/64");
    expect(networkOf("::1")).toBe("0:0:0:0::/64");
  });

  it("uses IPv4 addresses whole, including IPv4-mapped IPv6", () => {
    expect(networkOf("203.0.113.7")).toBe("203.0.113.7");
    expect(networkOf("::ffff:203.0.113.7")).toBe("203.0.113.7");
    expect(networkOf("0:0:0:0:0:ffff:203.0.113.7")).toBe("203.0.113.7");
    expect(networkOf("::FFFF:cb00:7107")).toBe("203.0.113.7");
  });

  it("puts anything unreadable under one shared key", () => {
    expect(networkOf("not an address")).toBe("unknown");
    expect(networkOf("")).toBe("unknown");
  });
});

describe("reading the address", () => {
  const saved = process.env.TRUST_PROXY_HEADERS;
  afterEach(() => {
    process.env.TRUST_PROXY_HEADERS = saved;
  });

  it("reads x-real-ip only when told to trust it", () => {
    const headers = new Headers({ "x-real-ip": "2001:db8:abcd:12::99" });
    process.env.TRUST_PROXY_HEADERS = "1";
    expect(networkAddress(headers)).toBe("2001:db8:abcd:12::/64");
    process.env.TRUST_PROXY_HEADERS = "";
    expect(networkAddress(headers)).toBe("unknown");
  });
});
