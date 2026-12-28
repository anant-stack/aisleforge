"use strict";
/* AisleForge v6 — dark-stage premium collapse documentary, one click. Pure English UI. */
const $=id=>document.getElementById(id);
const logEl=$("log");
function log(m,cls){const d=document.createElement("div");if(cls)d.className=cls;d.textContent=m;logEl.appendChild(d);logEl.scrollTop=logEl.scrollHeight;}
function step(n,state){$("st"+n).className="step"+(state?" "+state:"");}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let mode="long"; // long | short
let beats=[];    // {narration,onScreen,section,year,query,bigNumber,sfx,audio,media}
let title="",thumbText="",stockDone=false;
let uploads=[]; // {file,name,type,url,w,h} — user stock, used before online sources
let actx=null,outBlob=null,outExt="webm";
function AC(){if(!actx)actx=new (window.AudioContext||window.webkitAudioContext)();if(actx.state==="suspended")actx.resume();return actx;}
const keys=()=>({gemini:$("kGemini").value.trim(),unsplash:$("kUnsplash").value.trim()});

/* ---------- keys ---------- */
function loadKeys(){try{const k=JSON.parse(localStorage.getItem("eaf_keys")||"{}");
  $("kGemini").value=k.gemini||"";$("kUnsplash").value=k.unsplash||"";}catch(e){}
  keyPill();}
function keyPill(){const k=keys();const n=[k.gemini,k.unsplash].filter(Boolean).length;
  $("keyPill").textContent="keys: "+n+"/2 set";$("keyPill").className="pill"+(n?" ok":"");}
$("saveKeys").onclick=()=>{localStorage.setItem("eaf_keys",JSON.stringify(keys()));keyPill();log("Keys saved in this browser only.","g");};
$("clearKeys").onclick=()=>{localStorage.removeItem("eaf_keys");$("kGemini").value=$("kUnsplash").value="";keyPill();log("Keys cleared.");};
["kGemini","kUnsplash"].forEach(id=>$(id).addEventListener("input",keyPill));
loadKeys();try{const v=localStorage.getItem("eaf_voice");if(v&&$("voiceSel"))$("voiceSel").value=v;}catch(e){} if($("voiceSel"))$("voiceSel").addEventListener("change",e=>{try{localStorage.setItem("eaf_voice",e.target.value);}catch(err){} beats.forEach(b=>b.audio=null);log("Voice: "+e.target.value);});

/* ---------- format ---------- */
function setMode(m){mode=m;$("mLong").className=m==="long"?"on":"";$("mShort").className=m==="short"?"on":"";
  const cv=$("cv");if(m==="long"){cv.width=1920;cv.height=1080;}else{cv.width=1080;cv.height=1920;}
  drawIdle();}
$("mLong").onclick=()=>{setMode("long");renderUploads();};
$("mShort").onclick=()=>{setMode("short");renderUploads();};

/* ---------- optional uploaded stock (used first, file-name order) ---------- */
function uploadOrientation(u){
  if(!u.w||!u.h)return "loading";
  return u.w>u.h?"landscape":u.h>u.w?"portrait":"square";
}
function renderUploads(){
  const list=$("uploadList"),actions=$("uploadActions");
  list.innerHTML="";
  list.style.display=uploads.length?"grid":"none";
  actions.style.display=uploads.length?"flex":"none";
  const vids=uploads.filter(u=>u.type==="video").length,imgs=uploads.length-vids;
  $("uploadCount").textContent=uploads.length+" file"+(uploads.length===1?"":"s")+" uploaded · "+vids+" video · "+imgs+" image";
  const want=mode==="long"?"landscape":"portrait";
  uploads.forEach((u,i)=>{
    const item=document.createElement("div");item.className="upload-item";
    const thumb=document.createElement(u.type==="video"?"video":"img");
    thumb.src=u.url;
    if(u.type==="video"){thumb.muted=true;thumb.playsInline=true;thumb.preload="metadata";}
    thumb.alt=u.name;
    const meta=document.createElement("div");meta.className="upload-meta";
    const name=document.createElement("b");name.textContent=(i+1)+". "+u.name;
    const info=document.createElement("span");
    const orient=uploadOrientation(u);
    info.textContent=u.type+" · "+orient+(u.w?" · "+u.w+"×"+u.h:"")+
      (orient!=="loading"&&orient!==want?" · cover-cropped to "+want:"");
    meta.append(name,info);item.append(thumb,meta);list.appendChild(item);
  });
}
function markStockStale(){
  stockDone=false;
  beats.forEach(b=>b.media=null);
  if(beats.length)step(2,"");
}
$("stockUpload").addEventListener("change",e=>{
  const files=[...e.target.files]
    .filter(f=>f.type.startsWith("video/")||f.type.startsWith("image/"))
    .sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true,sensitivity:"base"}));
  if(!files.length){log("No video or image files were selected.","e");return;}
  uploads.forEach(u=>URL.revokeObjectURL(u.url));
  uploads=files.map(f=>({file:f,name:f.name,type:f.type.startsWith("video/")?"video":"image",
    url:URL.createObjectURL(f),w:0,h:0}));
  markStockStale();renderUploads();
  log(uploads.length+" uploaded stock file(s) ready. They will be used first, in file-name order, one per beat.","g");
  uploads.forEach(u=>{
    loadUploaded(u).then(m=>{u.w=m.el.videoWidth||m.el.naturalWidth||0;u.h=m.el.videoHeight||m.el.naturalHeight||0;renderUploads();})
      .catch(()=>log("Could not read uploaded file: "+u.name,"e"));
  });
});
$("clearUploads").onclick=()=>{
  uploads.forEach(u=>URL.revokeObjectURL(u.url));
  uploads=[];$("stockUpload").value="";markStockStale();renderUploads();
  log("Uploaded stock cleared. Online free stock will be used.");
};
function loadUploaded(u){
  return new Promise((res,rej)=>{
    if(u.type==="video"){
      const v=document.createElement("video");
      v.muted=true;v.loop=true;v.playsInline=true;v.preload="auto";
      const timer=setTimeout(()=>rej(new Error("video load timeout")),15000);
      v.oncanplay=()=>{clearTimeout(timer);res({type:"video",el:v,uploaded:true,name:u.name});};
      v.onerror=()=>{clearTimeout(timer);rej(new Error("video load failed"));};
      v.src=u.url;
    }else{
      const im=new Image();
      im.onload=()=>res({type:"image",el:im,uploaded:true,name:u.name});
      im.onerror=()=>rej(new Error("image load failed"));
      im.src=u.url;
    }
  });
}

