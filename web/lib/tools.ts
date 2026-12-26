import { type Locale, PATHS, type ToolSlug } from "./routes";
import { MAX_FILE_MB } from "./site";
import { VIETNAMESE } from "./tools.vi";

/** Every tool's settings and English page copy. Update CONTENT_UPDATED when any language's copy changes. */
export const CONTENT_UPDATED = "2026-12-26";

export type Format = "PDF" | "DOCX" | "MD" | "JPG" | "PNG" | "QR" | "URL";

export type Tool = {
  /** The same in every language. The page address is `path`. */
  slug: ToolSlug;
  path: string;
  /** The color of the tool's folder. Dark text goes on it. */
  color: string;
  /** Short name for navigation and cards. */
  name: string;
  /** <title>, at most 45 characters, because the site name is added after it. */
  title: string;
  /** Meta description, 100 to 160 characters. */
  description: string;
  heading: string;
  lead: string;
  card: string;
  from: Format;
  to: Format;
  steps: string[];
  sections: { heading: string; body: string[] }[];
  faq: { q: string; a: string }[];
  related: ToolSlug[];
  /** Conversion tools only. */
  convert?: {
    extensions: string[];
    accept: string;
    pick: string;
    outputExtension: string;
    working: string;
    paste?: boolean;
  };
};

export type Converter = Tool & Required<Pick<Tool, "convert">>;

/** The parts of a tool that change with the language. */
export type ToolText = Pick<Tool, "name" | "title" | "description" | "heading" | "lead" | "card" | "steps" | "sections" | "faq"> &
  Partial<Pick<NonNullable<Tool["convert"]>, "pick" | "working">>;

const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const DELETED =
  "The file is sent to our server over an encrypted connection, converted, and deleted as soon as the conversion ends. We don't keep a copy, and we don't log file names or contents.";
const LIMITS =
  `Files can be up to ${MAX_FILE_MB} MB, and you can run 20 conversions every 10 minutes. There's no account and no watermark.`;

