"use strict";
const $=id=>document.getElementById(id);
const logEl=$("log");
function log(m,cls){const d=document.createElement("div");if(cls)d.className=cls;d.textContent=m;logEl.appendChild(d);logEl.scrollTop=logEl.scrollHeight;}
function step(n,state){const e=$("st"+n);e.className="step"+(state?" "+state:"");}
let mode="long"; // long | short
let beats=[];    // {narration,onScreen,query,bigNumber,sfx,audio:AudioBuffer,media:{type,el}}
let title="",thumbText="",cta="";
let actx=null,outBlob=null,outExt="webm";
function AC(){if(!actx)actx=new (window.AudioContext||window.webkitAudioContext)();if(actx.state==="suspended")actx.resume();return actx;}
const keys=()=>({gemini:$("kGemini").value.trim(),pexels:$("kPexels").value.trim(),pixabay:$("kPixabay").value.trim()});

/* ---------- keys ---------- */
function loadKeys(){try{const k=JSON.parse(localStorage.getItem("eaf_keys")||"{}");
  $("kGemini").value=k.gemini||"";$("kPexels").value=k.pexels||"";$("kPixabay").value=k.pixabay||"";}catch(e){}
  keyPill();}
function keyPill(){const k=keys();const n=[k.gemini,k.pexels,k.pixabay].filter(Boolean).length;
  $("keyPill").textContent="keys: "+n+"/3 set";$("keyPill").className="pill"+(n?" ok":"");}
$("saveKeys").onclick=()=>{localStorage.setItem("eaf_keys",JSON.stringify(keys()));keyPill();log("Keys saved in this browser only.","g");};
$("clearKeys").onclick=()=>{localStorage.removeItem("eaf_keys");$("kGemini").value=$("kPexels").value=$("kPixabay").value="";keyPill();log("Keys cleared.");};
loadKeys();

/* ---------- mode ---------- */
function setMode(m){mode=m;$("mLong").className=m==="long"?"on":"";$("mShort").className=m==="short"?"on":"";
  const cv=$("cv");if(m==="long"){cv.width=1920;cv.height=1080;}else{cv.width=1080;cv.height=1920;}
  drawIdle();}
$("mLong").onclick=()=>setMode("long");$("mShort").onclick=()=>setMode("short");