/* ---------- step 1: script (Gemini, model fallback on 404) ---------- */
const RULES=`You write scripts for "Empty Aisle", a faceless YouTube channel about famous business/company collapses, for a USA audience, in very simple English that Indians and Americans both understand easily.
RETENTION RULES (follow strictly):
- First 15 seconds is everything: confirm the title's promise, open a question the viewer cannot close, prove the payoff exists. Start with the most shocking true number or fact. No channel intro, no "welcome", no subscribe pitch early.
- 0:15-0:45 turn: say in one sentence what this video will prove, then start proving it.
- Body: ONE idea per beat. Every beat must have something visual on screen. Re-hook every 30-45 seconds with a new number, twist or open loop ("but that was not the real killer...").
- Payoff: explicitly deliver what the hook promised near the end.
- Close: ONE ask only.
- REAL RESEARCH STYLE: write like a documentary researcher. Use only widely reported, verifiable facts, prefer the most recent data in the topic/research notes, name the year of every major event, and give the cause behind every number (debt, rent, sales fall, bad deal).
- Never invent numbers, dates, quotes or sources. If a figure is uncertain, soften it: "about", "reportedly", "reports said". If you do not know, leave it out.
- No fake interview quotes. Never put words in a real person's mouth.
- Short sentences. Spoken style. Numbers written so they can be read aloud.
STRUCTURE (dark-stage collapse documentary, in this exact order):
1. COLD OPEN: the peak number or the fatal number first, before any history.
2. RISE: how the brand became famous.
3. PEAK: the biggest, richest moment, with the peak number.
4. CRACK: the first hidden mistake, debt, or warning sign.
5. FALL: bankruptcy, closures, the final numbers.
6. WHERE IT IS NOW: what is left today, then the payoff and one ask.
- Tag every beat with its section: COLD OPEN, RISE, PEAK, CRACK, FALL, or NOW.
- Give every beat a year marker when a year is known (for example 2019), else an empty string.
- Visuals are fast-cut every 2-3 seconds, so every beat needs one concrete visual scene and, where possible, one big number.
TITLE AND THUMBNAIL:
- Title formula, pick the stronger one: "WTF Happened to [Brand]?" OR "[Brand] + [one fatal number] + [time to death]".
- Thumbnail text: a 2-3 word verdict only (for example DEBT KILLED IT), never repeating the title words.`;
async function genScript(){
  const k=keys(),topic=$("topic").value.trim();
  if(!k.gemini)throw new Error("Add your Gemini API key in Settings first, then click Generate Video.");
  if(!topic)throw new Error("Enter a topic first.");
  step(1,"on");
  const spec=mode==="long"
    ?"LONG video 4-6 minutes: 16-20 beats, total narration 650-850 words (about 150 words/minute). Follow COLD OPEN (peak/fatal number), RISE, PEAK, CRACK, FALL, NOW. CTA: ask viewers to comment which failed brand to cover next."
    :"SHORT about 55 seconds, vertical: 7-9 beats, total narration 130-150 words, complete story inside the Short itself, compressed COLD OPEN, RISE, PEAK, CRACK, FALL, NOW. First beat = huge shocking number. CTA exactly platform-neutral: follow for more + comment below if you want the detailed video. Never say subscribe, never say channel name in CTA.";
  const prompt=RULES+"\n\nTopic: "+topic+($("extra").value.trim()?"\nExtra: "+$("extra").value.trim():"")+
   "\nFormat: "+spec+
   `\nReturn ONLY valid JSON, no markdown, shape:
{"title":"WTF Happened to [Brand]? OR [Brand] + fatal number + time to death","thumbnailText":"2-3 WORD VERDICT, different from title, e.g. DEBT KILLED IT","beats":[{"narration":"spoken words","section":"COLD OPEN|RISE|PEAK|CRACK|FALL|NOW","year":"year marker like 2019 or empty string","onScreen":"short pill label shown on screen","stockQuery":"2-4 word stock search, NO brand or company names, one concrete visual scene e.g. empty restaurant night, closed store sign, counting cash register","bigNumber":"optional like -$76M or 700 or empty string","sfx":"none|ting|notification|impact"}]}
Use sfx ting when money is counted/paid, notification for breaking-news moments, impact for shocking reveals. Max 4 sfx total.`;
  log("Writing the script with Gemini...");
  const models=["gemini-3.5-flash-lite","gemini-2.5-flash-lite","gemini-flash-latest"];
  let r=null,lastErr="";
  for(const m of models){
    r=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+m+":generateContent",{
      method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":k.gemini},
      body:JSON.stringify({contents:[{parts:[{text:prompt}]}],
        generationConfig:{temperature:0.8,responseMimeType:"application/json"}})});
    if(r.ok){log("Model: "+m);break;}
    lastErr="Gemini "+r.status+": "+(await r.text()).slice(0,200);
    if(r.status!==404)throw new Error(lastErr);
    log(m+" is not available, trying the next model...");
  }
  if(!r||!r.ok)throw new Error(lastErr||"No Gemini model available.");
  const j=await r.json();
  const txt=j.candidates[0].content.parts.map(p=>p.text||"").join("");
  const data=JSON.parse(txt.replace(/^```json?|```$/g,"").trim());
  title=data.title||topic;thumbText=data.thumbnailText||"";
  beats=(data.beats||[]).map(b=>({narration:b.narration||"",onScreen:b.onScreen||"",section:String(b.section||"").toUpperCase(),year:String(b.year||"").slice(0,12),query:b.stockQuery||topic,bigNumber:b.bigNumber||"",sfx:b.sfx||"none",audio:null,media:null}));
  thumbText=thumbText.split(/\s+/).filter(Boolean).slice(0,3).join(" ").toUpperCase();
  if(!beats.length)throw new Error("The script came back empty. Please try again.");
  const words=beats.reduce((a,b)=>a+b.narration.split(/\s+/).length,0);
  log("Title: "+title,"g");
  log("Thumbnail text suggestion (2-3 word verdict, big red/black style): "+(thumbText||"DEBT KILLED IT"));
  log("Title formula used: WTF Happened to [Brand]? / [Brand] + fatal number. Structure: Cold Open, Rise, Peak, Crack, Fall, Now.");
  log(beats.length+" beats, about "+words+" words, about "+Math.round(words/2.5)+" seconds.");
  step(1,"done");drawIdle();
}

