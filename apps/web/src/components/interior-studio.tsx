"use client";

import { useMemo, useState } from "react";

export function InteriorStudio() {
  const [title,setTitle]=useState("Your Book Title");
  const [author,setAuthor]=useState("");
  const [manuscript,setManuscript]=useState("Chapter 1\n\nBegin with your manuscript text. Your preview updates as you write.");
  const [importStatus,setImportStatus]=useState("No manuscript file imported.");
  const [font,setFont]=useState("Georgia");
  const [size,setSize]=useState("11");
  const [trim,setTrim]=useState("5.5 × 8.5 in");
  const [language,setLanguage]=useState("en");
  const [lineSpacing,setLineSpacing]=useState("1.65");
  const [alignment,setAlignment]=useState("justify");
  const [indent,setIndent]=useState("1.3");
  const [paragraphSpacing,setParagraphSpacing]=useState("6");
  const [pageMargin,setPageMargin]=useState("0.65");
  const words=useMemo(()=>manuscript.trim()?manuscript.trim().split(/\s+/).length:0,[manuscript]);
  const chapters=useMemo(()=> (manuscript.match(/^(chapter\s+\d+|अध्याय\s*\d+)/gim)||[]).length,[manuscript]);
  async function importManuscript(file?: File) {
    if (!file) return;
    const extension = file.name.toLowerCase().split(".").pop();
    if (!["txt", "md"].includes(extension || "") || file.size > 5 * 1024 * 1024) {
      setImportStatus("Unsupported file. Choose a .txt or .md file up to 5 MiB. DOCX/PDF import is not enabled in this preview.");
      return;
    }
    try {
      const text = await file.text();
      if (!text.trim()) {
        setImportStatus("The selected file is empty. Choose a manuscript containing text.");
        return;
      }
      setManuscript(text);
      setImportStatus(`Imported ${file.name} · ${text.trim().split(/\\s+/).length.toLocaleString("en-IN")} words`);
    } catch {
      setImportStatus("Could not read this file. Please try a UTF-8 text or Markdown file.");
    }
  }
  function exportHtml(){
    const safe=(s:string)=>s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]||c));
    const body=manuscript.split(/\n\s*\n/).map(block=>"<p>"+safe(block).replace(/\n/g,"<br>")+"</p>").join("\n");
    const css=`body{max-width:38rem;margin:2rem auto;padding:${pageMargin}in;font-family:"${font}";font-size:${size}pt;line-height:${lineSpacing}}p{text-align:${alignment};text-indent:${indent}em;margin:0 0 ${paragraphSpacing}pt}`;
    const html="<!doctype html><html lang='"+language+"'><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>"+safe(title)+"</title><style>"+css+"</style></head><body><h1>"+safe(title)+"</h1><p>"+safe(author)+"</p>"+body+"</body></html>";
    const url=URL.createObjectURL(new Blob([html],{type:"text/html"}));const a=document.createElement("a");a.href=url;a.download="orvania-interior-proof.html";a.click();URL.revokeObjectURL(url);
  }
  return <main id="main-content" className="studio-page">
    <div className="studio-heading"><p className="eyebrow">AUTHOR STUDIO · INTERIOR DESIGN</p><h1>Format your manuscript <em>interior.</em></h1><p>Adjust typography, page trim and manuscript text with a live reading preview.</p></div>
    <div className="studio-layout interior-layout">
      <section className="studio-panel">
        <h2>Book information</h2>
        <label>Book title<input value={title} onChange={e=>setTitle(e.target.value)}/></label>
        <label>Author<input value={author} onChange={e=>setAuthor(e.target.value)} placeholder="Author name"/></label>
        <label>Book language<select aria-label="Book language" value={language} onChange={e=>setLanguage(e.target.value)}><option value="en">English</option><option value="hi">Hindi</option></select></label>
        <label>Trim size<select value={trim} onChange={e=>setTrim(e.target.value)}><option>5 × 8 in</option><option>5.5 × 8.5 in</option><option>6 × 9 in</option></select></label>
        <h2>Typography & layout</h2>
        <div className="two-fields"><label>Body font<select value={font} onChange={e=>setFont(e.target.value)}><option>Georgia</option><option>Times New Roman</option><option>Garamond</option><option>Palatino Linotype</option><option>Arial</option></select></label><label>Body font size<select aria-label="Body font size" value={size} onChange={e=>setSize(e.target.value)}>{["9","9.5","10","10.5","11","11.5","12","12.5","13","14"].map(v=><option key={v} value={v}>{v} pt</option>)}</select></label></div>
        <div className="two-fields"><label>Line spacing<select aria-label="Line spacing" value={lineSpacing} onChange={e=>setLineSpacing(e.target.value)}>{["1.2","1.4","1.5","1.65","1.8","2"].map(v=><option key={v} value={v}>{v}</option>)}</select></label><label>Paragraph alignment<select aria-label="Paragraph alignment" value={alignment} onChange={e=>setAlignment(e.target.value)}><option value="justify">Justified</option><option value="left">Left</option><option value="center">Center</option><option value="right">Right</option></select></label></div>
        <div className="two-fields"><label>First-line indent<select aria-label="First-line indent" value={indent} onChange={e=>setIndent(e.target.value)}><option value="0">None</option><option value="0.8">0.8 em</option><option value="1.3">1.3 em</option><option value="1.5">1.5 em</option></select></label><label>Paragraph spacing<select aria-label="Paragraph spacing" value={paragraphSpacing} onChange={e=>setParagraphSpacing(e.target.value)}><option value="0">None</option><option value="4">4 pt</option><option value="6">6 pt</option><option value="9">9 pt</option><option value="12">12 pt</option></select></label></div>
        <label>Page margins<select aria-label="Page margins" value={pageMargin} onChange={e=>setPageMargin(e.target.value)}><option value="0.5">Compact · 0.5 in</option><option value="0.65">Standard · 0.65 in</option><option value="0.75">Roomy · 0.75 in</option><option value="0.85">Wide · 0.85 in</option><option value="1">Large · 1 in</option></select></label>
        <label>Import manuscript file<input aria-label="Import manuscript file" type="file" accept=".txt,.md,text/plain,text/markdown" onChange={e=>importManuscript(e.target.files?.[0])}/></label>
        <p className="fine-print" data-testid="manuscript-import-status" role="status">{importStatus}</p>
        <label>Manuscript text<textarea aria-label="Manuscript text" value={manuscript} onChange={e=>setManuscript(e.target.value)} rows={16}/></label>
        <button className="button button-dark studio-export" type="button" onClick={exportHtml}>Export HTML proof ↗</button>
        <p className="fine-print">Local browser-side proof only. This is not a press-ready PDF or retailer-validated EPUB. Hindi text preview depends on fonts available on the device.</p>
      </section>
      <section className="studio-preview">
        <p className="eyebrow">LIVE INTERIOR PREVIEW</p>
        <div className="studio-metrics"><div><small>WORDS</small><b>{words.toLocaleString("en-IN")}</b></div><div><small>CHAPTERS</small><b>{chapters}</b></div><div><small>TRIM</small><b>{trim}</b></div></div>
        <article className="paper-preview" lang={language} data-testid="interior-preview" style={{fontFamily:font,fontSize:Number(size)*4/3+"px",lineHeight:Number(lineSpacing),textAlign:alignment as "left"|"right"|"center"|"justify",padding:`${pageMargin}in`}}><h2>{title}</h2><p className="paper-author" style={{textIndent:0,marginBottom:`${paragraphSpacing}pt`}}>{author}</p>{manuscript.split(/\n\s*\n/).filter(Boolean).map((p,i)=><p key={i} style={{textIndent:`${indent}em`,marginBottom:`${paragraphSpacing}pt`}}>{p}</p>)}</article>
      </section>
    </div>
  </main>;
}
