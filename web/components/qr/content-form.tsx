"use client";

import type { QrContent } from "@/lib/qr";
import { useText } from "../text";

export const EMPTY: { [T in QrContent["type"]]: Extract<QrContent, { type: T }> } = {
  link: { type: "link", url: "" },
  text: { type: "text", text: "" },
  wifi: { type: "wifi", ssid: "", password: "", security: "WPA", hidden: false },
  email: { type: "email", to: "", subject: "", body: "" },
  phone: { type: "phone", number: "" },
  contact: { type: "contact", name: "", phone: "", email: "", company: "", website: "" },
};

function Field({ label, ...input }: { label: string } & React.ComponentProps<"input">) {
  return (
    <label className="block">
      <span className="mb-1 block text-[15px] font-medium">{label}</span>
      <input className="field" autoComplete="off" {...input} />
    </label>
  );
}

export function ContentForm({ content, textOptions, onType, onChange }: {
  content: QrContent;
  textOptions: React.ReactNode;
  onType: (type: QrContent["type"]) => void;
  onChange: (content: QrContent) => void;
}) {
  const text = useText().qr;
  const set = (patch: object) => onChange({ ...content, ...patch } as QrContent);
  return (
    <fieldset>
      <legend className="legend">{text.content}</legend>
      <div className="mb-4 flex flex-wrap gap-2">
        {(Object.keys(EMPTY) as QrContent["type"][]).map((type) => (
          <button
            key={type}
            type="button"
            aria-pressed={content.type === type}
            onClick={() => onType(type)}
            className="chip"
          >
            {text.types[type]}
          </button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 [&>*:only-child]:col-span-full">
        {content.type === "link" && (
          <Field label={text.webAddress} type="text" inputMode="url" placeholder={text.webExample} value={content.url} onChange={(e) => set({ url: e.target.value })} />
        )}
        {content.type === "text" && (
          <label className="block">
            <span className="mb-1 block text-[15px] font-medium">{text.text}</span>
            <textarea className="field" rows={4} value={content.text} onChange={(e) => set({ text: e.target.value })} />
          </label>
        )}
        {content.type === "text" && textOptions}
        {content.type === "wifi" && (
          <>
            <Field label={text.network} value={content.ssid} onChange={(e) => set({ ssid: e.target.value })} />
            <label className="block">
              <span className="mb-1 block text-[15px] font-medium">{text.security}</span>
              <select className="field" value={content.security} onChange={(e) => set({ security: e.target.value })}>
                <option value="WPA">{text.wpa}</option>
                <option value="WEP">WEP</option>
                <option value="nopass">{text.noSecurity}</option>
              </select>
            </label>
            {content.security !== "nopass" && (
              <Field label={text.password} value={content.password} onChange={(e) => set({ password: e.target.value })} />
            )}
            <label className="flex items-center gap-2 self-end py-2.5">
              <input type="checkbox" className="size-5 accent-brand" checked={content.hidden} onChange={(e) => set({ hidden: e.target.checked })} />
              {text.hidden}
            </label>
          </>
        )}
        {content.type === "email" && (
          <>
            <Field label={text.email} type="email" value={content.to} onChange={(e) => set({ to: e.target.value })} />
            <Field label={text.subject} value={content.subject} onChange={(e) => set({ subject: e.target.value })} />
            <label className="col-span-full block">
              <span className="mb-1 block text-[15px] font-medium">{text.message}</span>
              <textarea className="field" rows={3} value={content.body} onChange={(e) => set({ body: e.target.value })} />
            </label>
          </>
        )}
        {content.type === "phone" && (
          <Field label={text.phone} type="tel" placeholder={text.phoneExample} value={content.number} onChange={(e) => set({ number: e.target.value })} />
        )}
        {content.type === "contact" && (
          <>
            <Field label={text.name} value={content.name} onChange={(e) => set({ name: e.target.value })} />
            <Field label={text.contactPhone} type="tel" value={content.phone} onChange={(e) => set({ phone: e.target.value })} />
            <Field label={text.contactEmail} type="email" value={content.email} onChange={(e) => set({ email: e.target.value })} />
            <Field label={text.company} value={content.company} onChange={(e) => set({ company: e.target.value })} />
            <Field label={text.website} value={content.website} onChange={(e) => set({ website: e.target.value })} />
          </>
        )}
      </div>
    </fieldset>
  );
}