/* ---------- step 2: stock (Archive video -> Unsplash -> Openverse -> Wikimedia -> gradient) ---------- */
async function fetchRetry(u){let r=await fetch(u);
  if(r.status===429){await sleep(4000);r=await fetch(u);}return r;}
const STOP=new Set("the a an and or of to in on for with without at by from is are was were be been it its this that these those why how what when who company companies business brand brands collapse collapsed bankruptcy bankrupt failed failure died death story history america american usa".split(" "));
function cleanQuery(q){
  const words=String(q||"").toLowerCase().replace(/[^a-z\s]/g," ").split(/\s+/)
    .filter(w=>w.length>2&&!STOP.has(w));
  return [...new Set(words)].slice(0,4).join(" ")||"empty city street";
}
function queryVariants(q){
  const c=cleanQuery(q),w=c.split(" "),out=[c];
  if(w.length>2)out.push(w.slice(0,2).join(" "));
  const fallbacks=[[/restaurant|food|kitchen|dining|shrimp|seafood/,"empty restaurant interior"],
    [/store|mall|shop|retail|clothing|fashion|shelf|aisle/,"empty clothing store"],
    [/money|cash|debt|bank|loan|finance|chart|invoice/,"counting cash money"],
    [/city|street|building|office|skyscraper/,"city street dusk"],
    [/sign|closed|door|window/,"closed sign door"],
    [/people|crowd|customer|worker/,"busy city crowd"]];
  for(const [re,f] of fallbacks)if(re.test(c)&&!out.includes(f))out.push(f);
  if(!out.includes("empty city street"))out.push("empty city street");
  return out;
}
function aspectScore(w,h,orient){
  if(!w||!h)return 0;
  const r=w/h,target=orient==="landscape"?16/9:9/16;
  return -Math.abs(Math.log(r/target));
}
async function archiveVideos(q){
  const u="https://archive.org/advancedsearch.php?q="+encodeURIComponent(q+" AND mediatype:movies")+
    "&fl%5B%5D=identifier&rows=20&output=json";
  const r=await fetchRetry(u);
  if(!r.ok)throw new Error("Archive "+r.status);
  const j=await r.json(),docs=((j.response||{}).docs||[]).filter(d=>d.identifier).slice(0,8);
  const out=[];
  for(const d of docs){
    try{
      const mr=await fetch("https://archive.org/metadata/"+encodeURIComponent(d.identifier));
      if(!mr.ok)continue;
      const mj=await mr.json();
      const files=(mj.files||[]).filter(f=>/\.mp4$/i.test(f.name||""))
        .map(f=>({name:f.name,size:parseInt(f.size)||0,len:parseFloat(f.length)||0}))
        .filter(f=>f.size>400000&&f.size<80000000)
        .sort((a,b)=>{const score=f=>{
          let v=Math.abs(f.size-6000000);
          if(f.len>90)v+=1e12; else if(f.len>60)v+=1e10; else if(f.len&&f.len<4)v+=1e9;
          if(/1080|720/.test(f.name))v-=2e6;
          if(/240|360|480|sample|thumb|preview/i.test(f.name))v+=5e9;
          return v;};return score(a)-score(b);});
      if(files.length)out.push("https://archive.org/download/"+encodeURIComponent(d.identifier)+"/"+
        files[0].name.split("/").map(encodeURIComponent).join("/"));
    }catch(e){/* skip candidate */}
    if(out.length>=5)break;
  }
  return out;
}
async function unsplashImages(q,k,orient){
  const r=await fetch("https://api.unsplash.com/search/photos?query="+encodeURIComponent(q)+
    "&per_page=20&orientation="+orient+"&content_filter=high",{headers:{Authorization:"Client-ID "+k}});
  if(!r.ok)throw new Error("Unsplash "+r.status);
  const j=await r.json();
  return (j.results||[]).filter(x=>(x.width||0)>=1200&&(x.height||0)>=800)
    .sort((a,b)=>(aspectScore(b.width,b.height,orient)-aspectScore(a.width,a.height,orient))||((b.width*b.height)-(a.width*a.height)))
    .map(x=>{const u=x.urls&&(x.urls.raw||x.urls.regular);
      if(!u)return null;
      const size=orient==="portrait"?"h=1920&w=1080&fit=crop":"w=1920&h=1080&fit=crop";
      return u+(u.includes("?")?"&":"?")+size+"&fm=jpg&q=85";})
    .filter(Boolean).slice(0,5);
}
async function openverseImages(q,orient){
  const r=await fetchRetry("https://api.openverse.org/v1/images/?q="+encodeURIComponent(q)+
    "&license_type=commercial&size=large&page_size=20");
  if(!r.ok)throw new Error("Openverse "+r.status);
  const j=await r.json();
  return (j.results||[]).filter(x=>x.url&&(x.width||0)>=1200&&(x.height||0)>=700)
    .sort((a,b)=>(aspectScore(b.width,b.height,orient)-aspectScore(a.width,a.height,orient))||((b.width||0)-(a.width||0)))
    .map(x=>x.url).slice(0,5);
}
async function wikimediaImages(q,orient){
  const u="https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrlimit=20"+
    "&gsrsearch="+encodeURIComponent(q+" filetype:bitmap")+
    "&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=1920&format=json&origin=*";
  const r=await fetchRetry(u);
  if(!r.ok)throw new Error("Wikimedia "+r.status);
  const j=await r.json(),pages=Object.values((j.query||{}).pages||{});
  return pages.map(pg=>(pg.imageinfo||[])[0]).filter(x=>x&&/image\/(jpeg|png)/.test(x.mime||"")&&(x.width||0)>=1200&&(x.height||0)>=700)
    .sort((a,b)=>(aspectScore(b.width,b.height,orient)-aspectScore(a.width,a.height,orient))||((b.width||0)-(a.width||0)))
    .map(x=>x.thumburl||x.url).slice(0,5);
}
function loadMedia(url,type){
  return new Promise((res,rej)=>{
    if(type==="video"){
      const v=document.createElement("video");
      v.crossOrigin="anonymous";v.muted=true;v.loop=true;v.playsInline=true;v.preload="auto";
      v.oncanplaythrough=()=>{(v.videoWidth||0)>=640?res({type,el:v}):rej(new Error("video too small"));};v.onerror=()=>rej(new Error("video load failed"));
      v.src=url;setTimeout(()=>{if(v.readyState>=2&&(v.videoWidth||0)>=640)res({type,el:v});else{v.removeAttribute("src");rej(new Error("video load timeout"));}},8000);
    }else{
      const im=new Image();im.crossOrigin="anonymous";
      im.onload=()=>{(im.naturalWidth>=1000&&im.naturalHeight>=600)?res({type,el:im}):rej(new Error("image too small"));};im.onerror=()=>rej(new Error("image load failed"));im.src=url;
    }
  });
}
async function genStock(){
  const k=keys(),orient=mode==="long"?"landscape":"portrait",used=new Set();
  step(2,"on");
  // Uploaded stock first: one file per beat, in file-name order.
  if(uploads.length){
    const n=Math.min(uploads.length,beats.length);
    log("Using "+n+" uploaded stock file(s) first, in file-name order.");
    if(uploads.length>beats.length)
      log((uploads.length-beats.length)+" extra uploaded file(s) will not be used — there are only "+beats.length+" beats.");
    for(let i=0;i<n;i++){
      try{
        beats[i].media=await loadUploaded(uploads[i]);
        log("  beat "+(i+1)+": uploaded "+uploads[i].type+" ("+uploads[i].name+")");
      }catch(e){
        beats[i].media=null;
        log("  beat "+(i+1)+" uploaded file failed ("+uploads[i].name+"): "+e.message+" — filling from online stock.","e");
      }
    }
    if(n<beats.length)log("Filling the remaining "+(beats.length-n)+" beat(s) from online free stock.");
  }
  if(!k.unsplash&&beats.some(b=>!b.media))log("No Unsplash key — using free no-key stock (Archive video + Openverse + Wikimedia) for the remaining beats.");
  for(let i=0;i<beats.length;i++){
    if(beats[i].media)continue; // uploaded stock already aligned to this beat
    const variants=queryVariants(beats[i].query||title);let done=false;
    log("Stock beat "+(i+1)+"/"+beats.length+": "+variants[0]);
    for(const q of variants){
      if(done)break;
      const tries=[["Archive video",()=>archiveVideos(q),"video"]];
      if(k.unsplash)tries.push(["Unsplash image",()=>unsplashImages(q,k.unsplash,orient),"image"]);
      tries.push(["Openverse image",()=>openverseImages(q,orient),"image"]);
      tries.push(["Wikimedia image",()=>wikimediaImages(q,orient),"image"]);
      for(const [name,fn,type] of tries){
        if(done)break;
        try{
          for(const u of await fn()){
            if(used.has(u))continue;
            try{beats[i].media=await loadMedia(u,type);used.add(u);done=true;log("  beat "+(i+1)+": "+name+" ("+q+")");break;}
            catch(e){/* load failed / too small: next candidate */}
          }
        }catch(e){log("  beat "+(i+1)+" "+name+" failed: "+e.message,"e");}
      }
    }
    if(!done){beats[i].media=null;log("  beat "+(i+1)+": no stock found, using a gradient scene.");}
  }
  stockDone=true;log("Stock ready.","g");step(2,"done");
}