/* ---------- script (Gemini + yt-script / yt-retention rules) ---------- */
const RULES=`You write scripts for "Empty Aisle", a faceless YouTube channel about famous business/company collapses, for a USA audience, in very simple English that Indians and Americans both understand easily.
RETENTION RULES (follow strictly):
- First 15 seconds is everything: confirm the title's promise, open a question the viewer cannot close, prove the payoff exists. Start with the most shocking true number or fact. No channel intro, no "welcome", no subscribe pitch early.
- 0:15-0:45 turn: say in one sentence what this video will prove, then start proving it.
- Body: ONE idea per beat. Every beat must have something visual on screen. Re-hook every 30-45 seconds with a new number, twist or open loop ("but that was not the real killer...").
- Payoff: explicitly deliver what the hook promised near the end.
- Close: ONE ask only.
- Never invent numbers. Use only well-known, widely reported facts. If unsure of an exact figure, say "about" or "more than".
- Short sentences. Spoken style. Numbers written so they can be read aloud.`;
async function genScript(){
  const k=keys(),topic=$("topic").value.trim();
  if(!k.gemini)return log("Pehle Gemini key save karo (Settings).","e");
  if(!topic)return log("Topic likho pehle.","e");
  step(1,"on");$("genScript").disabled=true;
  const long=mode==="long";
  const spec=long
    ?"LONG video 4-6 minutes: 16-20 beats, total narration 650-850 words (about 150 words/minute). CTA: ask viewers to comment which failed brand to cover next."
    :"SHORT about 55 seconds, vertical: 7-9 beats, total narration 130-150 words, complete story inside the Short itself. First beat = huge shocking number. CTA exactly platform-neutral: follow for more + comment below if you want the detailed video. Never say subscribe, never say channel name in CTA.";
  const prompt=RULES+"\n\nTopic: "+topic+($("extra").value.trim()?"\nExtra: "+$("extra").value.trim():"")+
   "\nFormat: "+spec+
   `\nReturn ONLY valid JSON, no markdown, shape:
{"title":"searchable curiosity title with brand + fatal number","thumbnailText":"MAX 3 WORDS, different from title","cta":"closing line","beats":[{"narration":"spoken words","onScreen":"short label shown on screen","stockQuery":"2-4 word Pexels search, generic visual e.g. empty restaurant night","bigNumber":"optional like -$76M or 700 or empty string","sfx":"none|ting|notification|impact"}]}
Use sfx ting when money is counted/paid, notification for breaking-news moments, impact for shocking reveals. Max 4 sfx total.`;
  try{
    log("Gemini se script likhwa raha hoon…");
    const r=await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",{
      method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":k.gemini},
      body:JSON.stringify({contents:[{parts:[{text:prompt}]}],
        generationConfig:{temperature:0.8,responseMimeType:"application/json"}})});
    if(!r.ok)throw new Error("Gemini "+r.status+": "+(await r.text()).slice(0,200));
    const j=await r.json();
    const txt=j.candidates[0].content.parts.map(p=>p.text||"").join("");
    const data=JSON.parse(txt.replace(/^```json?|```$/g,"").trim());
    title=data.title||topic;thumbText=data.thumbnailText||"";cta=data.cta||"";
    beats=(data.beats||[]).map(b=>({narration:b.narration||"",onScreen:b.onScreen||"",query:b.stockQuery||topic,bigNumber:b.bigNumber||"",sfx:b.sfx||"none",audio:null,media:null}));
    if(!beats.length)throw new Error("Script empty aaya, dobara try karo.");
    log("Title: "+title,"g");log("Thumbnail text: "+thumbText);
    renderBeats();step(1,"done");
  }catch(e){log("Script error: "+e.message,"e");step(1,"");}
  $("genScript").disabled=false;
}
$("genScript").onclick=genScript;

$("useOwn").onclick=()=>{
  const parts=$("ownScript").value.split(/\n\s*\n/).map(s=>s.trim()).filter(Boolean);
  if(!parts.length)return log("Script paste karo pehle.","e");
  title=$("topic").value.trim()||"Empty Aisle";thumbText="";cta="";
  beats=parts.map(p=>({narration:p,onScreen:"",query:$("topic").value.trim()||"empty store",bigNumber:"",sfx:"none",audio:null,media:null}));
  renderBeats();step(1,"done");log(parts.length+" beats ready (apni script).","g");
};
$("demoBtn").onclick=()=>{
  title="Party City Closed 700 Stores in 60 Days";thumbText="700 STORES GONE";
  cta="Want the full detailed video? Comment below, and follow for more.";
  const d=[
   ["Seven hundred stores. Gone. In just sixty days.","700 STORES GONE","birthday party balloons","700","impact"],
   ["Party City was America's birthday store for almost forty years.","40 YEARS","birthday cake party","","none"],
   ["But in January 2023, it filed for bankruptcy the first time.","BANKRUPT #1","closed store sign","","notification"],
   ["It survived, but with one billion dollars of loans still on its back.","$1 BILLION DEBT","counting money dollars","$1B","ting"],
   ["Then helium got expensive, and balloons stopped making money.","HELIUM CRISIS","balloons sky","","none"],
   ["Sales fell twenty one percent in a single quarter.","-21% SALES","stock chart falling red","-21%","impact"],
   ["In December 2024, bankruptcy came again. This time, no rescue.","BANKRUPT #2","empty retail store","","notification"],
   ["By February 2025, every single store was dark. The party was over.","THE END","empty parking lot night","0","none"],
   ["Want the full detailed video? Comment below, and follow for more.","COMMENT BELOW","city night lights","","none"]];
  beats=d.map(x=>({narration:x[0],onScreen:x[1],query:x[2],bigNumber:x[3],sfx:x[4],audio:null,media:null}));
  if(mode==="long")setMode("short");
  renderBeats();step(1,"done");log("Demo script loaded (Party City Short). Voice ke liye Gemini key chahiye; stock bina key ke bhi chalega.","g");
};

