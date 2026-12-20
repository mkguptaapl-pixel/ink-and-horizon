"use client";

import { useMemo, useState } from "react";

export function InteriorStudio() {
  const [title,setTitle]=useState("Your Book Title");
  const [author,setAuthor]=useState("");
  const [manuscript,setManuscript]=useState("Chapter 1\n\nBegin with your manuscript text. Your preview updates as you write.");
  const [font,setFont]=useState("Georgia");
  const [size,setSize]=useState("11");
  const [trim,setTrim]=useState("5.5 × 8.5 in");
  const words=useMemo(()=>manuscript.trim()?manuscript.trim().split(/\s+/).length:0,[manuscript]);
  const chapters=useMemo(()=> (manuscript.match(/^(chapter\s+\d+|अध्याय\s*\d+)/gim)||[]).length,[manuscript]);
  function exportHtml(){
    const safe=(s:string)=>s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]||c));
    const body=manuscript.split(/\n\s*\n/).map(block=>"<p>"+safe(block).replace(/\n/g,"<br>")+"</p>").join("\n");
    const html="<!doctype html><html lang='en'><head><meta charset='utf-8'><title>"+safe(title)+"</title><style>body{max-width:38rem;margin:3rem auto;font-family:"+font+";font-size:"+size+"pt;line-height:1.55}p{text-align:justify;text-indent:1.2em}</style></head><body><h1>"+safe(title)+"</h1><p>"+safe(author)+"</p>"+body+"</body></html>";
    const url=URL.createObjectURL(new Blob([html],{type:"text/html"}));const a=document.createElement("a");a.href=url;a.download="orvania-interior-proof.html";a.click();URL.revokeObjectURL(url);
  }
  return <main id="main-content" className="studio-page">
    <div className="studio-heading"><p className="eyebrow">AUTHOR STUDIO · INTERIOR DESIGN</p><h1>Format your manuscript <em>interior.</em></h1><p>Adjust typography, page trim and manuscript text with a live reading preview.</p></div>
    <div className="studio-layout interior-layout">
      <section className="studio-panel">
        <h2>Book information</h2>
        <label>Book title<input value={title} onChange={e=>setTitle(e.target.value)}/></label>
        <label>Author<input value={author} onChange={e=>setAuthor(e.target.value)} placeholder="Author name"/></label>
        <label>Trim size<select value={trim} onChange={e=>setTrim(e.target.value)}><option>5 × 8 in</option><option>5.5 × 8.5 in</option><option>6 × 9 in</option></select></label>
        <div className="two-fields"><label>Body font<select value={font} onChange={e=>setFont(e.target.value)}><option>Georgia</option><option>Times New Roman</option><option>Garamond</option><option>Palatino Linotype</option><option>Arial</option></select></label><label>Body font size<select aria-label="Body font size" value={size} onChange={e=>setSize(e.target.value)}>{["9","9.5","10","10.5","11","11.5","12","12.5","13","14"].map(v=><option key={v} value={v}>{v} pt</option>)}</select></label></div>
        <label>Manuscript text<textarea aria-label="Manuscript text" value={manuscript} onChange={e=>setManuscript(e.target.value)} rows={16}/></label>
        <button className="button button-dark studio-export" type="button" onClick={exportHtml}>Export HTML proof ↗</button>
        <p className="fine-print">Local browser-side proof only. This is not a press-ready PDF or retailer-validated EPUB.</p>
      </section>
      <section className="studio-preview">
        <p className="eyebrow">LIVE INTERIOR PREVIEW</p>
        <div className="studio-metrics"><div><small>WORDS</small><b>{words.toLocaleString("en-IN")}</b></div><div><small>CHAPTERS</small><b>{chapters}</b></div><div><small>TRIM</small><b>{trim}</b></div></div>
        <article className="paper-preview" data-testid="interior-preview" style={{fontFamily:font,fontSize:Number(size)*4/3+"px"}}><h2>{title}</h2><p className="paper-author">{author}</p>{manuscript.split(/\n\s*\n/).filter(Boolean).map((p,i)=><p key={i}>{p}</p>)}</article>
      </section>
    </div>
  </main>;
}
