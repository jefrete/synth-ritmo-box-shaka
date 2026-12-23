// ===== v9: Estudio (capas, azar por parte, cajas, fills y estilos) =====
(()=>{
const el=(t,x={},...h)=>{const n=Object.assign(document.createElement(t),x);n.append(...h);return n};
const rnd=a=>a[Math.floor(Math.random()*a.length)];
const css=el('style');css.textContent=`.tabs{grid-template-columns:repeat(5,1fr)}
.tabs button{letter-spacing:0;padding:6px 2px}
#est .f{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:8px}
#est h2{margin-top:14px}
#est .capa{display:grid;grid-template-columns:96px 40px 1fr 1fr;gap:8px;align-items:center;margin-bottom:6px}
#est .capa label{display:flex;gap:6px;align-items:center}
#est button[aria-pressed=true]{background:var(--led);color:var(--ink2)}
#est .bajo{display:grid;grid-template-columns:repeat(8,1fr);gap:4px}
@media(max-width:560px){#est .capa{grid-template-columns:1fr 40px}}`;
document.head.append(css);

// --- sonidos nuevos ---
const NUEVOS={
 cs80:{n:'Metal Vangelis',uni:3,spr:10,cut:1200,res:2,env:55,fdec:1.4,a:.18,d:.8,s:.8,r:1.3,vib:9},
 dark:{n:'Bajo Darksynth',uni:2,spr:8,oct2:-1,sub:45,noi:2,cut:650,res:6,env:65,fdec:.16,a:.003,d:.2,s:.55,r:.08},
 chip:{n:'Chip cuadrada',w1:'square',w2:'square',det2:0,cut:12000,a:.002,d:.05,s:.7,r:.03},
 chiptri:{n:'Chip triángulo',w1:'triangle',w2:'triangle',det2:0,cut:12000,a:.002,d:.05,s:.9,r:.03}
};
for(const k in NUEVOS){INST[k]=mk(NUEVOS[k]);[$('waveSel'),kb].forEach(s=>s.add(new Option(NUEVOS[k].n,k)))}

// --- cajas de ritmo (recreaciones sintetizadas, no samples) ---
// bombo [f0,f1,largo,click] caja [tono,filtro,largo,cuerpo] hat [afinación,filtro,largo] palma [filtro,largo]
const CAJAS={
 'TR-808':{b:[120,42,.7,.03],c:[190,1500,.16,.3],h:[1,8000,.05],p:[1000,.18]},
 'TR-909':{b:[200,48,.4,.25],c:[230,2000,.22,.35],h:[1.1,7500,.08],p:[1200,.16]},
 'LinnDrum':{b:[140,55,.25,.12],c:[210,1200,.18,.45],h:[.9,6000,.05],p:[1100,.12]},
 'DMX':{b:[130,50,.32,.1],c:[185,900,.2,.4],h:[.8,5500,.07],p:[900,.17]},
 'SP-1200':{b:[150,50,.3,.18],c:[200,800,.17,.5],h:[.7,4500,.06],p:[800,.14]},
 'MPC 60':{b:[145,46,.38,.14],c:[220,1600,.2,.4],h:[.95,6800,.06],p:[1300,.15]},
 'R-8':{b:[170,52,.3,.2],c:[260,2600,.24,.3],h:[1.2,9000,.07],p:[1500,.18]},
 'Gated 80s':{b:[150,45,.4,.15],c:[180,900,.3,.5],h:[1,7000,.05],p:[1000,.22],gate:1},
 '8 bits':{b:[260,40,.15,0],c:[400,3000,.09,.15],h:[1.6,10000,.025],p:[2500,.05]}
};
let caja='TR-909';
hit=function(k,t,v=1){
  const m=DM[k],M=CAJAS[caja];if(!m)return;
  if(humaniza){t+=Math.random()*humaniza*.012;v*=1-Math.random()*humaniza*.35}
  const V=m.vol/100*v,pf=2**(m.pit/12),L=m.len/100,tf=2**((m.ton-50)/50*1.5);
  if(k===7){
    const[a,b,l,cl]=M.b;tono(a*pf,b*pf,t,.95*V,l*L);if(cl)tono(1400*pf,200,t,cl*V,.02);
    pump.gain.cancelScheduledValues(t);pump.gain.setValueAtTime(Math.max(.2,1-P.bombeo/110),t);
    pump.gain.linearRampToValueAtTime(1,t+.24);
  }else if(k===8){
    const[f,hp,l,cu]=M.c;tono(f*pf,f*.7*pf,t,cu*V,l*L*.6,.3);
    golpe(ruido(),t,.45*V,l*L,'highpass',hp*tf,.5);
    if(M.gate){const s=ruido(),g=ac.createGain();s.connect(g);g.connect(drumBus);
      g.gain.setValueAtTime(.16*V,t);g.gain.setValueAtTime(.14*V,t+.2*L);g.gain.linearRampToValueAtTime(0,t+.22*L);
      s.start(t);s.stop(t+.24*L)}
  }else if(k===9){
    const[f,l]=M.p;[0,.011,.023].forEach(x=>golpe(ruido(),t+x,.35*V,(x?l:.03)*L,'bandpass',Math.min(9000,f*tf*pf),.6));
  }else{const[a,hp,l]=M.h;metal(t,.28*V,l*L,0,a*pf,Math.min(12000,hp*tf))}
};

// --- estado ---
const CAPAS=[['b','Bombo',7],['c','Caja',8],['p','Palmas',9],['h','Hi-hat',10],['bj','Bajo'],['ac','Acordes'],['m','Melodía']];
const C={};CAPAS.forEach(([k])=>C[k]={on:true,den:50,vol:80});
let bajo=[...'1.1.1.1.1.1.1.1.'],prog=[0,5,2,6],oct=0,sumar=false;
const S={bj:'dark',ac:'cuerdas',modo:'largo'};
const F={cada:4,tipo:'Toms',largo:4,int:60,vol:80,crash:true,ya:false,activo:false,golpe:false,actual:'Toms'};

const nota=(base,g)=>{const c=clases(),L=c.length;return base+currentRoot+c[g%L]+12*Math.floor(g/L)};

// --- fills ---
const TIPOS=['Toms','Redoble','Trap 808','Toms gated','Break','Arpegio 8 bits','Aleatorio'];
function fill(i,n,t,d){
  const x=(i+1)/n,v=F.vol/100*(.5+.5*x),den=F.int/100,T=F.actual;
  if(T==='Toms'||T==='Toms gated'){
    const f=280-200*x,g=T==='Toms gated';
    tono(f*1.3,f*.7,t,.8*v,g?.22:.3,g?.9:.3);
    if(Math.random()<den)tono(f*1.1,f*.6,t+d/2,.55*v,g?.2:.25,g?.9:.3);
  }else if(T==='Redoble'){
    const r=x>.75&&den>.5?4:x>.4?2:1;for(let j=0;j<r;j++)hit(8,t+d*j/r,v*.7);
  }else if(T==='Trap 808'){
    const r=Math.random()<den?rnd([2,3,4]):1;for(let j=0;j<r;j++)hit(10,t+d*j/r,v);
    if(i===n-1||Math.random()<den*.3)hit(8,t,v);
  }else if(T==='Break'){
    if(Math.random()<.35+den*.4)hit(rnd([7,8,8,9]),t,v);
    if(Math.random()<den*.3)hit(8,t+d/2,v*.4);
  }else for(let j=0;j<2;j++)inst('chip',nota(60,(i*2+j)%12),t+d*j/2,d*.45,v*.7);
}

// --- reloj ---
tick=function(){
  if(!(P.tempo>=1))P.tempo=120;
  if(next<ac.currentTime-.25)next=ac.currentTime+.05;
  for(let q=0;next<ac.currentTime+.1&&q<32;q++){
    const d=60/P.tempo/4,s=step,t=next+(s%2?d*swing:0);
    if(eco)eco.delay.delayTime.setTargetAtTime(d*3,t,.1);
    fxTempo(d);
    if(s===0){
      arpSync(t);vuelta++;
      if(F.golpe&&F.crash)crash(t);F.golpe=false;
      if(sumar&&vuelta>1&&vuelta%4===1){
        const k=['h','bj','c','ac','m','p'].find(k=>!C[k].on);if(k){C[k].on=true;pintar()}}
    }
    if(s===16-F.largo&&(F.ya||(F.cada&&vuelta%F.cada===0))){
      F.activo=true;F.ya=false;F.actual=F.tipo==='Aleatorio'?rnd(TIPOS.slice(0,6)):F.tipo}
    const g=prog[Math.max(0,vuelta-1)%4];
    CAPAS.slice(0,4).forEach(([k,,r])=>{
      if(C[k].on&&grid[r][s]&&!(F.activo&&(r===8||r===9||F.actual==='Break')))hit(r,t,C[k].vol/80)});
    if(C.m.on)for(let r=0;r<7;r++)if(grid[r][s])voice(seqNotes[r]+oct,t,d*1.3,C.m.vol/80);
    if(C.bj.on&&bajo[s]!=='.'){
      const n=bajo[s]==='8'?nota(36,g)+12:nota(36,g+(+bajo[s]-1));
      inst(S.bj,n,t,d*.9,C.bj.vol/80)}
    if(C.ac.on){
      const tr=[0,2,4].map(x=>nota(48,g+x)),v=.45*C.ac.vol/80;
      if(S.modo==='largo'&&s===0)tr.forEach(n=>inst(S.ac,n,t,d*15,v));
      if(S.modo==='pulsos'&&s%4===2)tr.forEach(n=>inst(S.ac,n,t,d*1.5,v));
      if(S.modo==='arpegio')inst(S.ac,tr[s%3]+(s%8>3?12:0),t,d,v*1.6);
    }
    if(F.activo){fill(s-(16-F.largo),F.largo,t,d);if(s===15){F.activo=false;F.golpe=true}}
    setTimeout(()=>mark(s),Math.max(0,(t-ac.currentTime)*1000));
    next+=d;step=(s+1)%16;
    if(rep&&repIni!==null&&step===(repIni+rep)%16)step=repIni;
  }
};

// --- azar por parte ---
function azarCapa(k){
  const den=C[k].den/100,prob=a=>Math.random()<a;
  const r=CAPAS.find(c=>c[0]===k)[2];
  if(r){grid[r].forEach((_,i)=>{
    const fijo=r===7?i%4===0:r===10?i%4===2:(r===8?i%8===4:i===12);
    grid[r][i]=+(fijo||prob(den*(r===10?.8:.25)))})}
  else if(k==='bj')bajo=Array.from({length:16},(_,i)=>prob(i%4?den:.85)?rnd(['1','1','1','5','8','3']):'.');
  else if(k==='ac')prog=[0,...[1,2,3].map(()=>rnd([2,3,4,5,6]))];
  else{
    grid.slice(0,7).forEach(x=>x.fill(0));
    let n=rnd([0,2,4]);const motivo=Array.from({length:8},(_,i)=>{
      if(!prob(i%4?den*.8:.8))return null;n=Math.max(0,Math.min(6,n+rnd([-2,-1,1,2,3])));return n});
    for(let i=0;i<16;i++){let x=motivo[i%8];if(i>11&&prob(.4))x=rnd([0,2,4,null]);if(x!==null)grid[6-x][i]=1}
  }
  draw();pintar();
}

// --- estilos ---
// [tempo, escala, caja, bajo, acordes, modo, melodía, filtro, bombo, caja, palmas, hat, línea de bajo, progresión, fill]
const E={
 'Darksynth':[108,'Frigia (Industrial)','Gated 80s','dark','brass','pulsos','acid',2400,'x...x...x...x...','....x.......x...','................','x.x.x.x.x.x.x.x.','1111111111118111',[0,0,1,6],'Toms gated'],
 'Synthwave':[100,'Menor Natural','LinnDrum','bajo','pad','largo','supersaw',4200,'x.......x.x.....','....x.......x...','................','x.x.x.x.x.x.x.x.','1.1.1.1.1.1.1.1.',[0,5,2,6],'Toms'],
 'Outrun':[118,'Dórica (Funky)','Gated 80s','bajo','cuerdas','largo','lead',5200,'x...x...x...x...','....x.......x...','............x...','..x...x...x...x.','1.811.811.811.81',[0,5,3,4],'Toms gated'],
 'Arcade 8 bits':[140,'Mayor (Jónica)','8 bits','chiptri','chip','arpegio','chip',8000,'x.....x.x.......','....x.......x...','................','x.x.x.x.x.x.x.x.','1.8.1.8.1.8.5.8.',[0,3,4,0],'Arpegio 8 bits'],
 'Consola 16 bits':[128,'Menor Armónica','R-8','pluck','brass','pulsos','pulso',6000,'x..x....x.x.....','....x.......x..x','................','x.xxx.xxx.xxx.xx','1..1..5.1..1..8.',[0,5,3,4],'Redoble'],
 'Vangelis (neón lluvioso)':[72,'Lidia','R-8','pad','cs80','largo','cs80',3000,'x.......x.......','................','................','................','1...............',[0,1,5,3],'Toms'],
 'Daft Punk (French house)':[122,'Dórica (Funky)','TR-909','acid','brass','pulsos','pluck',2600,'x...x...x...x...','................','....x.......x...','..x...x...x...x.','..1..1.8..1..5.8',[0,3,6,2],'Break']
};
function cargar(n){
  const e=E[n];
  if(!e){$('presetSel').onchange({target:{value:n}});$('presetSel').value=n}
  else{
    const[tempo,esc,cj,bj,a,modo,mel,filtro]=e;
    Object.assign(P,{tempo,filtro});
    ['tempo','filtro'].forEach(k=>{$('r-'+k).value=P[k];$('v-'+k).textContent=P[k]});
    currentScale=esc;$('scaleSel').value=esc;updateScaleData();
    currentWave=mel;$('waveSel').value=mel;caja=cj;Object.assign(S,{bj,ac:a,modo});
    e.slice(8,12).forEach((p,i)=>grid[7+i]=[...p].map(c=>+(c==='x')));
    bajo=[...e[12]];prog=[...e[13]];F.tipo=e[14];
    azarCapa('m');apply();
  }
  CAPAS.forEach(([k])=>C[k].on=k==='b');
  draw();pintar();say(n+': arranca solo el bombo. Sumá capas cuando quieras.');
}

// --- interfaz ---
const est=el('section',{id:'est'});
const sel=(txt,ops,val,fn)=>{const s=el('select');ops.forEach(o=>{const[v,n]=[].concat(o);s.add(new Option(n??v,v))});s.value=val;s.onchange=()=>fn(s.value);return el('label',{},txt+' ',s)};
const boton=(txt,fn,p)=>{const b=el('button',{textContent:txt,onclick:fn});if(p!==undefined)b.setAttribute('aria-pressed',p);return b};
const rango=(txt,obj,k)=>el('label',{},txt,el('input',{type:'range',min:0,max:100,value:obj[k],oninput:e=>obj[k]=+e.target.value}));
let estilo='Darksynth';
function pintar(){
  est.innerHTML='';
  const sonidos=Object.keys(INST).map(k=>[k,INST[k].n]);
  est.append(el('h2',{textContent:'Estilo'}),el('div',{className:'f'},
    sel('',[...Object.keys(E),...Object.keys(PRESETS)],estilo,v=>{estilo=v;cargar(v)}),
    boton('Guardar mi mezcla',guardar),boton('Cargar mi mezcla',recuperar)),
   el('h2',{textContent:'Capas'}),el('div',{className:'f'},
    boton('Sumar solas cada 4 compases',()=>{sumar=!sumar;pintar()},sumar)));
  CAPAS.forEach(([k,n])=>est.append(el('div',{className:'capa'},
    boton(n,()=>{C[k].on=!C[k].on;pintar()},C[k].on),
    Object.assign(boton('🎲',()=>azarCapa(k)),{title:'Azar: '+n}),
    rango('Densidad',C[k],'den'),rango('Volumen',C[k],'vol'))));
  est.append(el('h2',{textContent:'Caja de ritmos'}),el('div',{className:'f'},
    sel('Máquina',Object.keys(CAJAS),caja,v=>caja=v),el('small',{textContent:'Afiná cada golpe en Sonido → Batería.'})),
   el('h2',{textContent:'Bajo y acordes'}),el('div',{className:'f'},
    sel('Bajo',sonidos,S.bj,v=>S.bj=v),sel('Acordes',sonidos,S.ac,v=>S.ac=v),
    sel('Forma',['largo','pulsos','arpegio'],S.modo,v=>S.modo=v),
    sel('Melodía',[[0,'Grave'],[12,'Media'],[24,'Aguda']],oct,v=>oct=+v),
    ...prog.map((g,i)=>sel('Compás '+(i+1),[0,1,2,3,4,5,6].map(x=>[x,['I','II','III','IV','V','VI','VII'][x]]),g,v=>prog[i]=+v))));
  const bb=el('div',{className:'bajo'});
  bajo.forEach((c,i)=>bb.append(boton(c,e=>{const o='.1358';bajo[i]=o[(o.indexOf(bajo[i])+1)%5];e.target.textContent=bajo[i]})));
  est.append(bb,el('h2',{textContent:'Fills'}),el('div',{className:'f'},
    sel('Cada',[[0,'Nunca'],[2,'2'],[4,'4'],[8,'8'],[16,'16']],F.cada,v=>F.cada=+v),
    sel('Tipo',TIPOS,F.tipo,v=>F.tipo=v),
    sel('Largo',[[2,'Cortito'],[4,'1 tiempo'],[8,'Medio compás'],[16,'Compás entero']],F.largo,v=>F.largo=+v),
    rango('Intensidad',F,'int'),rango('Volumen',F,'vol'),
    boton('Platillo al final',()=>{F.crash=!F.crash;pintar()},F.crash),
    boton('Fill ya',()=>F.ya=true)));
}
function guardar(){
  try{localStorage.setItem('rds_mezcla',JSON.stringify({grid,bajo,prog,C,S,F,DM,caja,oct,estilo,w:currentWave,esc:currentScale,root:currentRoot,tempo:P.tempo,filtro:P.filtro}));say('Mezcla guardada.')}
  catch(e){say('No pude guardar en este navegador.')}
}
function recuperar(){
  let m;try{m=JSON.parse(localStorage.getItem('rds_mezcla'))}catch(e){}
  if(!m)return say('Todavía no hay una mezcla guardada.');
  m.grid.forEach((r,i)=>grid[i]=r);
  for(const k in m.C)Object.assign(C[k],m.C[k]);
  for(const k in m.DM)Object.assign(DM[k],m.DM[k]);
  Object.assign(S,m.S);Object.assign(F,m.F,{ya:false,activo:false});
  ({bajo,prog,caja,oct,estilo}=m);currentWave=m.w;$('waveSel').value=m.w;
  currentScale=m.esc;currentRoot=m.root;$('scaleSel').value=m.esc;$('rootSel').value=m.root;
  Object.assign(P,{tempo:m.tempo,filtro:m.filtro});['tempo','filtro'].forEach(k=>{$('r-'+k).value=P[k];$('v-'+k).textContent=P[k]});
  updateScaleData();apply();armaDru();pintar();
}

evo.hidden=true; // lo reemplazan las capas y los fills
$('seq').before(est);
TABS.push(['Estudio',[est]]);
const bt=boton('Estudio',()=>verTab('Estudio'));bts.push(bt);tabs.prepend(bt);
pintar();verTab('Estudio');
})();