/* ---------- step 3: voice (Gemini TTS Charon, delay + 429 retry + cache/resume) ---------- */
const voiceCache=new Map(); // narration text -> AudioBuffer
async function countdownWait(sec,why){
  const d=document.createElement("div");logEl.appendChild(d);
  for(let s=sec;s>0;s--){d.textContent=why+" "+s+" sec... (keep this tab open)";logEl.scrollTop=logEl.scrollHeight;await sleep(1000);}
  d.textContent=why+" done, continuing...";
}
function b64ToBuf(b64,rate){
  const bin=atob(b64),bytes=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
  const n=Math.floor(bytes.length/2),buf=AC().createBuffer(1,n,rate),ch=buf.getChannelData(0);
  const dv=new DataView(bytes.buffer);
  for(let i=0;i<n;i++)ch[i]=dv.getInt16(i*2,true)/32768;
  return buf;
}
async function ttsBeat(text,k){
  const r=await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent",{
    method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":k},
    body:JSON.stringify({contents:[{parts:[{text:"Narrate like a real human documentary presenter: natural pacing, breathe between sentences, stress the numbers, small pause before the twist, never robotic, never monotone:\n"+text}]}],
      generationConfig:{responseModalities:["AUDIO"],
        speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:($("voiceSel")?$("voiceSel").value:"Orus")}}}}})});
  if(!r.ok){const e=new Error("TTS "+r.status+": "+(await r.text()).slice(0,180));e.status=r.status;throw e;}
  const j=await r.json();
  const part=j.candidates[0].content.parts.find(p=>p.inlineData);
  if(!part)throw new Error("No TTS audio returned.");
  const rate=parseInt((part.inlineData.mimeType.match(/rate=(\d+)/)||[])[1]||"24000",10);
  const buf=b64ToBuf(part.inlineData.data,rate);
  voiceCache.set((($("voiceSel")||{}).value||"Orus")+"|"+text,buf);
  return buf;
}
async function ttsBeatRetry(text,k,label){
  const ck=(($("voiceSel")||{}).value||"Orus")+"|"+text;if(voiceCache.has(ck)){log(label+" loaded from cache, no request sent.");return voiceCache.get(ck);}
  for(let attempt=0;;attempt++){
    try{return await ttsBeat(text,k);}
    catch(e){
      if(e.status!==429||attempt>=3)throw e;
      log(label+" hit the 429 quota limit (retry "+(attempt+1)+"/3). Finished beats are safe.","e");
      await countdownWait(65,"Waiting for the quota to reset:");
    }
  }
}
async function genVoice(){
  const k=keys();
  if(!k.gemini)throw new Error("A Gemini API key is required for the voice.");
  step(3,"on");
  try{
    let madeRequest=false;
    for(let i=0;i<beats.length;i++){
      if(beats[i].audio)continue; // resume: finished beats are never regenerated
      const ck2=(($("voiceSel")||{}).value||"Orus")+"|"+beats[i].narration;if(voiceCache.has(ck2)){beats[i].audio=voiceCache.get(ck2);log("Voice beat "+(i+1)+"/"+beats.length+" from cache.");continue;}
      if(madeRequest)await countdownWait(8,"Slow-down wait before the next voice request:");
      log("Voice beat "+(i+1)+"/"+beats.length+"...");
      beats[i].audio=await ttsBeatRetry(beats[i].narration,k.gemini,"Voice beat "+(i+1)+"/"+beats.length);
      madeRequest=true;
    }
  }catch(e){
    const done=beats.filter(b=>b.audio).length;
    step(3,"");
    if(e.status===429)throw new Error("Voice stopped: the free quota is used up ("+done+"/"+beats.length+" beats are done and safe). Try again tomorrow, or create a new Gemini key at aistudio.google.com/apikey, then click Generate Video again — it resumes where it stopped.");
    throw new Error("Voice error: "+e.message+" ("+done+"/"+beats.length+" beats are safe — click Generate Video again to resume.)");
  }
  const tot=beats.reduce((a,b)=>a+b.audio.duration,0);
  log("Voice ready. Total "+tot.toFixed(1)+" seconds.","g");step(3,"done");
}