function renderBeats(){
  const box=$("beats");box.innerHTML="";
  const words=beats.reduce((a,b)=>a+b.narration.split(/\s+/).length,0);
  $("beatInfo").textContent=beats.length+" beats · ~"+words+" words · ~"+Math.round(words/2.5)+" sec";
  beats.forEach((b,i)=>{
    const d=document.createElement("div");d.className="beat";
    d.innerHTML=`<div class="n">BEAT ${i+1} ${b.audio?"· 🔊 "+b.audio.duration.toFixed(1)+"s":""} ${b.media?"· 🎞 "+b.media.type:""}</div>
      <textarea rows="2" data-f="narration"></textarea>
      <div class="meta">
        <input data-f="query" placeholder="stock search">
        <input data-f="bigNumber" placeholder="big number">
        <select data-f="sfx"><option>none</option><option>ting</option><option>notification</option><option>impact</option></select>
      </div>
      <input data-f="onScreen" placeholder="on-screen label" style="margin-top:8px">`;
    d.querySelectorAll("[data-f]").forEach(el=>{
      el.value=b[el.dataset.f]||"";
      el.oninput=()=>{b[el.dataset.f]=el.value;if(el.dataset.f==="narration")b.audio=null;};
    });
    box.appendChild(d);
  });
  $("genVoice").disabled=$("genStock").disabled=!beats.length;
  updateRenderBtn();drawIdle();
}
function updateRenderBtn(){
  const ready=beats.length&&beats.every(b=>b.audio);
  $("renderBtn").disabled=!ready;$("previewBtn").disabled=!ready;
}

/* ---------- voice (Gemini TTS, Charon, per beat for exact timing) ---------- */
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
    body:JSON.stringify({contents:[{parts:[{text:"Say in a deep dramatic documentary narrator voice, fast energetic pace, short pauses, like a viral YouTube narrator:\n"+text}]}],
      generationConfig:{responseModalities:["AUDIO"],
        speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:"Charon"}}}}})});
  if(!r.ok)throw new Error("TTS "+r.status+": "+(await r.text()).slice(0,180));
  const j=await r.json();
  const part=j.candidates[0].content.parts.find(p=>p.inlineData);
  if(!part)throw new Error("TTS audio nahi aaya");
  const rate=parseInt((part.inlineData.mimeType.match(/rate=(\d+)/)||[])[1]||"24000",10);
  return b64ToBuf(part.inlineData.data,rate);
}
$("genVoice").onclick=async()=>{
  const k=keys();if(!k.gemini)return log("Gemini key chahiye voice ke liye.","e");
  step(2,"on");$("genVoice").disabled=true;
  try{
    for(let i=0;i<beats.length;i++){
      if(beats[i].audio)continue;
      log("Voice beat "+(i+1)+"/"+beats.length+"…");
      beats[i].audio=await ttsBeat(beats[i].narration,k.gemini);
    }
    const tot=beats.reduce((a,b)=>a+b.audio.duration,0);
    log("Voice ready. Total "+tot.toFixed(1)+" sec.","g");step(2,"done");renderBeats();
  }catch(e){log("Voice error: "+e.message+" (free quota khatm ho sakta hai — kal ya kuch der baad try karo)","e");step(2,"");}
  $("genVoice").disabled=false;updateRenderBtn();
};
$("previewBtn").onclick=()=>{
  const c=AC();let t=c.currentTime+0.1;
  beats.forEach(b=>{if(!b.audio)return;const s=c.createBufferSource();s.buffer=b.audio;s.connect(c.destination);s.start(t);t+=b.audio.duration;});
  log("Voice preview chal raha hai…");
};

