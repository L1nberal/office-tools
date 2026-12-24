"use client";

export function MarkdownInput({ draft, onDraft, onConvert }: {
  draft: string;
  onDraft: (text: string) => void;
  onConvert: (file: File) => void;
}) {
  return (
    <form
      className="mb-4 rounded-2xl border border-line bg-white p-4 sm:p-6"
      onSubmit={(e) => {
        e.preventDefault();
        const title = draft.match(/^#\s+(.+)$/m)?.[1].replace(/[^\p{L}\p{N} _-]/gu, "").trim().slice(0, 60);
        onConvert(new File([draft], `${title || "document"}.md`, { type: "text/markdown" }));
      }}
    >
      <label htmlFor="markdown" className="font-semibold">Paste Markdown</label>
      <textarea
        id="markdown"
        value={draft}
        onChange={(e) => onDraft(e.target.value)}
        rows={9}
        spellCheck={false}
        placeholder={"# Meeting notes\n\n- **Decision:** launch in March\n- [ ] Book the venue"}
        className="field mt-2 resize-y font-mono text-[15px]"
      />
      <button type="submit" className="btn-main mt-3" disabled={!draft.trim()}>Convert to Word</button>
    </form>
  );
}