/* ---------- sound effects + background music (synthesized, royalty-free) ---------- */
function sfx(c,dest,type,t){
  const g=c.createGain();g.connect(dest);
  if(type==="ting"){ // cash register
    [2093,2637,3136].forEach((f,i)=>{const o=c.createOscillator(),og=c.createGain();
      o.type="sine";o.frequency.value=f;og.gain.setValueAtTime(0.12/(i+1),t);
      og.gain.exponentialRampToValueAtTime(0.0001,t+0.7);
      o.connect(og);og.connect(dest);o.start(t);o.stop(t+0.75);});
    g.gain.value=0;
  }else if(type==="notification"){
    [880,1318].forEach((f,i)=>{const o=c.createOscillator(),og=c.createGain();
      o.type="sine";o.frequency.value=f;const s=t+i*0.14;
      og.gain.setValueAtTime(0.0001,s);og.gain.exponentialRampToValueAtTime(0.14,s+0.02);
      og.gain.exponentialRampToValueAtTime(0.0001,s+0.35);
      o.connect(og);og.connect(dest);o.start(s);o.stop(s+0.4);});
  }else if(type==="impact"){
    const o=c.createOscillator();o.type="sine";
    o.frequency.setValueAtTime(120,t);o.frequency.exponentialRampToValueAtTime(38,t+0.45);
    g.gain.setValueAtTime(0.5,t);g.gain.exponentialRampToValueAtTime(0.0001,t+0.55);
    o.connect(g);o.start(t);o.stop(t+0.6);
  }
}
function bgm(c,dest,t,dur){
  const g=c.createGain();g.gain.setValueAtTime(0.0001,t);
  g.gain.exponentialRampToValueAtTime(0.028,t+1.5);
  g.gain.setValueAtTime(0.028,t+Math.max(1.6,dur-1.5));
  g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  const f=c.createBiquadFilter();f.type="lowpass";f.frequency.value=520;
  f.connect(g);g.connect(dest);
  [110,164.8,220].forEach(fr=>{const o=c.createOscillator();o.type="triangle";
    o.frequency.value=fr;o.connect(f);o.start(t);o.stop(t+dur+0.1);});
}