/* ---------- stock (Pexels -> Pixabay -> Openverse -> Wikimedia -> gradient; last two need no key) ---------- */
async function pexelsVideo(q,k,orient){
  const r=await fetch("https://api.pexels.com/videos/search?per_page=4&orientation="+orient+"&query="+encodeURIComponent(q),
    {headers:{Authorization:k}});
  if(!r.ok)throw new Error("Pexels "+r.status);
  const j=await r.json();if(!j.videos||!j.videos.length)return null;
  const v=j.videos[Math.floor(Math.random()*Math.min(3,j.videos.length))];
  const files=v.video_files.filter(f=>f.width<=1920).sort((a,b)=>b.width-a.width);
  return (files[0]||v.video_files[0]).link;
}
async function pexelsPhoto(q,k,orient){
  const r=await fetch("https://api.pexels.com/v1/search?per_page=4&orientation="+orient+"&query="+encodeURIComponent(q),
    {headers:{Authorization:k}});
  if(!r.ok)throw new Error("Pexels "+r.status);
  const j=await r.json();if(!j.photos||!j.photos.length)return null;
  return j.photos[0].src.large2x||j.photos[0].src.large;
}
async function pixabayVideo(q,k){
  const r=await fetch("https://pixabay.com/api/videos/?per_page=4&key="+encodeURIComponent(k)+"&q="+encodeURIComponent(q));
  if(!r.ok)throw new Error("Pixabay "+r.status);
  const j=await r.json();if(!j.hits||!j.hits.length)return null;
  const v=j.hits[0].videos;return (v.medium||v.small||v.large).url;
}

async function fetchRetry(u){let r=await fetch(u);
  if(r.status===429){await new Promise(res=>setTimeout(res,4000));r=await fetch(u);}return r;}
async function openverseImages(q,orient){
  const r=await fetchRetry("https://api.openverse.org/v1/images/?q="+encodeURIComponent(q)+
    "&license_type=commercial&size=large&page_size=10");
  if(!r.ok)throw new Error("Openverse "+r.status);
  const j=await r.json();
  return (j.results||[]).filter(x=>x.url&&(x.width||0)>=800)
    .sort((a,b)=>{const ok=x=>orient==="landscape"?(x.width>=x.height):(x.height>=x.width);
      return (ok(b)-ok(a))||((b.width||0)-(a.width||0));})
    .map(x=>x.url).slice(0,5);
}
async function wikimediaImages(q,orient){
  const u="https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrlimit=10"+
    "&gsrsearch="+encodeURIComponent(q+" filetype:bitmap")+
    "&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=1920&format=json&origin=*";
  const r=await fetchRetry(u);
  if(!r.ok)throw new Error("Wikimedia "+r.status);
  const j=await r.json(),pages=Object.values((j.query||{}).pages||{});
  return pages.map(pg=>(pg.imageinfo||[])[0]).filter(x=>x&&/image\/(jpeg|png)/.test(x.mime||"")&&(x.width||0)>=800)
    .sort((a,b)=>{const ok=x=>orient==="landscape"?(x.width>=x.height):(x.height>=x.width);
      return (ok(b)-ok(a))||((b.width||0)-(a.width||0));})
    .map(x=>x.thumburl||x.url).slice(0,5);
}
function loadMedia(url,type){
  return new Promise((res,rej)=>{
    if(type==="video"){
      const v=document.createElement("video");
      v.crossOrigin="anonymous";v.muted=true;v.loop=true;v.playsInline=true;v.preload="auto";
      v.oncanplaythrough=()=>res({type,el:v});v.onerror=()=>rej(new Error("video load fail"));
      v.src=url;setTimeout(()=>res({type,el:v}),6000);
    }else{
      const im=new Image();im.crossOrigin="anonymous";
      im.onload=()=>res({type,el:im});im.onerror=()=>rej(new Error("image load fail"));im.src=url;
    }
  });
}
$("genStock").onclick=async()=>{
  const k=keys(),orient=mode==="long"?"landscape":"portrait";
  if(!k.pexels&&!k.pixabay)log("Pexels/Pixabay key nahi hai — free no-key stock (Openverse + Wikimedia) use hoga.","g");
  step(3,"on");$("genStock").disabled=true;
  for(let i=0;i<beats.length;i++){
    const q=beats[i].query||title;let done=false;
    log("Stock beat "+(i+1)+": "+q);
    const tries=[];
    if(k.pexels)tries.push(["Pexels video",async()=>{const u=await pexelsVideo(q,k.pexels,orient);return u?[u]:[];},"video"]);
    if(k.pixabay)tries.push(["Pixabay video",async()=>{const u=await pixabayVideo(q,k.pixabay);return u?[u]:[];},"video"]);
    tries.push(["Openverse image",()=>openverseImages(q,orient),"image"]);
    tries.push(["Wikimedia image",()=>wikimediaImages(q,orient),"image"]);
    for(const [name,fn,type] of tries){
      if(done)break;
      try{
        for(const u of await fn()){
          try{beats[i].media=await loadMedia(u,type);done=true;log("  beat "+(i+1)+": "+name);break;}
          catch(e){/* CORS/load fail: next candidate */}
        }
      }catch(e){log("  beat "+(i+1)+" "+name+" fail: "+e.message,"e");}
    }
    if(!done){beats[i].media=null;log("  beat "+(i+1)+": stock nahi mila, gradient scene lagega.");}
  }
  log("Stock ready.","g");step(3,"done");$("genStock").disabled=false;renderBeats();
};

