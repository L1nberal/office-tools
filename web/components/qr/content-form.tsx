"use client";

import type { QrContent } from "@/lib/qr";

export const EMPTY: { [T in QrContent["type"]]: Extract<QrContent, { type: T }> } = {
  link: { type: "link", url: "" },
  text: { type: "text", text: "" },
  wifi: { type: "wifi", ssid: "", password: "", security: "WPA", hidden: false },
  email: { type: "email", to: "", subject: "", body: "" },
  phone: { type: "phone", number: "" },
  contact: { type: "contact", name: "", phone: "", email: "", company: "", website: "" },
};

const LABELS: Record<QrContent["type"], string> = {
  link: "Link", text: "Text", wifi: "Wi-Fi", email: "Email", phone: "Phone", contact: "Contact",
};

function Field({ label, ...input }: { label: string } & React.ComponentProps<"input">) {
  return (
    <label className="block">
      <span className="mb-1 block text-[15px] font-medium">{label}</span>
      <input className="field" autoComplete="off" {...input} />
    </label>
  );
}

export function ContentForm({ content, onType, onChange }: {
  content: QrContent;
  onType: (type: QrContent["type"]) => void;
  onChange: (content: QrContent) => void;
}) {
  const set = (patch: object) => onChange({ ...content, ...patch } as QrContent);
  return (
    <fieldset>
      <legend className="mb-3 text-lg font-bold">Content</legend>
      <div className="mb-4 flex flex-wrap gap-2">
        {(Object.keys(LABELS) as QrContent["type"][]).map((type) => (
          <button
            key={type}
            type="button"
            aria-pressed={content.type === type}
            onClick={() => onType(type)}
            className="min-h-10 cursor-pointer rounded-full border border-line px-4 text-[15px] font-medium hover:border-ink aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-white"
          >
            {LABELS[type]}
          </button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 [&>*:only-child]:col-span-full">
        {content.type === "link" && (
          <Field label="Web address" type="text" inputMode="url" placeholder="example.com/menu" value={content.url} onChange={(e) => set({ url: e.target.value })} />
        )}
        {content.type === "text" && (
          <label className="block">
            <span className="mb-1 block text-[15px] font-medium">Text</span>
            <textarea className="field" rows={3} value={content.text} onChange={(e) => set({ text: e.target.value })} />
          </label>
        )}
        {content.type === "wifi" && (
          <>
            <Field label="Network name" value={content.ssid} onChange={(e) => set({ ssid: e.target.value })} />
            <label className="block">
              <span className="mb-1 block text-[15px] font-medium">Security</span>
              <select className="field" value={content.security} onChange={(e) => set({ security: e.target.value })}>
                <option value="WPA">WPA, WPA2 or WPA3</option>
                <option value="WEP">WEP</option>
                <option value="nopass">None</option>
              </select>
            </label>
            {content.security !== "nopass" && (
              <Field label="Password" value={content.password} onChange={(e) => set({ password: e.target.value })} />
            )}
            <label className="flex items-center gap-2 self-end py-2.5">
              <input type="checkbox" className="size-5 accent-brand" checked={content.hidden} onChange={(e) => set({ hidden: e.target.checked })} />
              Hidden network
            </label>
          </>
        )}
        {content.type === "email" && (
          <>
            <Field label="Email address" type="email" value={content.to} onChange={(e) => set({ to: e.target.value })} />
            <Field label="Subject (optional)" value={content.subject} onChange={(e) => set({ subject: e.target.value })} />
            <label className="col-span-full block">
              <span className="mb-1 block text-[15px] font-medium">Message (optional)</span>
              <textarea className="field" rows={3} value={content.body} onChange={(e) => set({ body: e.target.value })} />
            </label>
          </>
        )}
        {content.type === "phone" && (
          <Field label="Phone number" type="tel" placeholder="+1 555 010 9999" value={content.number} onChange={(e) => set({ number: e.target.value })} />
        )}
        {content.type === "contact" && (
          <>
            <Field label="Full name" value={content.name} onChange={(e) => set({ name: e.target.value })} />
            <Field label="Phone (optional)" type="tel" value={content.phone} onChange={(e) => set({ phone: e.target.value })} />
            <Field label="Email (optional)" type="email" value={content.email} onChange={(e) => set({ email: e.target.value })} />
            <Field label="Company (optional)" value={content.company} onChange={(e) => set({ company: e.target.value })} />
            <Field label="Website (optional)" value={content.website} onChange={(e) => set({ website: e.target.value })} />
          </>
        )}
      </div>
    </fieldset>
  );
}