const ENGLISH: Omit<Tool, "path">[] = [
  {
    slug: "pdf-to-word",
    color: "#ff8466",
    name: "PDF to Word",
    title: "PDF to Word Converter: Free, Editable DOCX",
    description:
      "Convert a PDF to an editable Word document online for free. Keeps headings, tables, images and layout. No sign-up and no watermark.",
    heading: "Convert PDF to Word",
    lead: "Get a DOCX you can edit, with the text, tables and images kept in place.",
    card: "Turn a PDF into a document you can edit.",
    from: "PDF",
    to: "DOCX",
    convert: {
      extensions: ["pdf"],
      accept: ".pdf,application/pdf",
      pick: "Choose a PDF",
      outputExtension: "docx",
      working: "Rebuilding your document",
    },
    steps: [
      "Choose a PDF or drop it onto the box above.",
      "Wait while the text, tables and images are rebuilt as a Word document. Long files take longer.",
      "Download the DOCX and open it in Word, Google Docs, LibreOffice or Pages.",
    ],
    sections: [
      {
        heading: "What converts well",
        body: [
          "PDFs that started life as a document convert best: reports, contracts, letters, invoices and CVs. Paragraphs come back as paragraphs, tables with visible lines come back as real tables, and pictures stay near the text they belong to.",
          "A PDF doesn't store paragraphs or tables. It stores where each character sits on the page, so any converter has to work the structure out again. That's why a simple report can look nearly identical while a magazine spread needs tidying up.",
        ],
      },
      {
        heading: "What needs a second look",
        body: [
          "Check multi-column pages, tables without borders, forms, footnotes, and anything with text over a picture. If the PDF uses a font you don't have, Word swaps in another one and lines may break in different places.",
          "Scanned pages are photographs of text, so there's nothing to turn into editable words without text recognition. This tool tells you when a file has no readable text instead of handing you an empty document.",
        ],
      },
    ],
    faq: [
      { q: "Is the Word file really editable?", a: "Yes. You get a normal DOCX with real text and tables, not a picture of each page." },
      { q: "Can I convert a scanned PDF?", a: "Not yet. Scans need text recognition (OCR). If you can select the text in your PDF viewer, this tool can convert it." },
      { q: "What about password-protected PDFs?", a: "Open the PDF with its password, save a copy without one, and convert that copy." },
      { q: "How long can the PDF be?", a: `Up to 100 pages. ${LIMITS}` },
      { q: "What happens to my file?", a: DELETED },
    ],
    related: ["word-to-pdf", "word-to-markdown", "markdown-to-word"],
  },
  {
    slug: "word-to-pdf",
    color: "#84a9ff",
    name: "Word to PDF",
    title: "Word to PDF Converter: DOCX to PDF Free",
    description:
      "Convert Word documents to PDF online for free. Keeps fonts, tables, images and links, so your file looks the same on any device. No sign-up.",
    heading: "Convert Word to PDF",
    lead: "Make a PDF that looks the same on every device, ready to send or print.",
    card: "Lock a document's layout before you send it.",
    from: "DOCX",
    to: "PDF",
    convert: {
      extensions: ["docx"],
      accept: `.docx,${DOCX_MIME}`,
      pick: "Choose a DOCX",
      outputExtension: "pdf",
      working: "Laying out your pages",
    },
    steps: [
      "Choose a .docx file or drop it onto the box above.",
      "Wait a few seconds while the pages are laid out.",
      "Download the PDF and skim it once before you send it.",
    ],
    sections: [
      {
        heading: "Why send a PDF instead of a Word file",
        body: [
          "A Word document is laid out again on every computer that opens it. A missing font or a different version of Word can push a signature line onto a new page. A PDF fixes the layout, so everyone sees the pages you checked.",
          "It's the safer choice for CVs, contracts, invoices, assignments and anything that will be printed. Keep the DOCX as well, because it's the version you'll want when something needs to change.",
        ],
      },
      {
        heading: "Fonts and layout",
        body: [
          "Documents in common Word fonts, such as Aptos, Calibri, Cambria, Arial, Times New Roman, Segoe UI, Tahoma, Verdana and Georgia, keep their line and page breaks closely, because we use free fonts with the same letter widths. The letter shapes can look slightly different.",
          "Less common fonts are replaced with a similar one unless they're embedded. To embed them in Word for Windows, open File, Options, Save, and tick “Embed fonts in the file”. Vietnamese, Chinese, Japanese and Korean text is supported.",
        ],
      },
    ],
    faq: [
      { q: "Can I convert an old .doc file?", a: "Open it in Word, Google Docs or LibreOffice first and save it as .docx. Then convert that file here." },
      { q: "Do links still work in the PDF?", a: "Yes. Web links in the document stay clickable." },
      { q: "Will tracked changes and comments show up?", a: "Accept or reject tracked changes and remove comments before converting, so nothing appears in the PDF that you didn't intend." },
      { q: "Is there a size limit?", a: LIMITS },
      { q: "What happens to my file?", a: DELETED },
    ],
    related: ["pdf-to-word", "markdown-to-word", "word-to-markdown"],
  },
  {
    slug: "markdown-to-word",
    color: "#ffc933",
    name: "Markdown to Word",
    title: "Markdown to Word Converter: MD to DOCX Free",
    description:
      "Convert Markdown to a Word document online for free. Paste text or upload an .md file and get a DOCX with real headings, tables and lists.",
    heading: "Convert Markdown to Word",
    lead: "Paste Markdown or upload a file, and get a DOCX with real Word headings, lists and tables.",
    card: "Hand your notes or README to people who use Word.",
    from: "MD",
    to: "DOCX",
    convert: {
      extensions: ["md", "markdown", "txt"],
      accept: ".md,.markdown,.txt,text/markdown,text/plain",
      pick: "Choose a Markdown file",
      outputExtension: "docx",
      working: "Building your document",
      paste: true,
    },
    steps: [
      "Paste your Markdown, or choose an .md file.",
      "Select Convert to Word.",
      "Download the DOCX. Change the look of the whole document with Word's styles.",
    ],
    sections: [
      {
        heading: "What's supported",
        body: [
          "The converter reads GitHub-flavored Markdown: headings, bold and italic, links, nested lists, task lists, tables, block quotes, footnotes and fenced code blocks. A title, author and date in a YAML block at the top become the document's title section.",
          "Headings use Word's own heading styles. That means the navigation pane works, you can insert an automatic table of contents, and changing one style restyles every heading at once.",
        ],
      },
      {
        heading: "Handy for text from AI assistants",
        body: [
          "Chat assistants often answer in Markdown, and pasting that straight into Word leaves you with stray # and ** marks. Paste it here instead and those marks become proper formatting.",
          "Pictures aren't fetched from the web or from your computer, so an image link becomes its description in the document. Add those pictures in Word afterwards.",
        ],
      },
    ],
    faq: [
      { q: "Do tables work?", a: "Yes. Markdown tables become real Word tables with borders, including column alignment." },
      { q: "Can I use my own Word template?", a: "Not here, but the document uses standard styles. In Word, open the Design tab to apply a theme, or edit the Heading styles directly." },
      { q: "Does it keep code blocks?", a: "Yes. Code stays in a fixed-width font with its spacing intact." },
      { q: "Is there a size limit?", a: LIMITS },
      { q: "What happens to my text?", a: DELETED },
    ],
    related: ["word-to-markdown", "word-to-pdf", "pdf-to-word"],
  },
  {
    slug: "word-to-markdown",
    color: "#c6acff",
    name: "Word to Markdown",
    title: "Word to Markdown Converter: DOCX to MD Free",
    description:
      "Convert Word documents to clean Markdown online for free. Turns headings, lists, tables and links into GitHub-style Markdown and keeps images.",
    heading: "Convert Word to Markdown",
    lead: "Turn a DOCX into clean, GitHub-style Markdown that you can copy or download.",
    card: "Move a document into a wiki, repo or blog.",
    from: "DOCX",
    to: "MD",
    convert: {
      extensions: ["docx"],
      accept: `.docx,${DOCX_MIME}`,
      pick: "Choose a DOCX",
      outputExtension: "md",
      working: "Writing your Markdown",
    },
    steps: [
      "Choose a .docx file or drop it onto the box above.",
      "Check the Markdown in the preview.",
      "Copy it or download the .md file. If the document has pictures, you get a ZIP with the text and an images folder.",
    ],
    sections: [
      {
        heading: "Getting clean Markdown",
        body: [
          "The converter follows Word's styles, not how text looks. A line that uses the Heading 2 style becomes ##. A line that is only large and bold becomes bold text. If headings are missing, apply heading styles in Word and convert again.",
          "Lists, links, bold, italics, footnotes and simple tables all carry over. Markdown has no way to describe page size, columns, colors or fonts, so those are left out.",
        ],
      },
      {
        heading: "Tables and images",
        body: [
          "Simple tables become Markdown tables. A table with merged cells or several paragraphs in a cell is written as HTML, which GitHub and most Markdown tools display correctly.",
          "Pictures are saved in an images folder and linked from the text. Keep that folder next to the .md file and the links keep working.",
        ],
      },
    ],
    faq: [
      { q: "Which kind of Markdown do I get?", a: "GitHub-flavored Markdown. It works in GitHub, GitLab, Obsidian, VS Code and most documentation and blogging tools." },
      { q: "Why did I get a ZIP file?", a: "Your document has pictures, and Markdown can only link to them. The ZIP holds the .md file and the pictures together." },
      { q: "Can I use it for Google Docs?", a: "Yes. In Google Docs, choose File, Download, Microsoft Word (.docx), then convert that file here." },
      { q: "Is there a size limit?", a: LIMITS },
      { q: "What happens to my file?", a: DELETED },
    ],
    related: ["markdown-to-word", "pdf-to-word", "word-to-pdf"],
  },
  {
    slug: "qr-code-generator",
    color: "#5fd6c4",
    name: "QR code generator",
    title: "QR Code Generator with Logo and Colors",
    description:
      "Create a free custom QR code with your logo, colors and dot styles. For links, Wi-Fi, contacts and more. Download PNG or SVG. Codes never expire.",
    heading: "Create a QR code in your own style",
    lead: "Pick a style, put your picture in the middle, and download a code that never expires.",
    card: "Design a code for a link, Wi-Fi or contact.",
    from: "URL",
    to: "QR",
    steps: [
      "Choose what the code should hold: a link, text, Wi-Fi login, email, phone number or contact.",
      "Put a photo or logo in the middle if you like, then choose a style and adjust the dots, corners and colors.",
      "Check that the scan test passes, then download a PNG for screens or an SVG for print.",
    ],
    sections: [
      {
        heading: "Codes that keep working",
        body: [
          "Your content is stored in the pattern itself. There's no scan limit and nothing to renew. A link code goes straight to your link, not through our site, so it works for as long as that link does.",
          "The trade-off is that a printed code can't be changed. If the address might move, point the code at a page on your own site that you can redirect later.",
        ],
      },
      {
        heading: "Making sure it scans",
        body: [
          "Keep the dots clearly darker than the background, and leave the empty margin around the code. Shorter content makes larger dots, which are easier to scan from a distance.",
          "For print, make the code at least 2 cm (0.8 in) wide for something held in the hand. As a rule of thumb, divide the scanning distance by ten: a poster read from 2 m away needs a code about 20 cm wide. Always scan a test print with two different phones.",
        ],
      },
    ],
    faq: [
      { q: "Do these QR codes expire?", a: "No. They're static codes with your content stored directly inside, so there's nothing to expire or subscribe to. A text code set to open as a page needs this site to be online, because the page shows the message." },
      { q: "Why does my phone show nothing when I scan a text code?", a: "Many phone cameras only react to things they can open, such as links, Wi-Fi logins and contacts, and ignore plain text. Choose \"Open as a page\" and the code becomes a link that shows your message. Plain text codes still work in QR scanner apps." },
      { q: "Can I use them for my business?", a: "Yes. You can use the codes you make in commercial work, on packaging and in print, at no charge." },
      { q: "Should I download PNG or SVG?", a: "Use PNG for websites, documents and social posts. Use SVG for print and signs, because it stays sharp at any size." },
      { q: "Will a picture in the middle stop the code from scanning?", a: "Usually not. Adding a picture switches on the highest error correction, which lets scanners recover the covered part. The scan test warns you if there's a problem." },
      { q: "Do you see what I put in the code?", a: "No. Codes are made in your browser, and your text, Wi-Fi password and picture are never sent to our server. When a text code opens as a page, the message is in the part of the link that browsers keep to themselves, so our server doesn't receive it either." },
    ],
    related: ["remove-background", "markdown-to-word", "word-to-pdf"],
  },
  {
    slug: "remove-background",
    color: "#ff9fcf",
    name: "Remove background",
    title: "Remove Background from Image Free: PNG",
    description:
      "Remove the background from a photo online for free. Upload a JPG, PNG or WebP and download a full-size transparent PNG. No sign-up or watermark.",
    heading: "Remove the background from an image",
    lead: "Upload a photo, choose what to keep, and get it on its own as a transparent PNG or on any color you like.",
    card: "Cut out a person or product in one step.",
    from: "JPG",
    to: "PNG",
    convert: {
      extensions: ["jpg", "jpeg", "png", "webp"],
      accept: ".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp",
      pick: "Choose an image",
      outputExtension: "png",
      working: "Scanning your photo. This usually takes 10 to 20 seconds",
    },
    steps: [
      "Choose a JPG, PNG or WebP, or drop it onto the box above.",
      "Wait up to half a minute while we scan the photo. If it shows several separate things, tap the ones you don't want.",
      "Keep it transparent or pick a background color, then download the PNG.",
    ],
    sections: [
      {
        heading: "Photos that work best",
        body: [
          "You'll get the cleanest edge when the subject is in focus, fully in the frame, and a different color or brightness from what's behind it. People, pets, products, cars and furniture all work well.",
          "Loose hair, fur, glass, smoke and strong shadows are harder. If an edge looks rough, try a photo with more light or a plainer background.",
        ],
      },
      {
        heading: "Transparent or solid color?",
        body: [
          "Choose transparent when the cutout will sit on a slide, a design or a web page. Choose white for marketplace listings and ID-style photos, since many shops ask for a plain white background.",
          "The download is always a PNG, because JPG can't store transparency. If you save the result as a JPG later, transparent areas usually turn white or black.",
        ],
      },
    ],
    faq: [
      { q: "Does it lower the quality of my photo?", a: "No. Your image keeps its size up to 25 megapixels. Larger photos are scaled down to that." },
      { q: "Can I keep only one of several things in a photo?", a: "Yes, when they don't touch. Each separate thing gets its own button, and you choose which ones stay. People or objects that touch or overlap count as one." },
      { q: "Can I use iPhone HEIC photos?", a: "Not directly. Export the photo as a JPG first. On an iPhone, Settings, Camera, Formats, Most Compatible makes new photos JPG." },
      { q: "Can I remove the background from a logo?", a: "You can try, but the tool is made for photos and may drop thin lines or separate letters. For a logo, the original vector file gives a better result." },
      { q: "Is there a size limit?", a: "Photos can be up to 50 MB, and you can run 20 conversions every 10 minutes. There's no account and no watermark." },
      { q: "What happens to my photo?", a: "Your browser sends a smaller copy to our server over an encrypted connection. The server finds the subject and deletes the copy as soon as it's done. That copy is at most 1600 pixels on its longest side." },
    ],
    related: ["qr-code-generator", "word-to-pdf", "pdf-to-word"],
  },
];

function translate(tool: Omit<Tool, "path">, { pick, working, ...text }: ToolText): Omit<Tool, "path"> {
  return { ...tool, ...text, convert: tool.convert && { ...tool.convert, ...(pick && { pick }), ...(working && { working }) } };
}

export const TOOLS: Record<Locale, Tool[]> = {
  en: ENGLISH.map((t) => ({ ...t, path: PATHS[t.slug].en })),
  vi: ENGLISH.map((t) => ({ ...translate(t, VIETNAMESE[t.slug]), path: PATHS[t.slug].vi })),
};

export const isConverter = (tool: Tool): tool is Converter => Boolean(tool.convert);

export const convertersIn = (locale: Locale) => TOOLS[locale].filter(isConverter);

export const getTool = (slug: ToolSlug, locale: Locale) => TOOLS[locale].find((t) => t.slug === slug)!;

/** Finds a converter by the last part of its address, such as "chuyen-pdf-sang-word". */
export function converterAt(segment: string, locale: Locale) {
  const tool = convertersIn(locale).find((t) => segmentOf(t) === segment);
  if (!tool) throw new Error(`Unknown tool: ${segment}`);
  return tool;
}

export const segmentOf = (tool: Tool) => tool.path.split("/").pop()!;