/* ---------- SFX + BGM (synthesized, royalty-free) ---------- */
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
function cover(ctx,el,W,H,zoom){
  const iw=el.videoWidth||el.naturalWidth,ih=el.videoHeight||el.naturalHeight;
  if(!iw||!ih)return false;
  const s=Math.max(W/iw,H/ih)*zoom,dw=iw*s,dh=ih*s;
  ctx.drawImage(el,(W-dw)/2,(H-dh)/2,dw,dh);return true;
}
function gradScene(ctx,W,H,i){
  const hues=[[18,10,28],[8,20,32],[32,10,10],[10,26,18],[24,18,6]];
  const h=hues[i%hues.length],g=ctx.createLinearGradient(0,0,W,H);
  g.addColorStop(0,`rgb(${h[0]*2},${h[1]*2},${h[2]*2})`);g.addColorStop(1,"#050507");
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  ctx.fillStyle="rgba(255,176,32,.07)";
  ctx.beginPath();ctx.arc(W*0.82,H*0.2,W*0.28,0,7);ctx.fill();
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
function drawBeat(ctx,W,H,i,localT,beatDur,globalP){
  const b=beats[i],p=beatDur?localT/beatDur:0;
  ctx.save();
  if(b.media&&b.media.el){if(!cover(ctx,b.media.el,W,H,1.04+p*0.07))gradScene(ctx,W,H,i);}
  else gradScene(ctx,W,H,i);
  // dark gradients
  let g=ctx.createLinearGradient(0,H*0.45,0,H);
  g.addColorStop(0,"rgba(0,0,0,0)");g.addColorStop(1,"rgba(0,0,0,.88)");
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  g=ctx.createLinearGradient(0,0,0,H*0.22);
  g.addColorStop(0,"rgba(0,0,0,.55)");g.addColorStop(1,"rgba(0,0,0,0)");
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H*0.22);
  const u=W/1920; // scale unit
  // brand
  ctx.fillStyle="rgba(255,176,32,.95)";ctx.font=`800 ${30*u+10}px Inter,system-ui,sans-serif`;
  ctx.textAlign="left";ctx.fillText("EMPTY AISLE",44*u+10,58*u+14);
  // on-screen label pill
  if(b.onScreen){
    ctx.font=`800 ${34*u+12}px Inter,system-ui,sans-serif`;
    const tw=ctx.measureText(b.onScreen).width,px=44*u+10,py=H*0.14;
    ctx.fillStyle="rgba(255,59,48,.92)";
    roundRect(ctx,px,py,tw+44*u+16,58*u+18,14*u+5);ctx.fill();
    ctx.fillStyle="#fff";ctx.fillText(b.onScreen,px+22*u+8,py+40*u+13);
  }
  // big animated counter
  if(b.bigNumber){
    const cp=Math.min(1,localT/1.25);
    const scale=0.7+0.3*(1-Math.pow(1-cp,3));
    ctx.save();ctx.translate(W/2,H*0.40);ctx.scale(scale,scale);
    ctx.textAlign="center";ctx.font=`900 ${170*u+40}px Inter,system-ui,sans-serif`;
    ctx.lineWidth=14*u+4;ctx.strokeStyle="rgba(0,0,0,.85)";
    const txt=counterText(b.bigNumber,cp);
    ctx.strokeText(txt,0,0);ctx.fillStyle="#ffb020";ctx.fillText(txt,0,0);
    ctx.restore();
  }
  // notification graphic
  if(b.sfx==="notification"&&localT<2.2){
    const slide=Math.min(1,localT/0.35),bw=Math.min(W*0.72,760*u+200),bh=104*u+34;
    const x=W-bw-40*u-8+(1-slide)*(bw+60),y=96*u+30;
    ctx.fillStyle="rgba(18,18,24,.92)";roundRect(ctx,x,y,bw,bh,20*u+6);ctx.fill();
    ctx.strokeStyle="rgba(255,255,255,.25)";ctx.lineWidth=2;ctx.stroke();
    ctx.fillStyle="#ff3b30";ctx.beginPath();ctx.arc(x+52*u+14,y+bh/2,26*u+8,0,7);ctx.fill();
    ctx.fillStyle="#fff";ctx.font=`900 ${34*u+12}px Inter,system-ui,sans-serif`;ctx.textAlign="center";
    ctx.fillText("!",x+52*u+14,y+bh/2+13*u+5);
    ctx.textAlign="left";ctx.font=`800 ${32*u+11}px Inter,system-ui,sans-serif`;
    ctx.fillText("BREAKING NEWS",x+100*u+26,y+bh/2-6);
    ctx.fillStyle="#9a958c";ctx.font=`600 ${26*u+9}px Inter,system-ui,sans-serif`;
    ctx.fillText("now",x+100*u+26,y+bh/2+34*u+11);
  }
  // captions, word highlight by progress
  const words=b.narration.split(/\s+/);
  ctx.font=`800 ${52*u+16}px Inter,system-ui,sans-serif`;ctx.textAlign="center";
  const lines=wrap(ctx,b.narration,W*0.88),lh=66*u+20;
  let y=H-70*u-30-(lines.length-1)*lh,wi=0;
  const spoken=Math.floor(p*words.length);
  lines.forEach(line=>{
    const lw=line.split(/\s+/);let x=W/2-ctx.measureText(line).width/2;
    ctx.textAlign="left";
    lw.forEach(w=>{
      ctx.lineWidth=9*u+3;ctx.strokeStyle="rgba(0,0,0,.9)";
      ctx.strokeText(w,x,y);
      ctx.fillStyle=wi<spoken?"#ffb020":"#ffffff";
      ctx.fillText(w,x,y);
      x+=ctx.measureText(w+" ").width;wi++;
    });
    y+=lh;
  });
  // progress bar
  ctx.fillStyle="rgba(255,255,255,.22)";ctx.fillRect(0,H-8,W,8);
  ctx.fillStyle="#ff3b30";ctx.fillRect(0,H-8,W*Math.min(1,globalP),8);
  ctx.restore();
}
function roundRect(ctx,x,y,w,h,r){
  ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);
  ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();
}
function drawIdle(){
  const cv=$("cv"),ctx=cv.getContext("2d"),W=cv.width,H=cv.height;
  gradScene(ctx,W,H,0);
  ctx.textAlign="center";ctx.fillStyle="#ffb020";
  ctx.font=`800 ${W*0.02+12}px Inter,system-ui,sans-serif`;
  ctx.fillText("E M P T Y   A I S L E",W/2,H*0.44);
  ctx.fillStyle="#f4f1ea";ctx.font=`900 ${W*0.045+18}px Inter,system-ui,sans-serif`;
  wrap(ctx,title||"Video Factory",W*0.85).forEach((l,i)=>ctx.fillText(l,W/2,H*0.52+i*(W*0.055+22)));
  if(thumbText){ctx.fillStyle="#ff3b30";ctx.font=`900 ${W*0.035+14}px Inter,system-ui,sans-serif`;
    ctx.fillText(thumbText,W/2,H*0.66);}
}