/* ---------- drawing ---------- */
function cover(ctx,el,W,H,zoom,panX,panY){
  const iw=el.videoWidth||el.naturalWidth,ih=el.videoHeight||el.naturalHeight;
  if(!iw||!ih)return false;
  const s=Math.max(W/iw,H/ih)*zoom,dw=iw*s,dh=ih*s;
  // panX/panY in [-1,1] slide the cover-crop window (Ken Burns pan),
  // clamped so the frame is always fully covered.
  const maxX=Math.max(0,(dw-W)/2),maxY=Math.max(0,(dh-H)/2);
  const x=(W-dw)/2+Math.max(-maxX,Math.min(maxX,(panX||0)*maxX));
  const y=(H-dh)/2+Math.max(-maxY,Math.min(maxY,(panY||0)*maxY));
  ctx.drawImage(el,x,y,dw,dh);return true;
}
function gradScene(ctx,W,H,i){
  const hues=[[34,4,8],[18,4,10],[42,6,6],[12,6,14],[28,8,4]];
  const h=hues[i%hues.length],g=ctx.createRadialGradient(W/2,H*0.38,10,W/2,H*0.45,W*0.75);
  g.addColorStop(0,`rgb(${h[0]*2},${h[1]*2},${h[2]*2})`);g.addColorStop(0.55,"#0a0507");g.addColorStop(1,"#000");
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  const glow=ctx.createRadialGradient(W/2,H*0.82,10,W/2,H*0.82,W*0.55);
  glow.addColorStop(0,"rgba(255,59,48,.28)");glow.addColorStop(1,"rgba(255,59,48,0)");
  ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);
}
function wrap(ctx,text,maxW){
  const words=text.split(/\s+/),lines=[];let line="";
  for(const w of words){const t=line?line+" "+w:w;
    if(ctx.measureText(t).width>maxW&&line){lines.push(line);line=w;}else line=t;}
  if(line)lines.push(line);return lines;
}
function counterText(big,p){
  const m=String(big).match(/^([^0-9\-]*)(-?[\d,]*\.?\d+)(.*)$/);
  if(!m)return big;
  const target=parseFloat(m[2].replace(/,/g,"")),dec=(m[2].split(".")[1]||"").length;
  const ease=1-Math.pow(1-Math.min(1,p),4),val=target*ease;
  return m[1]+val.toFixed(dec).replace(/\B(?=(\d{3})+(?!\d))/g,",")+m[3];
}
function roundRect(ctx,x,y,w,h,r){
  ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);
  ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();
}
function drawBeat(ctx,W,H,i,localT,beatDur,globalP){
  const b=beats[i],p=beatDur?localT/beatDur:0;
  // Fast cuts: every 2.5s a new sub-cut restarts zoom/pan in a new
  // direction, so no visual ever sits still for a whole beat.
  const CUT=2.5,cut=Math.floor(localT/CUT),cutT=localT-cut*CUT;
  const cutDur=Math.min(CUT,Math.max(0.4,beatDur-cut*CUT)),cp2=Math.min(1,cutT/cutDur);
  const dirs=[[1,0],[-1,0],[0,1],[1,-1],[-1,1],[0,-1]];
  const d=dirs[(i+cut)%dirs.length],zoomIn=(i+cut)%2===0;
  const punch=cutT<0.18?1.035-(cutT/0.18)*0.035:1; // impact punch on the cut
  ctx.save();
  if(b.media&&b.media.el){
    const base=b.media.type==="image"?1.10:1.05;
    const zoom=(zoomIn?base+cp2*0.14:base+0.14-cp2*0.14)*punch;
    const panX=d[0]*(cp2-0.5)*1.5,panY=d[1]*(cp2-0.5)*0.9;
    if(!cover(ctx,b.media.el,W,H,zoom,panX,panY))gradScene(ctx,W,H,i+cut);
  }
  else gradScene(ctx,W,H,i+cut);
  // Dark stage: dim the stock, red floor glow, heavy vignette.
  ctx.fillStyle="rgba(0,0,0,.42)";ctx.fillRect(0,0,W,H);
  let glow=ctx.createRadialGradient(W/2,H*0.86,10,W/2,H*0.86,W*0.62);
  glow.addColorStop(0,"rgba(255,59,48,.30)");glow.addColorStop(1,"rgba(255,59,48,0)");
  ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);
  let spot=ctx.createRadialGradient(W/2,H*0.40,10,W/2,H*0.40,W*0.55);
  spot.addColorStop(0,"rgba(255,255,255,.10)");spot.addColorStop(1,"rgba(0,0,0,0)");
  ctx.fillStyle=spot;ctx.fillRect(0,0,W,H);
  let vig=ctx.createRadialGradient(W/2,H/2,H*0.32,W/2,H/2,W*0.72);
  vig.addColorStop(0,"rgba(0,0,0,0)");vig.addColorStop(1,"rgba(0,0,0,.78)");
  ctx.fillStyle=vig;ctx.fillRect(0,0,W,H);
  let g=ctx.createLinearGradient(0,H*0.45,0,H);
  g.addColorStop(0,"rgba(0,0,0,0)");g.addColorStop(1,"rgba(0,0,0,.92)");
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  g=ctx.createLinearGradient(0,0,0,H*0.22);
  g.addColorStop(0,"rgba(0,0,0,.65)");g.addColorStop(1,"rgba(0,0,0,0)");
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H*0.22);
  if(cutT<0.07&&localT>0.07){ctx.fillStyle=`rgba(255,255,255,${0.20*(1-cutT/0.07)})`;ctx.fillRect(0,0,W,H);}
  const u=W/1920; // scale unit
  // Brand pill (top-left) + year marker pill (top-right)
  ctx.font=`900 ${30*u+10}px Inter,system-ui,sans-serif`;ctx.textAlign="left";
  const brand="EMPTY AISLE",bw=ctx.measureText(brand).width;
  ctx.fillStyle="rgba(0,0,0,.72)";roundRect(ctx,40*u+8,34*u+10,bw+44*u+16,56*u+16,999);ctx.fill();
  ctx.strokeStyle="rgba(255,59,48,.85)";ctx.lineWidth=2.5;ctx.stroke();
  ctx.fillStyle="#fff";ctx.fillText(brand,62*u+16,72*u+21);
  if(b.year){
    ctx.font=`900 ${34*u+12}px Inter,system-ui,sans-serif`;
    const yw=ctx.measureText(b.year).width,yx=W-yw-84*u-24;
    ctx.fillStyle="#ff3b30";roundRect(ctx,yx,34*u+10,yw+44*u+16,56*u+16,999);ctx.fill();
    ctx.fillStyle="#fff";ctx.fillText(b.year,yx+22*u+8,73*u+21);
  }
  // Section + on-screen pill label
  const label=[b.section,b.onScreen].filter(Boolean).join("  ·  ");
  if(label){
    ctx.font=`900 ${36*u+12}px Inter,system-ui,sans-serif`;
    const tw=ctx.measureText(label).width,px=44*u+10,py=H*0.135;
    const pop=Math.min(1,cutT/0.22),sc=0.85+0.15*(1-Math.pow(1-pop,3));
    ctx.save();ctx.translate(px,py);ctx.scale(sc,sc);
    ctx.fillStyle="rgba(179,0,27,.94)";
    roundRect(ctx,0,0,tw+48*u+18,60*u+18,999);ctx.fill();
    ctx.strokeStyle="rgba(255,255,255,.35)";ctx.lineWidth=2;ctx.stroke();
    ctx.fillStyle="#fff";ctx.textAlign="left";ctx.fillText(label,24*u+9,42*u+13);
    ctx.restore();
  }
  // Big bold counting number, metal-white with red underline
  if(b.bigNumber){
    const cp=Math.min(1,localT/1.15);
    const scale=(0.65+0.35*(1-Math.pow(1-cp,3)))*(cutT<0.18?1.02:1);
    ctx.save();ctx.translate(W/2,mode==="short"?H*0.34:H*0.40);ctx.scale(scale,scale);
    ctx.textAlign="center";ctx.font=`900 ${185*u+44}px Inter,system-ui,sans-serif`;
    ctx.lineWidth=16*u+5;ctx.strokeStyle="rgba(0,0,0,.9)";
    const txt=counterText(b.bigNumber,cp);
    const tw=ctx.measureText(txt).width;
    ctx.strokeText(txt,0,0);
    const mg=ctx.createLinearGradient(0,-150*u-36,0,20);
    mg.addColorStop(0,"#ffffff");mg.addColorStop(0.55,"#e8e4da");mg.addColorStop(1,"#ff8a80");
    ctx.fillStyle=mg;ctx.fillText(txt,0,0);
    ctx.fillStyle="#ff3b30";ctx.fillRect(-tw/2,26*u+8,tw,12*u+4);
    ctx.restore();
  }
  if(b.sfx==="notification"&&localT<2.2){
    const slide=Math.min(1,localT/0.35),bw2=Math.min(W*0.72,760*u+200),bh=104*u+34;
    const x=W-bw2-40*u-8+(1-slide)*(bw2+60),y=110*u+34;
    ctx.fillStyle="rgba(12,8,10,.94)";roundRect(ctx,x,y,bw2,bh,20*u+6);ctx.fill();
    ctx.strokeStyle="rgba(255,59,48,.6)";ctx.lineWidth=2;ctx.stroke();
    ctx.fillStyle="#ff3b30";ctx.beginPath();ctx.arc(x+52*u+14,y+bh/2,26*u+8,0,7);ctx.fill();
    ctx.fillStyle="#fff";ctx.font=`900 ${34*u+12}px Inter,system-ui,sans-serif`;ctx.textAlign="center";
    ctx.fillText("!",x+52*u+14,y+bh/2+13*u+5);
    ctx.textAlign="left";ctx.font=`900 ${32*u+11}px Inter,system-ui,sans-serif`;
    ctx.fillText("BREAKING NEWS",x+100*u+26,y+bh/2-6);
    ctx.fillStyle="#b8b0a4";ctx.font=`600 ${26*u+9}px Inter,system-ui,sans-serif`;
    ctx.fillText("now",x+100*u+26,y+bh/2+34*u+11);
  }
  // Captions with word highlight, inside the safe zone
  const words=b.narration.split(/\s+/).filter(Boolean);
  ctx.font=`900 ${54*u+16}px Inter,system-ui,sans-serif`;
  const lines=wrap(ctx,b.narration,W*0.88),lh=68*u+20;
  // Safe zone: Shorts captions end above the bottom 28% (channel name /
  // title / description UI); long videos above the bottom 12%.
  const captionBottom=H*(mode==="short"?0.72:0.88);
  const spoken=Math.min(words.length,Math.floor(p*words.length));
  // dark caption backdrop for readability on the dark stage
  const maxLineW=Math.max(...lines.map(l=>ctx.measureText(l).width),0);
  ctx.fillStyle="rgba(0,0,0,.55)";
  roundRect(ctx,W/2-maxLineW/2-28*u-10,captionBottom-(lines.length-1)*lh-52*u-16,
    maxLineW+56*u+20,lines.length*lh+26*u+10,18*u+6);ctx.fill();
  let y=captionBottom-(lines.length-1)*lh,wi=0;
  lines.forEach(line=>{
    const lw=line.split(/\s+/).filter(Boolean);let x=W/2-ctx.measureText(line).width/2;
    ctx.textAlign="left";
    lw.forEach(w=>{
      const ww=ctx.measureText(w).width;
      if(wi===spoken){ctx.fillStyle="#ff3b30";roundRect(ctx,x-7*u-3,y-44*u-13,ww+14*u+6,56*u+16,10*u+4);ctx.fill();}
      ctx.lineWidth=9*u+3;ctx.strokeStyle="rgba(0,0,0,.9)";
      ctx.strokeText(w,x,y);
      ctx.fillStyle=wi<spoken?"#ffb020":"#ffffff";
      ctx.fillText(w,x,y);
      x+=ctx.measureText(w+" ").width;wi++;
    });
    y+=lh;
  });
  ctx.fillStyle="rgba(255,255,255,.22)";ctx.fillRect(0,H-8,W,8);
  ctx.fillStyle="#ff3b30";ctx.fillRect(0,H-8,W*Math.min(1,globalP),8);
  ctx.restore();
}
function drawIdle(){
  const cv=$("cv"),ctx=cv.getContext("2d"),W=cv.width,H=cv.height;
  gradScene(ctx,W,H,0);
  ctx.textAlign="center";ctx.fillStyle="#ff3b30";
  ctx.font=`900 ${W*0.02+12}px Inter,system-ui,sans-serif`;
  ctx.fillText("E M P T Y   A I S L E",W/2,H*0.44);
  ctx.fillStyle="#f4f1ea";ctx.font=`900 ${W*0.045+18}px Inter,system-ui,sans-serif`;
  wrap(ctx,title||"AisleForge",W*0.85).forEach((l,i)=>ctx.fillText(l,W/2,H*0.52+i*(W*0.055+22)));
  if(thumbText){ctx.fillStyle="#ff3b30";ctx.font=`900 ${W*0.035+14}px Inter,system-ui,sans-serif`;
    ctx.fillText(thumbText,W/2,H*0.66);}
}

