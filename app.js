(function(){
var $=function(id){return document.getElementById(id)};
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
var thumbs={},items=[],tag=null,factor=1,cur=null,lock=null,urls=[];

/* scale the quantity at the start of an ingredient line: 2, 1.5, 1/2, 1 1/2, ½, 2-3 */
var FR={"¼":.25,"½":.5,"¾":.75,"⅓":1/3,"⅔":2/3};
var NUM="(?:\\d+\\s+\\d+\\/\\d+|\\d+\\/\\d+|\\d+(?:\\.\\d+)?(?:\\s?[¼½¾⅓⅔])?|[¼½¾⅓⅔])";
var LEAD=new RegExp("^("+NUM+")(\\s?[-–]\\s?("+NUM+"))?");
function val(s){
  return s.trim().split(/\s+|(?=[¼½¾⅓⅔])/).reduce(function(a,p){
    if(FR[p])return a+FR[p];var f=p.split("/");return a+(f[1]?f[0]/f[1]:+p);
  },0);
}
function nice(n){return String(Math.round(n*100)/100)}
function scale(text){
  if(factor===1)return text;
  return text.replace(LEAD,function(m,a,range,b){return nice(val(a)*factor)+(b?"–"+nice(val(b)*factor):"")});
}

function thumb(k){return thumbs[k]||(thumbs[k]=BOOK.blob(k).then(function(b){return b?URL.createObjectURL(b):""}))}
function fill(el){el.querySelectorAll("img[data-img]").forEach(function(i){thumb(i.dataset.img).then(function(u){if(u)i.src=u})})}
var BOOKS='<svg viewBox="0 0 48 48" width="44" height="44" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" aria-hidden="true"><path d="M7 12h8v26H7zM15 18h9v20h-9zM24 9h8v29h-8zM32 14l7-1 4 25-7 1z"/></svg>';
function renderList(){
  var toks=$("q").value.toLowerCase().split(/\s+/).filter(Boolean);
  var rows=items.filter(function(it){
    if(tag&&it.tags.indexOf(tag)<0)return false;
    var hay=(it.t+" "+it.tags.join(" ")+" "+it.b).toLowerCase();
    return toks.every(function(t){return (hay+" "+(it.summary+" "+it.source).toLowerCase()).indexOf(t)>-1});
  }).sort(function(a,b){return a.t.localeCompare(b.t)});
  $("list").innerHTML=rows.length?rows.map(function(it){
    var meta=[it.time,it.tags.join(", "),it.source.replace(/^https?:\/\/(www\.)?/,"").split("/")[0]].filter(Boolean).join("  |  ");
    return '<button type="button" class="row card" data-id="'+esc(it.id)+'"'+(cur===it?' aria-current="true"':"")+'>'
      +'<span class="pic">'+(it.img?'<img alt="" data-img="'+esc(it.img)+'">':BOOKS)+'</span><span class="txt"><span class="t">'+esc(it.t)+'</span>'
      +'<span class="m">'+esc(meta)+'</span><span class="s">'+esc(it.summary)+'</span></span></button>';
  }).join(""):'<div class="empty">Nothing here.</div>';
  fill($("list"));
  $("count").textContent=rows.length+(rows.length===1?" recipe":" recipes");
  var all={};items.forEach(function(it){it.tags.forEach(function(t){all[t]=1})});
  $("tags").innerHTML=Object.keys(all).sort().map(function(t){return '<button type="button" class="chip" data-tag="'+esc(t)+'" aria-pressed="'+(tag===t)+'">'+esc(t)+'</button>'}).join("");
}

function icon(id,label,path,extra){
  return '<button type="button" class="btn ic'+(extra||"")+'" id="'+id+'" aria-label="'+label+'" title="'+label+'"'+(id==="wake"?' aria-pressed="'+!!lock+'"':"")+'>'
    +'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg></button>';
}
var SUN="M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19";
var CART="M3 4h2.5l2.2 11h10.6l2-8H6.5M9.5 19.5h.01M17 19.5h.01";
var SHARE="M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2";
var ASK="M4 5h16v11H11l-5 4v-4H4zM12 7.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z";
/* a pointer to this recipe's file, to paste into Claude */
function ask(){
  var path=/^recipes\/.*\.md$/.test(cur.id)?cur.id:"recipes/"+cur.id.replace(/\.md$/,"")+".md";
  var text="Recipe \""+cur.t+"\" (SpaceagencyArchitects/recipes, "+path+"): ";
  navigator.clipboard.writeText(text).then(function(){$("msg").textContent="Copied. Paste into Claude."},function(){$("msg").textContent="Copy was blocked."});
}
function show(it){
  cur=it;
  var meta=[it.time,it.serves?"Serves "+nice(parseFloat(it.serves)*factor||0):""].filter(Boolean).join(" · ");
  $("main").innerHTML='<article class="note"><a class="btn back" href="#">← Recipes</a>'+(it.img?'<img class="hero" alt="" data-img="'+esc(it.img)+'">':"")+'<h1 class="title">'+esc(it.t)+'</h1>'
   +'<div class="kicker">'+esc(meta)+'</div>'
   +'<div class="tools">'+[.5,1,2].map(function(f){return '<button type="button" class="btn" data-f="'+f+'" aria-pressed="'+(f===factor)+'">'+(f===.5?"½":f)+'×</button>'}).join("")
   +('wakeLock' in navigator?icon("wake","Keep screen on",SUN):"")
   +icon("shop","Copy shopping list",CART)+icon("share","Share as PDF",SHARE)+icon("ask","Copy for Claude",ASK)+'<span class="msg" id="msg" role="status"></span></div>'
   +'<div class="body" id="body"></div>'
   +(it.source?'<p class="path">Source: '+esc(it.source)+'</p>':"")+'</article>';
  fill($("main"));
  var frag=DOMPurify.sanitize(marked.parse(it.b,{gfm:true}),{RETURN_DOM_FRAGMENT:true,FORBID_TAGS:["style","form","input","button","iframe","video","audio","source"],FORBID_ATTR:["style","id","srcset","data-img","data-id","data-tag","data-f"],ALLOW_UNKNOWN_PROTOCOLS:true});
  urls.forEach(URL.revokeObjectURL);urls=[];
  frag.querySelectorAll("img").forEach(function(img){
    var src=img.getAttribute("src")||"";
    if(src.indexOf("images:")!==0){img.remove();return}
    img.removeAttribute("src");
    BOOK.blob(src.slice(7)).then(function(b){if(b){var u=URL.createObjectURL(b);urls.push(u);img.src=u}});
  });
  frag.querySelectorAll("a[href]").forEach(function(a){
    if(/^https?:/i.test(a.getAttribute("href"))){a.target="_blank";a.rel="noopener noreferrer"}else a.removeAttribute("href");
  });
  var section="";
  Array.prototype.forEach.call(frag.children,function(el){
    if(el.tagName==="H2"){section=el.textContent.trim().toLowerCase();return}
    if(el.tagName!=="UL"&&el.tagName!=="OL")return;
    if(section!=="ingredients"&&section!=="method")return;
    el.classList.add("tick");
    if(section==="ingredients")el.querySelectorAll("li").forEach(function(li){li.textContent=scale(li.textContent);li.classList.add("ing")});
  });
  $("body").appendChild(frag);
  $("app").classList.add("reading");
  loadPhoto(it);
  renderList();
}

/* copied as a real list (HTML) with plain lines as fallback, so Reminders makes one item each; ticked ones are left out */
function shop(){
  var items=Array.prototype.map.call(document.querySelectorAll("li.ing:not(.done)"),function(li){return li.textContent.trim()});
  var text=items.join("\n");
  var html="<ul>"+items.map(function(t){return "<li>"+t.replace(/&/g,"&amp;").replace(/</g,"&lt;")+"</li>"}).join("")+"</ul>";
  var done=function(){$("msg").textContent="Copied. Paste into Reminders."},fail=function(){$("msg").textContent="Copy was blocked."};
  var plain=function(){navigator.clipboard.writeText(text).then(done,fail)};
  if(!window.ClipboardItem)return plain();
  navigator.clipboard.write([new ClipboardItem({
    "text/html":new Blob([html],{type:"text/html"}),
    "text/plain":new Blob([text],{type:"text/plain"})
  })]).then(done,plain);
}
/* the recipe as it is on screen (scale included), shared as a PDF; the photo is loaded ahead so the share sheet opens on the tap */
var photo=null;
function loadPhoto(it){
  photo=null;if(!it.img)return;
  thumb(it.img).then(function(u){if(u&&cur===it){var i=new Image();i.onload=function(){if(cur===it)photo=i};i.src=u}});
}
function share(){
  var blocks=[];
  Array.prototype.forEach.call($("body").children,function(el){
    if(/^H[1-6]$/.test(el.tagName))blocks.push({type:"head",level:+el.tagName[1],text:el.textContent});
    else if(el.tagName==="UL"||el.tagName==="OL")blocks.push({type:"list",ordered:el.tagName==="OL",items:Array.prototype.map.call(el.children,function(li){return li.textContent})});
    else if(el.textContent.trim())blocks.push({type:"text",text:el.textContent});
  });
  var meta=[cur.time,cur.serves?"Serves "+nice(parseFloat(cur.serves)*factor||0):""].filter(Boolean).join(" · ");
  var blob=recipePdf({title:cur.t,meta:meta,photo:photo,blocks:blocks,source:cur.source});
  var name=(cur.t.replace(/[^\p{L}\p{N} ._-]+/gu,"").trim()||"Recipe")+".pdf";
  var save=function(){var a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;a.click();$("msg").textContent="PDF saved."};
  var file=new File([blob],name,{type:"application/pdf"});
  if(!navigator.canShare||!navigator.canShare({files:[file]}))return save();
  navigator.share({files:[file]}).catch(function(e){if(e.name!=="AbortError")save()});
}
function wake(){
  if(lock){lock.release();lock=null;$("wake").setAttribute("aria-pressed","false");return}
  navigator.wakeLock.request("screen").then(function(l){
    lock=l;$("wake").setAttribute("aria-pressed","true");
    l.addEventListener("release",function(){lock=null;var w=$("wake");if(w)w.setAttribute("aria-pressed","false")});
  },function(){$("msg").textContent="Couldn't keep the screen on."});
}

function route(){
  var id="";try{id=decodeURIComponent(location.hash.slice(1))}catch(e){}
  var it=items.find(function(x){return x.id===id});
  if(it){if(it!==cur)factor=1;show(it);$("main").scrollTop=0;return}
  cur=null;$("app").classList.remove("reading");$("main").innerHTML='<div class="note"><p class="msg">Pick a recipe.</p></div>';renderList();
}

document.addEventListener("click",function(e){
  var t=e.target.closest("button,li,a");if(!t)return;
  if(t.matches(".row"))location.hash=encodeURIComponent(t.dataset.id);
  else if(t.dataset.tag){tag=tag===t.dataset.tag?null:t.dataset.tag;renderList()}
  else if(t.dataset.f){
    var ticked=Array.prototype.map.call(document.querySelectorAll(".tick li"),function(li){return li.classList.contains("done")});
    factor=+t.dataset.f;show(cur);
    document.querySelectorAll(".tick li").forEach(function(li,i){li.classList.toggle("done",!!ticked[i])});
  }
  else if(t.id==="shop")shop();
  else if(t.id==="share")share();
  else if(t.id==="ask")ask();
  else if(t.id==="wake")wake();
  else if(t.tagName==="LI"&&t.closest(".tick"))t.classList.toggle("done");
});
$("q").addEventListener("input",renderList);
window.addEventListener("hashchange",route);

function use(snap){items=snap?snap.items:[];cur=null;route()}
function screen(signedIn){$("setup").hidden=signedIn;$("app").hidden=!signedIn}
function notice(m){$("notice").textContent=m||"";$("notice").hidden=!m}
function update(){
  notice("");
  return BOOK.sync(function(m){$("status").textContent=m;$("setupMsg").textContent=m}).then(function(r){
    $("status").textContent=r.snap.date;screen(true);if(r.changed||!items.length)use(r.snap);
  }).catch(function(err){
    $("status").textContent="";
    if(items.length)notice(err.message);else{screen(false);$("setupMsg").textContent=err.message}
  });
}
$("setup").addEventListener("submit",function(e){e.preventDefault();BOOK.setToken($("tok").value.trim());$("tok").value="";update()});
$("updBtn").addEventListener("click",update);
$("outBtn").addEventListener("click",function(){
  if(!confirm("Remove the token and recipes from this device?"))return;
  BOOK.wipe().then(function(){items=[];location.hash="";location.reload()});
});

if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js");
if(!BOOK.token())screen(false);
else BOOK.snapshot().then(function(s){if(s){screen(true);use(s);$("status").textContent=s.date}update()});
})();
