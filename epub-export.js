(function(){
"use strict";
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c]));}
function makeUuid(){
 if(window.crypto&&typeof window.crypto.randomUUID==="function")return window.crypto.randomUUID();
 const bytes=new Uint8Array(16);
 if(window.crypto&&typeof window.crypto.getRandomValues==="function")window.crypto.getRandomValues(bytes);
 else for(let i=0;i<bytes.length;i++)bytes[i]=Math.floor(Math.random()*256);
 bytes[6]=(bytes[6]&0x0f)|0x40;
 bytes[8]=(bytes[8]&0x3f)|0x80;
 const hex=Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");
 return hex.slice(0,8)+"-"+hex.slice(8,12)+"-"+hex.slice(12,16)+"-"+hex.slice(16,20)+"-"+hex.slice(20);
}
function crc32(bytes){let crc=-1;for(const b of bytes){crc^=b;for(let k=0;k<8;k++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}return (crc^-1)>>>0;}
function zip(files){
 const enc=new TextEncoder(),local=[],central=[];let offset=0;
 for(const file of files){
  const name=enc.encode(file.name),data=enc.encode(file.data),crc=crc32(data);
  const h=new Uint8Array(30+name.length),v=new DataView(h.buffer);
  v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x0800,true);v.setUint16(8,0,true);v.setUint32(14,crc,true);v.setUint32(18,data.length,true);v.setUint32(22,data.length,true);v.setUint16(26,name.length,true);h.set(name,30);local.push(h,data);
  const c=new Uint8Array(46+name.length),cv=new DataView(c.buffer);
  cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint16(8,0x0800,true);cv.setUint16(10,0,true);cv.setUint32(16,crc,true);cv.setUint32(20,data.length,true);cv.setUint32(24,data.length,true);cv.setUint16(28,name.length,true);cv.setUint32(42,offset,true);c.set(name,46);central.push(c);offset+=h.length+data.length;
 }
 const size=central.reduce((n,x)=>n+x.length,0),end=new Uint8Array(22),v=new DataView(end.buffer);v.setUint32(0,0x06054b50,true);v.setUint16(8,files.length,true);v.setUint16(10,files.length,true);v.setUint32(12,size,true);v.setUint32(16,offset,true);
 return new Blob([...local,...central,end],{type:"application/epub+zip"});
}
window.exportOrvaniaEpub=function(){
 const $=id=>document.getElementById(id),title=$("title").value.trim(),author=$("author").value.trim(),lang=$("language").value,raw=$("manuscript").value;
 if(!title||!author||!raw.trim()){$("status").textContent="Enter a title, author and manuscript text before exporting EPUB.";return;}
 const chapters=[];let current={title:"",paragraphs:[]};
 raw.split(/\r?\n/).forEach(line=>{const s=line.trim();if(/^(?:chapter\s+\S+|अध्याय\s+[\p{L}\d०-९]+)/iu.test(s)){if(current.title||current.paragraphs.length)chapters.push(current);current={title:s,paragraphs:[]};}else if(s)current.paragraphs.push(s);});
 if(current.title||current.paragraphs.length)chapters.push(current);
 if(!chapters.length)chapters.push({title:"",paragraphs:[raw]});
 const uid="urn:uuid:"+makeUuid(),manifest=chapters.map((c,i)=>'<item id="c'+(i+1)+'" href="chapter-'+(i+1)+'.xhtml" media-type="application/xhtml+xml"/>').join(""),spine=chapters.map((c,i)=>'<itemref idref="c'+(i+1)+'"/>').join(""),toc=chapters.map((c,i)=>'<li><a href="chapter-'+(i+1)+'.xhtml">'+esc(c.title||("Section "+(i+1)))+'</a></li>').join("");
 const chapterFiles=chapters.map((c,i)=>({name:"OEBPS/chapter-"+(i+1)+".xhtml",data:'<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE html><html xmlns="http://www.w3.org/1999/xhtml" lang="'+lang+'" xml:lang="'+lang+'"><head><title>'+esc(c.title||title)+'</title><link rel="stylesheet" type="text/css" href="styles.css"/></head><body>'+(c.title?'<h1>'+esc(c.title)+'</h1>':"")+c.paragraphs.map(p=>"<p>"+esc(p)+"</p>").join("")+"</body></html>"}));
 const modified=new Date().toISOString().replace(/\.\d{3}Z$/,"Z");
 const files=[
  {name:"mimetype",data:"application/epub+zip"},
  {name:"META-INF/container.xml",data:'<?xml version="1.0" encoding="UTF-8"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/package.opf" media-type="application/oebps-package+xml"/></rootfiles></container>'},
  {name:"OEBPS/package.opf",data:'<?xml version="1.0" encoding="UTF-8"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid" xml:lang="'+lang+'"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="bookid">'+uid+'</dc:identifier><dc:title>'+esc(title)+'</dc:title><dc:creator>'+esc(author)+'</dc:creator><dc:language>'+lang+'</dc:language><meta property="dcterms:modified">'+modified+'</meta></metadata><manifest><item id="nav" href="nav.xhtml" properties="nav" media-type="application/xhtml+xml"/><item id="css" href="styles.css" media-type="text/css"/>'+manifest+'</manifest><spine>'+spine+'</spine></package>'},
  {name:"OEBPS/nav.xhtml",data:'<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE html><html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="'+lang+'" xml:lang="'+lang+'"><head><title>Contents</title></head><body><nav epub:type="toc" id="toc"><h1>Contents</h1><ol>'+toc+'</ol></nav></body></html>'},
  {name:"OEBPS/styles.css",data:"body{font-family:'Noto Serif Devanagari','Noto Sans Devanagari',Georgia,serif;line-height:1.6;margin:5%;}p{text-align:justify;text-indent:1.2em;margin:0 0 .8em;}h1{text-align:center;font-weight:normal;margin:2em 0 1.5em;}"},
  ...chapterFiles
 ];
 const blob=zip(files),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="orvania-book.epub";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 $("status").textContent="EPUB 3 package exported locally. Hindi fonts are referenced by name but not embedded; validate with your ebook retailer before publication.";
};
})();