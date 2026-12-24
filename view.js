/* shows the one recipe carried in the link: deflated JSON after the #, never sent to a server */
(function(){
var $=function(id){return document.getElementById(id)};
function fail(){$("title").textContent="This link is incomplete.";$("meta").textContent="Ask for it to be sent again."}
function open(){
  $("body").textContent="";$("src").textContent="";
  var s=location.hash.slice(1).replace(/-/g,"+").replace(/_/g,"/");
  if(!s||!window.DecompressionStream)return fail();
  var bytes;try{bytes=Uint8Array.from(atob(s),function(c){return c.charCodeAt(0)})}catch(e){return fail()}
  new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).json().then(function(r){
    document.title=r.t;$("title").textContent=r.t;
    $("meta").textContent=[r.time,r.serves?"Serves "+r.serves:""].filter(Boolean).join(" · ");
    $("body").appendChild(DOMPurify.sanitize(marked.parse(String(r.b),{gfm:true}),{RETURN_DOM_FRAGMENT:true,
      ALLOWED_TAGS:["h2","h3","p","ul","ol","li","strong","em","br","a","blockquote"],ALLOWED_ATTR:["href"]}));
    $("body").querySelectorAll("a[href]").forEach(function(a){
      if(/^https?:/i.test(a.getAttribute("href"))){a.target="_blank";a.rel="noopener noreferrer"}else a.removeAttribute("href");
    });
    if(/^https?:\/\//i.test(r.source||"")){var a=document.createElement("a");a.href=a.textContent=r.source;a.target="_blank";a.rel="noopener noreferrer";$("src").append("Source: ",a)}
    else if(r.source)$("src").textContent="Source: "+r.source;
  }).catch(fail);
}
addEventListener("hashchange",open);open();
})();
