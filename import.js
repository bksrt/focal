// Documents are parsed locally. Never attach imported markup to the page.
async function readDocument(file) {
  if (file.size > 40 * 1024 ** 2) throw Error("Choose a file under 40 MB.");
  const type = file.name.split(".").pop().toLowerCase();
  if (["txt", "md", "markdown", "csv", "log"].includes(type)) return file.text();
  if (type === "pdf") return readPDF(file);
  if (type === "html" || type === "htm") return htmlText(await file.text());
  if (type === "docx" || type === "epub") return readBook(file, type);
  throw Error("Unsupported file. Try a PDF, TXT, DOCX, EPUB, Markdown or HTML file.");
}

async function readPDF(file) {
  if (location.protocol === "file:")
    throw Error("For PDFs, open Focal on GitHub Pages or a local web server.");
  const pdf = await import("./vendor/pdf.js");
  pdf.GlobalWorkerOptions.workerSrc = new URL("./vendor/pdf.worker.js", document.baseURI).href;
  const task = pdf.getDocument({
    data: await file.arrayBuffer(),
    isEvalSupported: false,
    useSystemFonts: true,
  });
  try {
    const doc = await task.promise;
    const pages = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const { items } = await page.getTextContent();
      const lines = [];
      let line = "";
      for (const item of items) {
        if (item.str == null) continue;
        line += item.str;
        if (item.hasEOL) {
          lines.push(line.trim());
          line = "";
        }
      }
      lines.push(line);
      pages.push(lines.join("\n").replace(/(\p{L})-\n(?=\p{Ll})/gu, "$1"));
      page.cleanup();
    }
    const text = pages.join("\n");
    if (!text.trim()) throw Error("No selectable text in this PDF. Scanned pages need OCR first.");
    return text;
  } catch (error) {
    if (error.name === "PasswordException") throw Error("Use an unlocked PDF.");
    throw error;
  } finally {
    await task.destroy();
  }
}

function htmlText(source) {
  const template = document.createElement("template");
  template.innerHTML = source;
  const fragment = template.content;
  fragment
    .querySelectorAll("head,style,script,noscript,svg,nav,title,iframe")
    .forEach((node) => node.remove());
  fragment
    .querySelectorAll("br,p,div,li,section,h1,h2,h3,h4,h5,h6,td,tr,blockquote,article")
    .forEach((node) => node.after(" "));
  return fragment.textContent;
}

async function readBook(file, type) {
  let total = 0;
  const files = fflate.unzipSync(new Uint8Array(await file.arrayBuffer()), {
    filter(entry) {
      if (
        type === "docx"
          ? entry.name !== "word/document.xml"
          : !/\.(xml|opf|x?html?)$/i.test(entry.name)
      )
        return false;
      total += entry.originalSize;
      if (total > 32 * 1024 ** 2) throw Error("Book text is too large. Try one chapter at a time.");
      return true;
    },
  });
  const decode = (path) => (files[path] ? fflate.strFromU8(files[path]) : "");
  const xml = (path) => new DOMParser().parseFromString(decode(path), "application/xml");
  if (type === "docx") {
    const doc = xml("word/document.xml");
    return Array.from(doc.getElementsByTagNameNS("*", "p"), (p) =>
      Array.from(p.getElementsByTagNameNS("*", "t"), (t) => t.textContent).join(""),
    ).join("\n");
  }
  const path = xml("META-INF/container.xml").querySelector("rootfile")?.getAttribute("full-path");
  if (!path) throw Error("Missing EPUB contents. Try an unprotected EPUB.");
  const book = xml(path);
  const paths = new Map();
  for (const item of book.querySelectorAll("manifest item")) {
    const url = new URL(item.getAttribute("href"), new URL(path, "https://book.invalid/"));
    paths.set(item.id, decodeURIComponent(url.pathname.slice(1)));
  }
  return Array.from(book.querySelectorAll("spine itemref"), (node) =>
    htmlText(decode(paths.get(node.getAttribute("idref")))),
  ).join("\n");
}
