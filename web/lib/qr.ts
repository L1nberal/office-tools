export type QrContent =
  | { type: "link"; url: string }
  | { type: "text"; text: string }
  | { type: "wifi"; ssid: string; password: string; security: "WPA" | "WEP" | "nopass"; hidden: boolean }
  | { type: "email"; to: string; subject: string; body: string }
  | { type: "phone"; number: string }
  | { type: "contact"; name: string; phone: string; email: string; company: string; website: string };

const escapeWifi = (s: string) => s.replace(/([\\;,":])/g, "\\$1");
const escapeVcard = (s: string) => s.replace(/([\\;,])/g, "\\$1").replace(/\r?\n/g, "\\n");

/** The exact text stored in the code, or "" while the form is incomplete. */
export function buildPayload(c: QrContent): string {
  switch (c.type) {
    case "link": {
      const url = c.url.trim();
      if (!url) return "";
      return /^[a-z][a-z0-9+.-]*:/i.test(url) && !/^[^/:]+\.[^/:]+:\d/.test(url) && !/^localhost:/i.test(url)
        ? url
        : `https://${url}`;
    }
    case "text":
      return c.text.trim() ? c.text : "";
    case "wifi": {
      if (!c.ssid) return "";
      const password = c.security === "nopass" ? "" : `P:${escapeWifi(c.password)};`;
      return `WIFI:T:${c.security};S:${escapeWifi(c.ssid)};${password}${c.hidden ? "H:true;" : ""};`;
    }
    case "email": {
      if (!c.to.trim()) return "";
      const query = [
        c.subject && `subject=${encodeURIComponent(c.subject)}`,
        c.body && `body=${encodeURIComponent(c.body)}`,
      ].filter(Boolean);
      return `mailto:${c.to.trim()}${query.length ? `?${query.join("&")}` : ""}`;
    }
    case "phone": {
      const number = c.number.replace(/[^\d+*#]/g, "");
      return number ? `tel:${number}` : "";
    }
    case "contact": {
      const name = c.name.trim();
      if (!name) return "";
      const [first, ...rest] = name.split(/\s+/).reverse();
      const family = rest.length ? first : "";
      const given = rest.length ? rest.reverse().join(" ") : first;
      return [
        "BEGIN:VCARD",
        "VERSION:3.0",
        `N:${escapeVcard(family)};${escapeVcard(given)};;;`,
        `FN:${escapeVcard(name)}`,
        c.company && `ORG:${escapeVcard(c.company)}`,
        c.phone && `TEL:${c.phone.trim()}`,
        c.email && `EMAIL:${c.email.trim()}`,
        c.website && `URL:${c.website.trim()}`,
        "END:VCARD",
      ]
        .filter(Boolean)
        .join("\n");
    }
  }
}

/** The QR library keeps only one byte per character, so accents and CJK must be UTF-8 encoded first. */
export function toUtf8Binary(text: string) {
  return Array.from(new TextEncoder().encode(text), (b) => String.fromCharCode(b)).join("");
}

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string) {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}

/** Why a color choice may not scan, or null when it's fine. */
export function colorProblem(foregrounds: string[], background: string) {
  if (foregrounds.some((f) => luminance(f) >= luminance(background)))
    return "Many scanners need dark dots on a light background. Swap the colors or darken the dots.";
  if (foregrounds.some((f) => contrastRatio(f, background) < 3.5))
    return "These colors are too close together to scan reliably. Darken the dots or lighten the background.";
  return null;
}

export type DotShape = "square" | "rounded" | "extra-rounded" | "dots" | "classy" | "classy-rounded";
export type CornerShape = "square" | "extra-rounded" | "dot";
export type CenterShape = "square" | "dot";

export type QrStyle = {
  dots: DotShape;
  corners: CornerShape;
  centers: CenterShape;
  color: string;
  /** Second gradient color, or null for a single color. */
  color2: string | null;
  gradient: "linear" | "radial";
  cornerColor: string;
  background: string;
};

const style = (s: Partial<QrStyle> & { color: string }): QrStyle => ({
  dots: "square",
  corners: "square",
  centers: "square",
  color2: null,
  gradient: "linear",
  cornerColor: s.color,
  background: "#ffffff",
  ...s,
});

export const PRESETS: { name: string; style: QrStyle }[] = [
  { name: "Classic", style: style({ color: "#000000" }) },
  { name: "Soft", style: style({ color: "#1b2a41", dots: "rounded", corners: "extra-rounded", centers: "dot" }) },
  { name: "Dots", style: style({ color: "#14532d", dots: "dots", corners: "dot", centers: "dot", cornerColor: "#0a7a4b" }) },
  { name: "Ribbon", style: style({ color: "#7a1f3d", dots: "classy-rounded", corners: "extra-rounded", cornerColor: "#4a1226", background: "#fff5f3" }) },
  { name: "Ocean", style: style({ color: "#0b4f9e", color2: "#0a6e6e", dots: "extra-rounded", corners: "extra-rounded", centers: "dot", cornerColor: "#083a75" }) },
  { name: "Dusk", style: style({ color: "#5b21b6", color2: "#b01e5f", dots: "rounded", corners: "extra-rounded", cornerColor: "#3f1580" }) },
  { name: "Blueprint", style: style({ color: "#1d3fa8", dots: "classy", corners: "square", background: "#eef3ff" }) },
  { name: "Kraft", style: style({ color: "#3b2414", dots: "dots", corners: "extra-rounded", centers: "dot", gradient: "radial", background: "#f1dfc4" }) },
];