/* ---------- render (canvas + MediaRecorder, real-time) ---------- */
$("renderBtn").onclick=async()=>{
  if(!beats.length||!beats.every(b=>b.audio))return;
  step(4,"on");$("renderBtn").disabled=true;$("dlBtn").disabled=true;
  const cv=$("cv"),ctx=cv.getContext("2d"),W=cv.width,H=cv.height;
  const c=AC(),dest=c.createMediaStreamDestination();
  const total=beats.reduce((a,b)=>a+b.audio.duration,0);
  const starts=[];let acc=0;
  beats.forEach(b=>{starts.push(acc);acc+=b.audio.duration;});
  // play stock videos
  beats.forEach(b=>{if(b.media&&b.media.type==="video"){try{b.media.el.currentTime=0;b.media.el.play();}catch(e){}}});
  const stream=cv.captureStream(30);
  dest.stream.getAudioTracks().forEach(t=>stream.addTrack(t));
  const mimes=["video/mp4;codecs=avc1,mp4a.40.2","video/mp4","video/webm;codecs=vp9,opus","video/webm;codecs=vp8,opus","video/webm"];
  const mime=mimes.find(m=>window.MediaRecorder&&MediaRecorder.isTypeSupported(m))||"";
  outExt=mime.includes("mp4")?"mp4":"webm";
  const rec=new MediaRecorder(stream,{mimeType:mime||undefined,videoBitsPerSecond:12000000,audioBitsPerSecond:192000});
  const chunks=[];rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
  const done=new Promise(r=>rec.onstop=r);
  log("Render shuru: "+total.toFixed(0)+" sec, format "+outExt.toUpperCase()+". Tab khula rakho…");
  $("prog").style.display="block";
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
      // crossfade from previous beat in first 0.35s
      if(i>0&&local<0.35){
        drawBeat(ctx,W,H,i-1,beats[i-1].audio.duration-0.01,beats[i-1].audio.duration,t/total);
        ctx.save();ctx.globalAlpha=local/0.35;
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
  const url=URL.createObjectURL(outBlob);
  const v=$("outVid");v.src=url;v.style.display="block";
  $("dlBtn").disabled=false;$("renderBtn").disabled=false;
  $("prog").style.display="none";
  step(4,"done");step(5,"done");
  log("Render complete: "+(outBlob.size/1048576).toFixed(1)+" MB "+outExt.toUpperCase()+". Download kar lo.","g");
};
$("dlBtn").onclick=()=>{
  if(!outBlob)return;
  const a=document.createElement("a");
  a.href=URL.createObjectURL(outBlob);
  a.download=(title||"empty-aisle").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")+"."+outExt;
  a.click();log("Download shuru.","g");
};
drawIdle();
log("Ready. Keys save karo, topic dalo, script generate karo. Ya Demo dabao bina keys ke dekhne ke liye.");
