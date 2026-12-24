import { describe, expect, it } from "vitest";
import { withExtension } from "./format";
import {
  buildPayload, colorProblem, contrastRatio, correctionFor, PRESETS, readTextPage, textPageSite, textPageUrl, toUtf8Binary,
} from "./qr";
import { checkRateLimit, clientKey, LIMIT, WINDOW_MS } from "./rate-limit";
import { TOOLS } from "./tools";

describe("rate limit", () => {
  it("blocks after the limit and recovers as the window slides", () => {
    for (let i = 0; i < LIMIT; i++) expect(checkRateLimit("a", 1000 + i).allowed).toBe(true);
    const blocked = checkRateLimit("a", 2000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBe(599);
    expect(checkRateLimit("b", 2000).allowed).toBe(true);
    expect(checkRateLimit("a", 1000 + WINDOW_MS).allowed).toBe(true);
  });
  it("ignores addresses the visitor made up", () => {
    expect(clientKey(new Headers({ "x-forwarded-for": "6.6.6.6, 1.2.3.4" }))).toBe("1.2.3.4");
  });
});

describe("QR payloads", () => {
  it("adds https to bare links only", () => {
    const link = (url: string) => buildPayload({ type: "link", url });
    expect(link(" example.com/a ")).toBe("https://example.com/a");
    expect(link("example.com:8080/a")).toBe("https://example.com:8080/a");
    expect(link("http://example.com")).toBe("http://example.com");
    expect(link("mailto:a@b.co")).toBe("mailto:a@b.co");
    expect(link("  ")).toBe("");
  });
  it("escapes Wi-Fi details", () => {
    const wifi = { type: "wifi", ssid: "Caf;é", password: 'a:b\\"c', security: "WPA", hidden: true } as const;
    expect(buildPayload(wifi)).toBe('WIFI:T:WPA;S:Caf\\;é;P:a\\:b\\\\\\"c;H:true;;');
    expect(buildPayload({ ...wifi, ssid: "X", security: "nopass", hidden: false })).toBe("WIFI:T:nopass;S:X;;");
  });
  it("builds email, phone and contact codes", () => {
    expect(buildPayload({ type: "email", to: "a@b.co", subject: "Hi & bye", body: "" })).toBe("mailto:a@b.co?subject=Hi%20%26%20bye");
    expect(buildPayload({ type: "phone", number: "+84 (90) 123-4567" })).toBe("tel:+84901234567");
    const card = buildPayload({ type: "contact", name: "Ana Maria Silva", phone: "1", email: "", company: "A; B", website: "" });
    expect(card).toContain("N:Silva;Ana Maria;;;");
    expect(card).toContain("ORG:A\\; B");
    expect(card).not.toContain("EMAIL");
    expect(buildPayload({ type: "contact", name: "Cher", phone: "", email: "", company: "", website: "" })).toContain("N:;Cher;;;");
  });
  it("carries text to its page and back", () => {
    for (const text of ["Hello", "Xin chào các bạn 🎉\n<b>dòng hai</b>", "???>>>~~~ÿ"]) {
      const url = textPageUrl("https://a.co", text);
      expect(url).toMatch(/^https:\/\/a\.co\/t#[\w-]+$/);
      expect(readTextPage(new URL(url).hash)).toBe(text);
    }
    for (const bad of ["", "#", "#%%%", "#_w"]) expect(readTextPage(bad)).toBeNull();
  });
  it("points text pages at an address phones can open", () => {
    expect(textPageSite("https://a.co", "https://preview.b.co")).toEqual({ url: "https://a.co", reachable: true });
    expect(textPageSite("http://localhost:4005", "http://localhost:4005").reachable).toBe(false);
    expect(textPageSite("http://localhost:4005", "http://192.168.1.5:4005")).toEqual({ url: "http://192.168.1.5:4005", reachable: true });
  });
  it("favors large dots for long content and recovery under a picture", () => {
    expect(correctionFor("auto", "short", false)).toBe("M");
    expect(correctionFor("auto", "ệ".repeat(40), false)).toBe("L");
    expect(correctionFor("Q", "x".repeat(200), false)).toBe("Q");
    expect(correctionFor("L", "short", true)).toBe("H");
  });
  it("encodes accents as UTF-8 bytes", () => {
    expect(toUtf8Binary("ệ")).toBe("\xe1\xbb\x87");
    expect(toUtf8Binary("abc")).toBe("abc");
  });
  it("ships presets that scan", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21);
    for (const { style: s } of PRESETS)
      expect(colorProblem([s.color, s.cornerColor, ...(s.color2 ? [s.color2] : [])], s.background)).toBeNull();
    expect(colorProblem(["#ffffff"], "#000000")).toMatch(/dark dots/);
    expect(colorProblem(["#ffcc00"], "#ffffff")).toMatch(/too close/);
  });
});

describe("tool pages", () => {
  it("have unique metadata of a sensible length", () => {
    for (const key of ["slug", "title", "description", "heading"] as const)
      expect(new Set(TOOLS.map((t) => t[key])).size).toBe(TOOLS.length);
    for (const t of TOOLS) {
      expect(`${t.title} | Office Tools`.length, t.title).toBeLessThanOrEqual(60);
      expect(t.description.length, t.slug).toBeGreaterThan(100);
      expect(t.description.length, t.slug).toBeLessThanOrEqual(160);
      expect(t.faq.length).toBeGreaterThanOrEqual(4);
    }
  });
});

it("replaces file extensions", () => {
  expect(withExtension("báo cáo.v2.docx", "pdf")).toBe("báo cáo.v2.pdf");
  expect(withExtension("README", "docx")).toBe("README.docx");
});