/* ---------- step 4: render (canvas + MediaRecorder, real time) ---------- */
async function renderVideo(){
  if(!beats.length||!beats.every(b=>b.audio))throw new Error("Voice is not ready yet, so rendering cannot start.");
  step(4,"on");$("dlBtn").disabled=true;
  const cv=$("cv"),ctx=cv.getContext("2d"),W=cv.width,H=cv.height;
  const c=AC(),dest=c.createMediaStreamDestination();
  const total=beats.reduce((a,b)=>a+b.audio.duration,0);
  const starts=[];let acc=0;
  beats.forEach(b=>{starts.push(acc);acc+=b.audio.duration;});
  beats.forEach(b=>{if(b.media&&b.media.type==="video"){try{b.media.el.currentTime=0;b.media.el.play();}catch(e){}}});
  const stream=cv.captureStream(30);
  dest.stream.getAudioTracks().forEach(t=>stream.addTrack(t));
  const mimes=["video/mp4;codecs=avc1,mp4a.40.2","video/mp4","video/webm;codecs=vp9,opus","video/webm;codecs=vp8,opus","video/webm"];
  const mime=mimes.find(m=>window.MediaRecorder&&MediaRecorder.isTypeSupported(m))||"";
  outExt=mime.includes("mp4")?"mp4":"webm";
  const rec=new MediaRecorder(stream,{mimeType:mime||undefined,videoBitsPerSecond:12000000,audioBitsPerSecond:192000});
  const chunks=[];rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
  const done=new Promise(r=>rec.onstop=r);
  log("Rendering: "+total.toFixed(0)+" seconds, format "+outExt.toUpperCase()+". Keep this tab open...");
  $("prog").style.display="block";$("prog").value=0;
  rec.start(500);
  const t0=c.currentTime+0.15;
  beats.forEach((b,i)=>{
    const s=c.createBufferSource();s.buffer=b.audio;
    const g=c.createGain();g.gain.value=1;s.connect(g);g.connect(dest);
    s.start(t0+starts[i]);
    if(b.sfx&&b.sfx!=="none")sfx(c,dest,b.sfx,t0+starts[i]+0.05);
  });
  if($("bgm").checked)bgm(c,dest,t0,total);
  await new Promise(resolve=>{
    function frame(){
      const el=c.currentTime-t0;
      if(el>=total+0.3)return resolve();
      const t=Math.max(0,el);
      let i=beats.length-1;
      for(let j=0;j<beats.length;j++)if(t<starts[j]+beats[j].audio.duration){i=j;break;}
      const local=t-starts[i];
      if(i>0&&local<0.16){ // hard fast cut, tiny blend
        drawBeat(ctx,W,H,i-1,beats[i-1].audio.duration-0.01,beats[i-1].audio.duration,t/total);
        ctx.save();ctx.globalAlpha=local/0.16;
        drawBeat(ctx,W,H,i,local,beats[i].audio.duration,t/total);
        ctx.restore();
      }else drawBeat(ctx,W,H,i,local,beats[i].audio.duration,t/total);
      $("prog").value=Math.min(100,t/total*100);
      requestAnimationFrame(frame);
    }
    frame();
  });
  rec.stop();await done;
  beats.forEach(b=>{if(b.media&&b.media.type==="video")try{b.media.el.pause();}catch(e){}});
  outBlob=new Blob(chunks,{type:mime||"video/webm"});
  const v=$("outVid");v.src=URL.createObjectURL(outBlob);v.style.display="block";
  $("dlBtn").disabled=false;
  $("prog").style.display="none";
  step(4,"done");
  log("Render complete: "+(outBlob.size/1048576).toFixed(1)+" MB "+outExt.toUpperCase()+".","g");
}
$("dlBtn").onclick=()=>{
  if(!outBlob)return;
  const a=document.createElement("a");
  a.href=URL.createObjectURL(outBlob);
  a.download=(title||"empty-aisle").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")+"."+outExt;
  a.click();log("Download started.","g");
};

