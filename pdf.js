/* one recipe as an A4 PDF: pages are drawn on a canvas and saved as JPEG pages, so any character and the photo just work */
function recipePdf(r){
  var W=1240,H=1754,M=110,FONT="-apple-system, system-ui, Helvetica, Arial, sans-serif",pages=[],cv,g,y;
  function page(){
    if(cv)pages.push(cv.toDataURL("image/jpeg",.88));
    cv=document.createElement("canvas");cv.width=W;cv.height=H;g=cv.getContext("2d");
    g.fillStyle="#fff";g.fillRect(0,0,W,H);g.fillStyle="#111";g.textBaseline="top";y=M;
  }
  function text(s,size,o){
    o=o||{};var indent=o.indent||0,lh=Math.round(size*1.45),line="",lines=[];
    function font(){g.font=(o.bold?"600 ":"400 ")+size+"px "+FONT}
    font();
    String(s).replace(/\s+/g," ").trim().split(" ").forEach(function(w){
      var t=line?line+" "+w:w;
      if(line&&g.measureText(t).width>W-2*M-indent){lines.push(line);line=w}else line=t;
      while(g.measureText(line).width>W-2*M-indent){var n=line.length-1;while(n>1&&g.measureText(line.slice(0,n)).width>W-2*M-indent)n--;lines.push(line.slice(0,n));line=line.slice(n)}
    });
    lines.push(line);
    y+=o.before||0;
    if(o.keep&&y+lines.length*lh+o.keep>H-M)page();
    lines.forEach(function(l,i){
      if(y+lh>H-M)page();
      font();g.fillStyle=o.muted?"#666":"#111";
      if(i===0&&o.mark)g.fillText(o.mark,M,y);
      g.fillText(l,M+indent,y);y+=lh;
    });
    y+=o.after||0;
  }
  page();
  text(r.title,52,{bold:true,after:6});
  if(r.meta)text(r.meta,24,{muted:true,after:16});
  if(r.photo&&r.photo.naturalWidth){
    var k=Math.min((W-2*M)/r.photo.naturalWidth,620/r.photo.naturalHeight),pw=r.photo.naturalWidth*k,ph=r.photo.naturalHeight*k;
    g.drawImage(r.photo,M,y+8,pw,ph);y+=ph+32;
  }
  r.blocks.forEach(function(b){
    if(b.type==="head")text(b.text,b.level===2?34:29,{bold:true,before:22,after:8,keep:100});
    else if(b.type==="list")b.items.forEach(function(t,i){text(t,27,{indent:48,mark:b.ordered?(i+1)+".":"•",after:6})});
    else text(b.text,27,{after:12});
  });
  if(r.source)text("Source: "+r.source,21,{muted:true,before:24});
  pages.push(cv.toDataURL("image/jpeg",.88));

  /* wrap the pages in a minimal PDF */
  var parts=[],len=0,offs=[];
  function put(s){var a=typeof s==="string"?Uint8Array.from(s,function(c){return c.charCodeAt(0)&255}):s;parts.push(a);len+=a.length}
  function obj(n,dict,stream){offs[n]=len;put(n+" 0 obj\n"+dict+"\n");if(stream){put("stream\n");put(stream);put("\nendstream\n")}put("endobj\n")}
  put("%PDF-1.4\n");
  obj(1,"<</Type/Catalog/Pages 2 0 R>>");
  obj(2,"<</Type/Pages/Count "+pages.length+"/Kids["+pages.map(function(p,i){return (3+i*3)+" 0 R"}).join(" ")+"]>>");
  pages.forEach(function(url,i){
    var n=3+i*3,jpg=atob(url.split(",")[1]),draw="q 595 0 0 842 0 0 cm /Im0 Do Q";
    obj(n,"<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</XObject<</Im0 "+(n+2)+" 0 R>>>>/Contents "+(n+1)+" 0 R>>");
    obj(n+1,"<</Length "+draw.length+">>",draw);
    obj(n+2,"<</Type/XObject/Subtype/Image/Width "+W+"/Height "+H+"/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length "+jpg.length+">>",jpg);
  });
  var start=len,size=3+pages.length*3;
  put("xref\n0 "+size+"\n0000000000 65535 f \n");
  for(var n=1;n<size;n++)put(("000000000"+offs[n]).slice(-10)+" 00000 n \n");
  put("trailer\n<</Size "+size+"/Root 1 0 R>>\nstartxref\n"+start+"\n%%EOF");
  return new Blob(parts,{type:"application/pdf"});
}
