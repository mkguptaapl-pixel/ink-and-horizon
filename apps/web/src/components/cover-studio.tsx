"use client";

import { useEffect, useMemo, useRef, useState } from "react";

export function CoverStudio() {
  const [title, setTitle] = useState("Your Book Title");
  const [subtitle, setSubtitle] = useState("");
  const [author, setAuthor] = useState("");
  const [backCopy, setBackCopy] = useState("");
  const [artworkUrl, setArtworkUrl] = useState("");
  const [pages, setPages] = useState(300);
  const [caliper, setCaliper] = useState(0.0025);
  const [binding, setBinding] = useState(0.06);
  const [trim, setTrim] = useState("5.5 × 8.5 in");
  const [palette, setPalette] = useState("navy");
  const [artworkName, setArtworkName] = useState("");
  const hydrationRef = useRef<HTMLElement>(null);
  const spine = useMemo(() => pages % 2 === 0 && pages >= 24 && pages <= 2000 && caliper >= 0.001 && caliper <= 0.01 && binding >= 0 && binding <= 0.25 ? pages / 2 * caliper + binding : null, [pages, caliper, binding]);
  const colors = { navy: "#081828", plum: "#382c43", forest: "#344332", crimson: "#783e35" };
  useEffect(() => () => { if (artworkUrl) URL.revokeObjectURL(artworkUrl); }, [artworkUrl]);
  useEffect(() => { hydrationRef.current?.setAttribute("data-hydrated", "true"); }, []);
  function importArtwork(file?: File) {
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 8 * 1024 * 1024) {
      window.alert("Choose a PNG, JPEG or WEBP image up to 8 MiB.");
      return;
    }
    setArtworkName(file.name);
    setArtworkUrl(URL.createObjectURL(file));
  }
  function exportSettings() {
    const data = { title, subtitle, author, backCoverDescription: backCopy, artworkFilename: artworkName || null, pages, caliperPerLeafInches: caliper, bindingAllowanceInches: binding, trim, estimatedSpineInches: spine, palette, note: "Preliminary estimate only. Confirm the exact printer template and specifications before print production. Artwork itself is not embedded in this settings file." };
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = "orvania-cover-settings.json"; anchor.click(); URL.revokeObjectURL(url);
  }
  return <main ref={hydrationRef} id="main-content" className="studio-page" data-hydrated="false">
    <div className="studio-heading"><p className="eyebrow">AUTHOR STUDIO · BOOK DESIGN</p><h1>Design your book <em>cover.</em></h1><p>Set up your cover concept and estimate the paperback spine using the paper specification supplied by your printer.</p></div>
    <div className="studio-layout">
      <section className="studio-panel">
        <h2>Book details</h2>
        <label>Book title<input value={title} maxLength={100} onChange={e=>setTitle(e.target.value)} /></label>
        <label>Cover subtitle<input aria-label="Cover subtitle" value={subtitle} maxLength={140} onChange={e=>setSubtitle(e.target.value)} placeholder="Optional subtitle" /></label>
        <label>Author name<input value={author} maxLength={80} onChange={e=>setAuthor(e.target.value)} placeholder="Author name" /></label>
        <label>Back-cover description<textarea aria-label="Back-cover description" value={backCopy} maxLength={700} rows={4} onChange={e=>setBackCopy(e.target.value)} placeholder="A short description for the back cover" /></label>
        <label>Front-cover artwork<input aria-label="Front-cover artwork" type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>importArtwork(e.target.files?.[0])} /></label>
        <p className="fine-print">Artwork is previewed locally in this browser and is not uploaded. Maximum 8 MiB; PNG, JPEG or WEBP. The project JSON stores the filename, not the image.</p>
        <h2>Print specifications</h2>
        <label>Trim size<select value={trim} onChange={e=>setTrim(e.target.value)}><option>5 × 8 in</option><option>5.5 × 8.5 in</option><option>6 × 9 in</option></select></label>
        <label>Interior pages<input aria-label="Interior pages" type="number" min="24" max="2000" step="2" value={pages} onChange={e=>setPages(Number(e.target.value))}/></label>
        <label>Paper caliper per leaf (in)<input type="number" min="0.001" max="0.01" step="0.0001" value={caliper} onChange={e=>setCaliper(Number(e.target.value))}/></label>
        <label>Binding allowance (in)<input type="number" min="0" max="0.25" step="0.001" value={binding} onChange={e=>setBinding(Number(e.target.value))}/></label>
        <h2>Cover palette</h2>
        <div className="palette-row">{Object.keys(colors).map(key=><button key={key} type="button" aria-label={key+" palette"} aria-pressed={palette===key} style={{background:colors[key as keyof typeof colors]}} onClick={()=>setPalette(key)} />)}</div>
        <button className="button button-dark studio-export" type="button" onClick={exportSettings}>Export project settings ↗</button>
        <p className="fine-print">This exports editable project settings only. It is not a press-ready cover PDF or a printer-approved template.</p>
      </section>
      <section className="studio-preview">
        <p className="eyebrow">LIVE CONCEPT PREVIEW</p>
        <div className="cover-stage"><div className="cover-mock" data-testid={artworkUrl ? "cover-artwork-preview" : undefined} role={artworkUrl ? "img" : undefined} aria-label={artworkUrl ? "Selected front-cover artwork preview" : undefined} style={{position:"relative",overflow:"hidden",background:colors[palette as keyof typeof colors], backgroundImage:artworkUrl ? `linear-gradient(#08182866,#08182899),url("${artworkUrl}")` : undefined, backgroundSize:"cover", backgroundPosition:"center"}}><small style={{position:"relative",zIndex:1}}>ORVANIA EDITIONS</small><strong style={{position:"relative",zIndex:1}}>{title || "Your Book Title"}</strong><span data-testid="cover-subtitle-preview" style={{position:"relative",zIndex:1}}>{subtitle}</span><em style={{position:"relative",zIndex:1}}>{author || "Author name"}</em></div></div>
        <div className="studio-panel cover-back-preview"><p className="eyebrow">BACK-COVER COPY PREVIEW</p><p data-testid="cover-back-preview">{backCopy || "Your book description will appear here."}</p></div>
        <div className="studio-metrics"><div><small>ESTIMATED SPINE</small><b data-testid="spine-width">{spine===null?"Check print inputs":spine.toFixed(3)+" in"}</b></div><div><small>PAGE COUNT</small><b>{Number.isFinite(pages)?pages.toLocaleString("en-IN"):"—"}</b></div><div><small>TRIM SIZE</small><b>{trim}</b></div></div>
        <p className="fine-print">Estimate formula: (pages ÷ 2 × caliper per leaf) + binding allowance. Printer-specific stock, glue, hinge and template tolerances may change the final spine.</p>
      </section>
    </div>
  </main>;
}