/* ---------- one click: the whole pipeline ---------- */
let running=false;
$("autoBtn").onclick=async()=>{
  if(running)return;
  const btn=$("autoBtn"),status=$("autoStatus");
  // Resume support: if a previous run already wrote a script for this
  // topic and only voice/render remain, keep it. Otherwise start fresh.
  const stages=[];
  if(!beats.length)stages.push(["Step 1 of 4 · Writing the script...",genScript]);
  if(stages.length||!stockDone)
    stages.push(["Step 2 of 4 · Fetching stock media...",genStock]);
  stages.push(["Step 3 of 4 · Generating the narrator voice... (quota waits are automatic)",genVoice]);
  stages.push(["Step 4 of 4 · Rendering the final video... keep this tab open",renderVideo]);
  running=true;btn.disabled=true;btn.textContent="⏳ Making your video...";
  try{
    for(const [label,fn] of stages){
      status.textContent=label;log("▶ "+label,"g");
      await fn();
    }
    status.textContent="✅ Your video is ready. Click Download video below.";
    log("✅ Done — your video is ready to download.","g");
    $("dlBtn").scrollIntoView({behavior:"smooth",block:"center"});
  }catch(e){
    status.textContent="❌ "+e.message;
    log("❌ "+e.message,"e");
    log("Fix the issue above, then click Generate Video again — finished work is kept and resumes.");
  }
  running=false;btn.disabled=false;btn.textContent="🚀 Generate Video";
};
$("topic").addEventListener("input",()=>{beats=[];title="";thumbText="";stockDone=false;[1,2,3,4].forEach(n=>step(n,""));drawIdle();});
drawIdle();
log("Ready. Enter a topic and click Generate Video — script, stock, voice and render all happen automatically.");
