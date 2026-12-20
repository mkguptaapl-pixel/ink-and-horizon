"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import mammoth from "mammoth";
type ManuscriptChapter = { title: string; content: string };

function parseManuscriptChapters(source: string): ManuscriptChapter[] {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const chapters: ManuscriptChapter[] = [];
  let currentTitle = "";
  let currentLines: string[] = [];
  let sawChapter = false;
  const flush = () => {
    const content = currentLines.join("\n").trim();
    if (currentTitle && content) chapters.push({ title: currentTitle, content });
  };
  for (const line of lines) {
    const markdown = line.match(/^#{2,3}\s+(.+?)\s*#*$/);
    const plain = line.match(/^((?:chapter|अध्याय)\s+[^.]{1,100})$/i);
    const heading = markdown?.[1] || plain?.[1];
    if (heading) {
      flush();
      currentTitle = heading.trim();
      currentLines = [];
      sawChapter = true;
    } else if (!sawChapter && /^#\s+/.test(line)) {
      continue;
    } else {
      currentLines.push(line);
    }
  }
  flush();
  if (chapters.length) return chapters;
  const content = source.trim();
  return content ? [{ title: "Full manuscript", content }] : [];
}


export function InteriorStudio() {
  const [title,setTitle]=useState("Your Book Title");
  const [author,setAuthor]=useState("");
  const [manuscript,setManuscript]=useState("Chapter 1\n\nBegin with your manuscript text. Your preview updates as you write.");
  const [importStatus,setImportStatus]=useState("No manuscript file imported.");
  const [scannedPdfFile,setScannedPdfFile]=useState<File | null>(null);
  const [ocrLanguage,setOcrLanguage]=useState("eng");
  const [ocrStatus,setOcrStatus]=useState("");
  const [ocrRunning,setOcrRunning]=useState(false);
  const ocrCancelRequested=useRef(false);
  const [sourceFilename,setSourceFilename]=useState<string | null>(null);
  const [font,setFont]=useState("Georgia");
  const [size,setSize]=useState("11");
  const [trim,setTrim]=useState("5.5 × 8.5 in");
  const [language,setLanguage]=useState("en");
  const [lineSpacing,setLineSpacing]=useState("1.65");
  const [alignment,setAlignment]=useState("justify");
  const [indent,setIndent]=useState("1.3");
  const [paragraphSpacing,setParagraphSpacing]=useState("6");
  const [pageMargin,setPageMargin]=useState("0.65");
  const [draftReady,setDraftReady]=useState(false);
  const hydrationRef=useRef<HTMLElement>(null);
  const [draftStatus,setDraftStatus]=useState("Checking this browser for a saved draft…");
  const [versions,setVersions]=useState<Array<{id:string;label:string;savedAt:string;project:Record<string,unknown>}>>([]);
  const versionStorageKey="orvania:interior-versions:v1";

  const draftStorageKey="orvania:interior-draft:v1";
  useEffect(() => {
    try {
      const raw=window.localStorage.getItem(draftStorageKey);
      const savedVersions=window.localStorage.getItem(versionStorageKey);
      if(savedVersions) {
        const parsed=JSON.parse(savedVersions);
        if(Array.isArray(parsed)) {
          // Browser storage can only be read after hydration; restore the saved versions here.
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setVersions(parsed.filter(item=>item && typeof item.id==="string" && item.project && typeof item.project.manuscript==="string").slice(0,10));
        }
      }

      if(raw) {
        const saved=JSON.parse(raw) as Record<string, unknown>;
        if(saved.schemaVersion==="1.0") {
          if(typeof saved.title==="string") setTitle(saved.title);
          if(typeof saved.author==="string") setAuthor(saved.author);
          if(typeof saved.manuscript==="string") setManuscript(saved.manuscript);
          if(typeof saved.sourceFilename==="string" || saved.sourceFilename===null) setSourceFilename(saved.sourceFilename as string | null);
          if(typeof saved.font==="string") setFont(saved.font);
          if(typeof saved.size==="string") setSize(saved.size);
          if(typeof saved.trim==="string") setTrim(saved.trim);
          if(typeof saved.language==="string") setLanguage(saved.language);
          if(typeof saved.lineSpacing==="string") setLineSpacing(saved.lineSpacing);
          if(typeof saved.alignment==="string") setAlignment(saved.alignment);
          if(typeof saved.indent==="string") setIndent(saved.indent);
          if(typeof saved.paragraphSpacing==="string") setParagraphSpacing(saved.paragraphSpacing);
          if(typeof saved.pageMargin==="string") setPageMargin(saved.pageMargin);
          setDraftStatus("Restored your last local draft from this browser.");
        }
      } else {
        setDraftStatus("No saved local draft in this browser yet.");
      }
    } catch {
      setDraftStatus("Could not read the local draft. Browser storage may be unavailable.");
    } finally {
      setDraftReady(true);
      hydrationRef.current?.setAttribute("data-hydrated", "true");
    }
  }, []);
  useEffect(() => {
    if(!draftReady) return;
    try {
      const payload={schemaVersion:"1.0",savedAt:new Date().toISOString(),title,author,manuscript,sourceFilename,font,size,trim,language,lineSpacing,alignment,indent,paragraphSpacing,pageMargin};
      window.localStorage.setItem(draftStorageKey,JSON.stringify(payload));
    } catch {
      // Surface a browser-storage failure from this external-system synchronization effect.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDraftStatus("Local save unavailable. Export a copy to keep your work safe.");
    }
  },[draftReady,title,author,manuscript,sourceFilename,font,size,trim,language,lineSpacing,alignment,indent,paragraphSpacing,pageMargin]);

  function saveVersion() {
    try {
      const project={title,author,manuscript,sourceFilename,font,size,trim,language,lineSpacing,alignment,indent,paragraphSpacing,pageMargin};
      const next=[...versions,{id:Date.now().toString(),label:"Version "+(versions.length ? Number(versions[versions.length-1].label.replace("Version ",""))+1 : 1),savedAt:new Date().toISOString(),project}].slice(-10);
      window.localStorage.setItem(versionStorageKey,JSON.stringify(next));
      setVersions(next);
      setDraftStatus("Version saved locally in this browser. Keep an exported backup for safekeeping.");
    } catch {
      setDraftStatus("Could not save a version. Browser storage may be full or unavailable.");
    }
  }
  function restoreVersion(version: {project:Record<string,unknown>}) {
    const saved=version.project;
    if(typeof saved.title==="string") setTitle(saved.title);
    if(typeof saved.author==="string") setAuthor(saved.author);
    if(typeof saved.manuscript==="string") setManuscript(saved.manuscript);
    if(typeof saved.sourceFilename==="string" || saved.sourceFilename===null) setSourceFilename(saved.sourceFilename as string | null);
    if(typeof saved.font==="string") setFont(saved.font);
    if(typeof saved.size==="string") setSize(saved.size);
    if(typeof saved.trim==="string") setTrim(saved.trim);
    if(typeof saved.language==="string") setLanguage(saved.language);
    if(typeof saved.lineSpacing==="string") setLineSpacing(saved.lineSpacing);
    if(typeof saved.alignment==="string") setAlignment(saved.alignment);
    if(typeof saved.indent==="string") setIndent(saved.indent);
    if(typeof saved.paragraphSpacing==="string") setParagraphSpacing(saved.paragraphSpacing);
    if(typeof saved.pageMargin==="string") setPageMargin(saved.pageMargin);
    setDraftStatus("Restored a saved version. The current draft will autosave locally.");
  }
  function clearLocalDraft() {
    try {
      window.localStorage.removeItem(draftStorageKey);
      setDraftStatus("Local draft deleted from this browser.");
    } catch {
      setDraftStatus("Could not delete the local draft from this browser.");
    }
  }

  const words=useMemo(()=>manuscript.trim()?manuscript.trim().split(/\s+/).length:0,[manuscript]);
  const chapterContent=useMemo(()=>parseManuscriptChapters(manuscript),[manuscript]);
  const chapters=chapterContent.length;
  async function importManuscript(file?: File) {
    if (!file) return;
    setScannedPdfFile(null);
    setOcrStatus("");
    const extension = file.name.toLowerCase().split(".").pop();
    const isDocx = extension === "docx";
    const isPdf = extension === "pdf";
    const maxBytes = isPdf ? 25 * 1024 * 1024 : isDocx ? 15 * 1024 * 1024 : 5 * 1024 * 1024;
    if (!["txt", "md", "docx", "pdf", "json"].includes(extension || "") || file.size > maxBytes) {
      setImportStatus("Unsupported file or size. Choose .txt/.md/.json up to 5 MiB, .docx up to 15 MiB or selectable-text .pdf up to 25 MiB.");
      return;
    }
    try {
      let text = "";
      if (isPdf) {
        setImportStatus("Reading selectable text from PDF…");
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
        const document = await pdfjs.getDocument({
          data: new Uint8Array(await file.arrayBuffer()),
          useSystemFonts: true,
          isEvalSupported: false
        }).promise;
        const pageTexts: string[] = [];
        for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
          const page = await document.getPage(pageNumber);
          const content = await page.getTextContent();
          const lines = new Map<number, string[]>();
          for (const item of content.items) {
            if (!("str" in item) || !item.str.trim()) continue;
            const y = Math.round(item.transform[5]);
            const fragments = lines.get(y) || [];
            fragments.push(item.str.trim());
            lines.set(y, fragments);
          }
          const pageText = Array.from(lines.entries())
            .sort((a, b) => b[0] - a[0])
            .map(([, fragments]) => fragments.join(" "))
            .join("\n");
          if (pageText.trim()) pageTexts.push(pageText);
        }
        text = pageTexts.join("\n\n");
        const selectableTextIsInsufficient = document.numPages > 1 && text.trim().length < document.numPages * 15;
        if (!text.trim() || selectableTextIsInsufficient) {
          setScannedPdfFile(file);
          setOcrStatus("Scanned PDF detected. Choose OCR language and start when ready.");
          setImportStatus("No selectable text found. The original PDF remains in this browser; OCR is optional.");
          return;
        }
      } else if (extension === "json") {
        const backup = JSON.parse(await file.text());
        if (backup.format !== "orvania-interior-project" || backup.schemaVersion !== "1.0" || typeof backup.manuscript !== "string") throw new Error("Invalid ORVANIA project backup");
        const settings = backup.settings || {};
        if (typeof backup.title === "string") setTitle(backup.title);
        if (typeof backup.author === "string") setAuthor(backup.author);
        if (typeof settings.font === "string") setFont(settings.font);
        if (typeof settings.size === "string") setSize(settings.size);
        if (typeof settings.trim === "string") setTrim(settings.trim);
        if (typeof settings.language === "string") setLanguage(settings.language);
        if (typeof settings.lineSpacing === "string") setLineSpacing(settings.lineSpacing);
        if (typeof settings.alignment === "string") setAlignment(settings.alignment);
        if (typeof settings.indent === "string") setIndent(settings.indent);
        if (typeof settings.paragraphSpacing === "string") setParagraphSpacing(settings.paragraphSpacing);
        if (typeof settings.pageMargin === "string") setPageMargin(settings.pageMargin);
        text = backup.manuscript;
      } else if (isDocx) {
        const result = await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() });
        const parsed = new DOMParser().parseFromString(result.value, "text/html");
        const blocks: string[] = [];
        for (const node of Array.from(parsed.body.children)) {
          const value = node.textContent?.trim();
          if (!value) continue;
          if (/^H[1-6]$/.test(node.tagName)) blocks.push("## " + value);
          else if (node.tagName === "UL" || node.tagName === "OL") {
            for (const item of Array.from(node.querySelectorAll("li"))) {
              const itemText = item.textContent?.trim();
              if (itemText) blocks.push("- " + itemText);
            }
          } else blocks.push(value);
        }
        text = blocks.join("\n\n");
        if (result.messages.length) {
          setImportStatus("DOCX imported with " + result.messages.length + " conversion notice(s). Review formatting and chapter headings.");
        }
      } else {
        text = await file.text();
      }
      if (!text.trim()) {
        setImportStatus("The selected file contains no readable text. Check the file and try again.");
        return;
      }
      setManuscript(text);
      setSourceFilename(file.name);
      setImportStatus("Imported " + file.name + " · " + text.trim().split(/\s+/).length.toLocaleString("en-IN") + " words");
    } catch {
      setImportStatus("Could not read this file. Confirm it is a valid, unencrypted PDF, DOCX or UTF-8 text/Markdown file.");
    }
  }
  async function runPdfOcr() {
    if (!scannedPdfFile) return;
    ocrCancelRequested.current=false;
    setOcrRunning(true);
    setOcrStatus("Loading OCR engine and language data…");
    let worker: Awaited<ReturnType<typeof import("tesseract.js").createWorker>> | null = null;
    let destroyPdf: (() => Promise<void>) | null = null;
    try {
      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
      const pdfDocument = await pdfjs.getDocument({ data: new Uint8Array(await scannedPdfFile.arrayBuffer()), useSystemFonts: true, isEvalSupported: false }).promise;
      destroyPdf = () => pdfDocument.destroy();
      if (pdfDocument.numPages > 20) {
        setOcrStatus("This browser OCR mode is limited to 20 pages per run. Split the PDF and retry.");
        return;
      }
      const tesseract = await import("tesseract.js");
      const languages = ocrLanguage === "eng+hin" ? ["eng", "hin"] : [ocrLanguage];
      worker = await tesseract.createWorker(languages, 1, { logger: message => {
        if (message.status === "recognizing text") setOcrStatus("Recognising text · " + Math.round((message.progress || 0) * 100) + "%");
      } });
      const pageTexts: string[] = [];
      for (let pageNumber = 1; pageNumber <= pdfDocument.numPages; pageNumber += 1) {
        setOcrStatus("Rendering and recognising page " + pageNumber + " of " + pdfDocument.numPages + "…");
        const page = await pdfDocument.getPage(pageNumber);
        const base = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: Math.min(1.5, 1800 / Math.max(base.width, base.height)) });
        const canvas = document.createElement("canvas");
        canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height);
        const context = canvas.getContext("2d", { alpha: false });
        if (!context) throw new Error("Canvas unavailable");
        await page.render({ canvasContext: context, viewport }).promise;
        const result = await worker.recognize(canvas);
        if (result.data.text.trim()) pageTexts.push(result.data.text.trim());
        if (ocrCancelRequested.current) {
          page.cleanup(); canvas.width = 0; canvas.height = 0;
          setOcrStatus("OCR cancelled after the current page. The manuscript was not changed.");
          return;
        }
        page.cleanup(); canvas.width = 0; canvas.height = 0;
      }
      const extracted = pageTexts.join("\n\n");
      if (!extracted.trim()) { setOcrStatus("OCR found no readable text. Try a clearer scan or another language."); return; }
      setManuscript(extracted); setSourceFilename(scannedPdfFile.name);
      setImportStatus("OCR extracted text from " + scannedPdfFile.name + ". Review every page for recognition errors.");
      setScannedPdfFile(null); setOcrStatus("OCR complete. Proofread the extracted manuscript before use.");
    } catch {
      setOcrStatus("OCR could not complete. Check your connection for the optional engine/language download, then retry with a smaller or clearer PDF.");
    } finally {
      if (worker) await worker.terminate();
      if (destroyPdf) await destroyPdf();
      setOcrRunning(false);
    }
  }
  async function exportEpub() {
    if (!title.trim() || !manuscript.trim()) {
      setImportStatus("Add a book title and manuscript text before exporting EPUB.");
      return;
    }
    const zip = new (await import("jszip")).default();
    const xml = (value: string) => value.replace(/[&<>"']/g, character => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;"
    }[character] || character));
    const slug = title.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "orvania-book";
    const identifier = "urn:uuid:" + crypto.randomUUID();
    const modified = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
    const languageCode = language === "hi" ? "hi" : "en";
    const chaptersForBook = chapterContent.length ? chapterContent : [{ title: title || "Manuscript", content: manuscript }];
    const chapterFiles = chaptersForBook.map((chapter, index) => {
      const fileName = "chapter-" + (index + 1) + ".xhtml";
      const paragraphs = chapter.content.split(/\n\s*\n/).filter(Boolean).map(paragraph =>
        "<p>" + xml(paragraph).replace(/\n/g, "<br />") + "</p>"
      ).join("\n");
      const chapterXhtml = '<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE html>\n' +
        '<html xmlns="http://www.w3.org/1999/xhtml" lang="' + languageCode + '" xml:lang="' + languageCode + '">' +
        '<head><title>' + xml(chapter.title) + '</title><link rel="stylesheet" type="text/css" href="../styles/book.css" /></head>' +
        '<body><section epub:type="chapter" xmlns:epub="http://www.idpf.org/2007/ops"><h1>' +
        xml(chapter.title) + '</h1>' + paragraphs + '</section></body></html>';
      zip.file("EPUB/text/" + fileName, chapterXhtml);
      return { id: "chapter-" + (index + 1), href: "text/" + fileName, title: chapter.title };
    });
    zip.file("mimetype", "application/epub+zip", { compression: "STORE" });
    zip.file("META-INF/container.xml",
      '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles>' +
      '<rootfile full-path="EPUB/package.opf" media-type="application/oebps-package+xml" />' +
      '</rootfiles></container>'
    );
    zip.file("EPUB/styles/book.css",
      "body{font-family:serif;line-height:1.6;margin:5%;}h1{text-align:center;margin:2em 0 1.5em;}p{text-indent:1.2em;margin:0 0 0.8em;}"
    );
    const navItems = chapterFiles.map(chapter =>
      '<li><a href="' + chapter.href + '">' + xml(chapter.title) + '</a></li>'
    ).join("");
    zip.file("EPUB/nav.xhtml",
      '<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE html>\n' +
      '<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="' +
      languageCode + '" xml:lang="' + languageCode + '"><head><title>Contents</title>' +
      '<link rel="stylesheet" type="text/css" href="styles/book.css" /></head><body>' +
      '<nav epub:type="toc" id="toc"><h1>Contents</h1><ol>' + navItems + '</ol></nav></body></html>'
    );
    const manifest = [
      '<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav" />',
      '<item id="style" href="styles/book.css" media-type="text/css" />',
      ...chapterFiles.map(chapter => '<item id="' + chapter.id + '" href="' + chapter.href + '" media-type="application/xhtml+xml" />')
    ].join("");
    const spine = chapterFiles.map(chapter => '<itemref idref="' + chapter.id + '" />').join("");
    zip.file("EPUB/package.opf",
      '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="book-id" xml:lang="' +
      languageCode + '"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/">' +
      '<dc:identifier id="book-id">' + identifier + '</dc:identifier><dc:title>' + xml(title) +
      '</dc:title><dc:creator>' + xml(author || "Unknown author") + '</dc:creator><dc:language>' +
      languageCode + '</dc:language><meta property="dcterms:modified">' + modified +
      '</meta></metadata><manifest>' + manifest + '</manifest><spine>' + spine + '</spine></package>'
    );
    const blob = await zip.generateAsync({ type: "blob", mimeType: "application/epub+zip", compression: "DEFLATE" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = slug + ".epub";
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setImportStatus("EPUB 3 export created. Validate it in your target retailer's previewer before publication.");
  }
  function exportProjectBackup() {
    const slug=title.toLowerCase().trim().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"") || "orvania-book";
    const payload={
      schemaVersion:"1.0",
      format:"orvania-interior-project",
      exportedAt:new Date().toISOString(),
      title,author,manuscript,sourceFilename,
      settings:{font,size,trim,language,lineSpacing,alignment,indent,paragraphSpacing,pageMargin}
    };
    const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:"application/json"}));
    const anchor=document.createElement("a");
    anchor.href=url;
    anchor.download=`orvania-project-${slug}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  }
  function exportReaderContent() {
    const payload = {
      schemaVersion: "1.0",
      format: "orvania-reader-content",
      metadata: { title, author, language, trimSize: trim, sourceFilename },
      chapters: chapterContent.map((chapter, index) => ({
        id: `chapter-${index + 1}`,
        order: index + 1,
        title: chapter.title,
        content: chapter.content
      })),
      limitations: ["This is a structured content interchange file, not an EPUB or encrypted reader package.", "Original manuscript files are not uploaded or exposed to readers."]
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "orvania-reader-content.json";
    anchor.click();
    URL.revokeObjectURL(url);
  }
  function exportHtml(){
    const safe=(s:string)=>s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]||c));
    const body=manuscript.split(/\n\s*\n/).map(block=>"<p>"+safe(block).replace(/\n/g,"<br>")+"</p>").join("\n");
    const css=`body{max-width:38rem;margin:2rem auto;padding:${pageMargin}in;font-family:"${font}";font-size:${size}pt;line-height:${lineSpacing}}p{text-align:${alignment};text-indent:${indent}em;margin:0 0 ${paragraphSpacing}pt}`;
    const html="<!doctype html><html lang='"+language+"'><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>"+safe(title)+"</title><style>"+css+"</style></head><body><h1>"+safe(title)+"</h1><p>"+safe(author)+"</p>"+body+"</body></html>";
    const url=URL.createObjectURL(new Blob([html],{type:"text/html"}));const a=document.createElement("a");a.href=url;a.download="orvania-interior-proof.html";a.click();URL.revokeObjectURL(url);
  }
  return <main ref={hydrationRef} id="main-content" className="studio-page" data-hydrated="false">
    <div className="studio-heading"><p className="eyebrow">AUTHOR STUDIO · INTERIOR DESIGN</p><h1>Format your manuscript <em>interior.</em></h1><p>Adjust typography, page trim and manuscript text with a live reading preview.</p></div>
    <div className="studio-layout interior-layout">
      <section className="studio-panel">
        <h2>Book information</h2>
        <label>Book title<input value={title} onChange={e=>setTitle(e.target.value)}/></label>
        <label>Author<input value={author} onChange={e=>setAuthor(e.target.value)} placeholder="Author name"/></label>
        <label>Book language<select aria-label="Book language" value={language} onChange={e=>setLanguage(e.target.value)}><option value="en">English</option><option value="hi">Hindi</option></select></label>
        <label>Trim size<select value={trim} onChange={e=>setTrim(e.target.value)}><option>5 × 8 in</option><option>5.5 × 8.5 in</option><option>6 × 9 in</option></select></label>
        <section className="manuscript-structure" aria-label="Local draft status">
          <h3>Draft backup</h3>
          <p className="fine-print" role="status" data-testid="local-draft-status">{draftStatus || (draftReady ? "Draft saved locally in this browser. It is not uploaded or backed up online." : "Checking this browser for a saved draft…")}</p>
          <button className="button button-light studio-export" type="button" onClick={clearLocalDraft}>Delete local draft</button>
          <button className="button button-dark studio-export" type="button" onClick={saveVersion}>Save version now</button>
          <div className="version-history" data-testid="version-history" aria-label="Saved manuscript versions">
            <h4>Version history · {versions.length}</h4>
            {versions.length ? versions.map(version => (
              <div className="version-history-item" key={version.id}>
                <span>{version.label} · {new Date(version.savedAt).toLocaleString("en-IN")}</span>
                <button className="button button-light" type="button" aria-label={"Restore "+version.label} onClick={()=>restoreVersion(version)}>Restore</button>
              </div>
            )) : <p className="fine-print">No manual versions saved yet.</p>}
          </div>

        </section>
        <h2>Typography & layout</h2>
        <div className="two-fields"><label>Body font<select value={font} onChange={e=>setFont(e.target.value)}><option>Georgia</option><option>Times New Roman</option><option>Garamond</option><option>Palatino Linotype</option><option>Arial</option></select></label><label>Body font size<select aria-label="Body font size" value={size} onChange={e=>setSize(e.target.value)}>{["9","9.5","10","10.5","11","11.5","12","12.5","13","14"].map(v=><option key={v} value={v}>{v} pt</option>)}</select></label></div>
        <div className="two-fields"><label>Line spacing<select aria-label="Line spacing" value={lineSpacing} onChange={e=>setLineSpacing(e.target.value)}>{["1.2","1.4","1.5","1.65","1.8","2"].map(v=><option key={v} value={v}>{v}</option>)}</select></label><label>Paragraph alignment<select aria-label="Paragraph alignment" value={alignment} onChange={e=>setAlignment(e.target.value)}><option value="justify">Justified</option><option value="left">Left</option><option value="center">Center</option><option value="right">Right</option></select></label></div>
        <div className="two-fields"><label>First-line indent<select aria-label="First-line indent" value={indent} onChange={e=>setIndent(e.target.value)}><option value="0">None</option><option value="0.8">0.8 em</option><option value="1.3">1.3 em</option><option value="1.5">1.5 em</option></select></label><label>Paragraph spacing<select aria-label="Paragraph spacing" value={paragraphSpacing} onChange={e=>setParagraphSpacing(e.target.value)}><option value="0">None</option><option value="4">4 pt</option><option value="6">6 pt</option><option value="9">9 pt</option><option value="12">12 pt</option></select></label></div>
        <label>Page margins<select aria-label="Page margins" value={pageMargin} onChange={e=>setPageMargin(e.target.value)}><option value="0.5">Compact · 0.5 in</option><option value="0.65">Standard · 0.65 in</option><option value="0.75">Roomy · 0.75 in</option><option value="0.85">Wide · 0.85 in</option><option value="1">Large · 1 in</option></select></label>
        <label>Import manuscript file<input aria-label="Import manuscript file" type="file" accept=".txt,.md,.docx,.pdf,.json,text/plain,text/markdown,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/pdf,application/json" onChange={e=>importManuscript(e.target.files?.[0])}/></label>
        <p className="fine-print" data-testid="manuscript-import-status" role="status">{importStatus}</p>
        {scannedPdfFile && <section className="manuscript-structure" aria-label="Scanned PDF OCR" data-testid="ocr-panel">
          <h3>Scanned PDF · optional OCR</h3>
          <p className="fine-print">OCR runs in this browser; the PDF is not uploaded. The engine and language data download only when you start. First use requires a network connection.</p>
          <label>OCR language<select aria-label="OCR language" value={ocrLanguage} onChange={event=>setOcrLanguage(event.target.value)}><option value="eng">English</option><option value="hin">Hindi</option><option value="eng+hin">Hindi + English</option></select></label>
          <button className="button button-dark studio-export" type="button" onClick={runPdfOcr} disabled={ocrRunning}>Run OCR on scanned PDF</button>
          {ocrRunning && <button className="button studio-export" type="button" onClick={()=>{ocrCancelRequested.current=true;setOcrStatus("Cancellation requested; finishing the current page…");}}>Cancel after current page</button>}
          <p className="fine-print" role="status" data-testid="ocr-status">{ocrStatus}</p>
          <p className="fine-print">Memory-aware mode: one page at a time, reduced render scale and a 20-page limit per run. OCR accuracy depends on scan quality; proofread the result.</p>
        </section>}
        <section className="manuscript-structure" aria-label="Detected chapter structure">
          <h3>Detected chapters · {chapterContent.length}</h3>
          <ol data-testid="chapter-structure">{chapterContent.map((chapter,index)=><li key={index}>{chapter.title}</li>)}</ol>
        </section>
        <button className="button button-dark studio-export" type="button" onClick={exportProjectBackup}>Export editable project backup ↗</button>
        <button className="button button-dark studio-export" type="button" onClick={exportEpub}>Export EPUB ↗</button>
        <button className="button button-dark studio-export" type="button" onClick={exportReaderContent}>Export reader content JSON ↗</button>
        <label>Manuscript text<textarea aria-label="Manuscript text" value={manuscript} onChange={e=>setManuscript(e.target.value)} rows={16}/></label>
        <button className="button button-dark studio-export" type="button" onClick={exportHtml}>Export HTML proof ↗</button>
        <p className="fine-print">Local browser-side proof only. This is a reflowable EPUB 3 export for review, not a print-ready PDF or retailer-certified publication file. Hindi text preview depends on fonts available on the device.</p>
      </section>
      <section className="studio-preview">
        <p className="eyebrow">LIVE INTERIOR PREVIEW</p>
        <div className="studio-metrics"><div><small>WORDS</small><b>{words.toLocaleString("en-IN")}</b></div><div><small>CHAPTERS</small><b>{chapters}</b></div><div><small>TRIM</small><b>{trim}</b></div></div>
        <article className="paper-preview" lang={language} data-testid="interior-preview" data-line-spacing={lineSpacing} style={{fontFamily:font,fontSize:Number(size)*4/3+"px",lineHeight:Number(lineSpacing),textAlign:alignment as "left"|"right"|"center"|"justify",padding:`${pageMargin}in`}}><h2>{title}</h2><p className="paper-author" style={{textIndent:0,marginBottom:`${paragraphSpacing}pt`}}>{author}</p>{manuscript.split(/\n\s*\n/).filter(Boolean).map((p,i)=><p key={i} style={{textIndent:`${indent}em`,marginBottom:`${paragraphSpacing}pt`}}>{p}</p>)}</article>
      </section>
    </div>
  </main>;
}
