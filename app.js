const THEMES=[["Índigo",250],["Océano",200],["Esmeralda",150],["Bosque",120],["Limón",70],["Ámbar",40],["Fuego",15],["Rosa",335],["Violeta",285],["Cian",180],["Menta",165],["Atardecer",25]];
const $=id=>document.getElementById(id),root=document.documentElement;
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const store={get:(k,d)=>{try{return localStorage.getItem(k)??d}catch{return d}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch{}}};

// Temas y modo noche
THEMES.forEach(([n],i)=>$("theme").add(new Option(`🎨 ${n}`,i)));
function applyTheme(i){root.style.setProperty("--h",THEMES[i][1]);$("theme").value=i;store.set("theme",i)}
function applyMode(m){root.dataset.mode=m;$("mode").textContent=m=="dark"?"☀️":"🌙";store.set("mode",m)}
$("theme").onchange=e=>applyTheme(e.target.value);
$("mode").onclick=()=>applyMode(root.dataset.mode=="dark"?"light":"dark");
applyTheme(store.get("theme",0));
applyMode(store.get("mode",matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"));

// Secciones
const sections=[...new Set(QUESTIONS.map(q=>q[0]))];
sections.forEach(s=>$("section").add(new Option(s,s)));
$("kind").onchange=()=>$("secWrap").classList.toggle("hidden",$("kind").value=="random");

// Quiz
let set=[],idx=0,score=0,wrong=[];
const show=id=>["menu","quiz","result"].forEach(x=>$(x).classList.toggle("hidden",x!=id));
$("start").onclick=()=>{
  const pool=$("kind").value=="random"?QUESTIONS:QUESTIONS.filter(q=>q[0]==$("section").value);
  set=shuffle(pool).slice(0,+$("count").value);idx=score=0;wrong=[];show("quiz");render();
};
function render(){
  const [sec,q,opts]=set[idx];
  $("prog").textContent=`Pregunta ${idx+1}/${set.length}`;$("tag").textContent=sec;$("q").textContent=q;
  $("next").classList.add("hidden");$("opts").innerHTML="";
  shuffle(opts).forEach(o=>{
    const b=document.createElement("button");b.textContent=o;
    b.onclick=()=>answer(b,o===opts[0]);$("opts").append(b);
  });
}
function answer(btn,ok){
  [...$("opts").children].forEach(b=>{b.disabled=true;if(b.textContent===set[idx][2][0])b.classList.add("ok")});
  if(ok)score++;else{btn.classList.add("bad");wrong.push(set[idx])}
  $("next").textContent=idx+1<set.length?"Siguiente →":"Ver resultado";$("next").classList.remove("hidden");
}
$("next").onclick=()=>{if(++idx<set.length)render();else finish()};
function finish(){
  show("result");
  $("score").textContent=`${score}/${set.length} correctas (${Math.round(score/set.length*100)}%) ${score==set.length?"🏆":score>=set.length/2?"👍":"💪"}`;
  $("review").innerHTML=wrong.length?"<h3>A repasar:</h3>"+wrong.map(w=>`<div class="rv w"><b>${w[1]}</b><br>✅ ${w[2][0]}<br><small>${w[0]}</small></div>`).join(""):"<p>¡Sin errores! 🎉</p>";
}
$("again").onclick=()=>show("menu");

// Lofi generativo (Web Audio, sin copyright)
let ac,master,timer,playing=false,step=0,nextT=0;
const CH=[[50,53,57,60],[43,47,50,53],[48,52,55,59],[45,48,52,55]]; // Dm7 G7 Cmaj7 Am7
const hz=m=>440*2**((m-69)/12);
function noiseBuf(){const b=ac.createBuffer(1,ac.sampleRate,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return b}
function tone(f,t,dur,type,g,lp){
  const o=ac.createOscillator(),e=ac.createGain(),fl=ac.createBiquadFilter();
  o.type=type;o.frequency.value=f;fl.type="lowpass";fl.frequency.value=lp;
  e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(g,t+.05);e.gain.exponentialRampToValueAtTime(.001,t+dur);
  o.connect(fl).connect(e).connect(master);o.start(t);o.stop(t+dur+.1);
}
function hit(t,kind){
  const s=ac.createBufferSource(),e=ac.createGain(),f=ac.createBiquadFilter();s.buffer=noise;
  f.type=kind=="hat"?"highpass":"lowpass";f.frequency.value=kind=="hat"?7000:kind=="snare"?1800:150;
  e.gain.setValueAtTime(kind=="hat"?.05:.3,t);e.gain.exponentialRampToValueAtTime(.001,t+(kind=="hat"?.05:.18));
  s.connect(f).connect(e).connect(master);s.start(t);s.stop(t+.3);
  if(kind=="kick"){const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(120,t);o.frequency.exponentialRampToValueAtTime(40,t+.15);g.gain.setValueAtTime(.7,t);g.gain.exponentialRampToValueAtTime(.001,t+.25);o.connect(g).connect(master);o.start(t);o.stop(t+.3)}
}
let noise;
function schedule(){
  const spb=60/72/2; // corcheas a 72 BPM
  while(nextT<ac.currentTime+.3){
    const bar=Math.floor(step/8)%4,s=step%8,c=CH[bar],sw=s%2?spb*.15:0,t=nextT+sw;
    if(s==0)c.forEach((n,i)=>tone(hz(n+12),t+i*.03,spb*8,"triangle",.07,1200));
    if(s==0||s==4)tone(hz(c[0]-12),t,spb*3,"sine",.25,300);
    if(s==0||s==5)hit(t,"kick");if(s==2||s==6)hit(t,"snare");hit(t,"hat");
    if(Math.random()<.35)tone(hz(c[Math.random()*4|0]+24),t,spb*2,"sine",.05,2500);
    nextT+=spb;step++;
  }
}
function start(){
  if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=$("vol").value;
    const lp=ac.createBiquadFilter();lp.type="lowpass";lp.frequency.value=3500;master.connect(lp).connect(ac.destination);
    noise=noiseBuf();const v=ac.createBufferSource(),vg=ac.createGain(),vf=ac.createBiquadFilter(); // crujido de vinilo
    v.buffer=noise;v.loop=true;vf.type="highpass";vf.frequency.value=3000;vg.gain.value=.012;v.connect(vf).connect(vg).connect(master);v.start()}
  ac.resume();nextT=ac.currentTime+.1;timer=setInterval(schedule,100);playing=true;$("music").textContent="⏸ Lofi";
}
function stop(){clearInterval(timer);ac.suspend();playing=false;$("music").textContent="🎧 Lofi"}
$("music").onclick=()=>playing?stop():start();
$("vol").oninput=e=>{if(master)master.gain.value=e.target.value};
