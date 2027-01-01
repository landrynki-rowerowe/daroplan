'use strict';
// Warstwa „Propozycje FOP” (P-7): organizacja ruchu w obszarach i rysunki ulic.
// Dane: assets/propozycje/propozycje.json, budowane przez scripts/propozycje_buduj.py.
// Rysunki ulic obrabia i stylizuje oryginalny kod Street Makera: js/vendor/streetmaker.js (MIT).
// app.js dodaje warstwy i steruje ich widocznością; tu jest wygląd, panel i przełącznik „Dziś”.
(()=>{
const KOLOR='#24525c',ASFALT='#4b5054',ROWER='#B85D4D',ZRODLO='dp-propozycje',WARSTWA='propozycje';
const ZOOM_ZWYKLY=16,ZOOM_RYSUNKU=19.5; // rysunki są w skali metrów, więc tylko przy nich wolno podejść bliżej (DEC-075)
let map=null,pokaz=null,lista=null,dane=null,obietnica=null,otwarta=null,ukryte=false,wlaczona=false,zaznaczony=0;

const el=(tag,klasa,tekst)=>{const n=document.createElement(tag);if(klasa)n.className=klasa;if(tekst)n.textContent=tekst;return n};
const przycisk=(klasa,tekst,akcja)=>{const b=el('button',klasa,tekst);b.type='button';b.onclick=akcja;return b};
const data=s=>new Date(s+'T12:00:00').toLocaleDateString('pl-PL',{day:'numeric',month:'long',year:'numeric'});
const punkty=()=>({type:'FeatureCollection',features:(dane?.propozycje||[]).map(p=>({type:'Feature',
 geometry:{type:'Point',coordinates:p.srodek},properties:{propozycja:p.id,rodzaj:'znacznik',tytul:p.tytul}}))});

function wczytaj(){
 return obietnica??=fetch('assets/propozycje/propozycje.json?v=3').then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json()})
  .then(d=>{dane=d;zasil();return d}).catch(e=>{obietnica=null;throw e});
}
const pusty=()=>({type:'FeatureCollection',features:[]});
const kolekcja=features=>({type:'FeatureCollection',features});
let rysunki=null;
function zasil(){
 if(!dane||!map)return;
 if(!rysunki){
  // Ustawienia „active…” w Street Makerze dotyczą tylko obiektów w trakcie rysowania; tu ich nie ma.
  const w=window.StreetMaker.processGeometryFeatures(dane.rysunki,{activeConfig:{widthMeters:1.8},activePolygonConfig:{},activeSinglePointConfig:{},polygonSmoothingEnabled:true});
  rysunki={linie:kolekcja(w.lineFeatures),pola:kolekcja(w.polygonFeatures),punkty:kolekcja(w.pointFeatures)};
 }
 map.getSource(ZRODLO)?.setData(dane.obszar);
 map.getSource(ZRODLO+'-znaczniki')?.setData(punkty());
 for(const k in rysunki)map.getSource(ZRODLO+'-'+k)?.setData(rysunki[k]);
}
const geo=()=>({type:'geojson',data:pusty(),maxzoom:20,tolerance:0.1});
const zrodla={'propozycje':geo(),'propozycje-pola':geo(),'propozycje-linie':geo(),'propozycje-punkty':geo(),'propozycje-znaczniki':{type:'geojson',data:pusty()}};
const jest=(...r)=>['in',['get','rodzaj'],['literal',r]];
const wybrany=(tak,nie)=>['case',['==',['get','nr'],zaznaczony],tak,nie];
// Szerokość ulicy: czytelna przy oddaleniu, a z bliska zbliżona do prawdziwej.
const ulica=(k,d=0)=>['interpolate',['exponential',1.6],['zoom'],12,2.5*k+d,14.5,6*k+d,16,9*k+d,18,26*k+d,19.5,58*k+d];

// Warstwy Street Makera w oryginalnej kolejności; zmieniamy tylko nazwy źródeł i identyfikatory.
function warstwyRysunku(){
 const SM=window.StreetMaker,m=1/SM.getMetersPerPixelAtZoom(20,50.06,512);
 const zr={'roads-source':'-linie','polygons-source':'-pola','single-points-source':'-punkty'};
 return [SM.getNativePolygonLayerSpec(),SM.getNativeRoadLayerSpec(m),SM.getNativeRoadCenterlineLayerSpec(m),
  SM.getNativePedestrianCrossingLayerSpec(m),SM.getNativeSquareMarkingsLayerSpec(m),SM.getNativeContinuousLineLayerSpec(m),
  SM.getNativeTriangleMarkingsLayerSpec(m),SM.getNativeDashedLineLayerSpec(m),SM.getNativeSingleTramRailLeftLayerSpec(m),
  SM.getNativeSingleTramRailRightLayerSpec(m),...SM.getNativeDoubleTramRailsLayerSpec(m),SM.getNativePointLayerSpec(m)
 ].map(w=>({...w,id:'dp-prop-sm-'+w.id,source:ZRODLO+zr[w.source],minzoom:13}));
}
function obrazy(){
 if(wlaczona&&!map.hasImage('triangle-markings-pattern'))window.StreetMaker.registerMapIcons(map);
}
function warstwy(){
 const czcionka=['Open Sans Bold','Arial Unicode MS Bold'],linia={'line-cap':'round','line-join':'round'};
 return [
  ...warstwyRysunku(),
  {id:'dp-prop-obrys',type:'line',source:ZRODLO,minzoom:12,filter:jest('kierunek','przekroj'),layout:linia,
   paint:{'line-color':wybrany('#ffd34d','#fff'),'line-width':ulica(1,3)}},
  {id:'dp-prop-pobocza',type:'line',source:ZRODLO,minzoom:12,filter:jest('przekroj'),layout:linia,paint:{'line-color':ROWER,'line-width':ulica(1)}},
  {id:'dp-prop-jezdnia',type:'line',source:ZRODLO,minzoom:12,filter:jest('kierunek'),layout:linia,paint:{'line-color':ASFALT,'line-width':ulica(1)}},
  {id:'dp-prop-srodek',type:'line',source:ZRODLO,minzoom:12,filter:jest('przekroj'),layout:linia,paint:{'line-color':ASFALT,'line-width':ulica(.5)}},
  // Strzałka z oznakowania Street Makera, obrócona wzdłuż linii.
  {id:'dp-prop-strzalki',type:'symbol',source:ZRODLO,minzoom:14,filter:jest('kierunek'),
   layout:{'symbol-placement':'line','symbol-spacing':70,'icon-image':'arrow-forward-icon','icon-rotate':90,'icon-rotation-alignment':'map','icon-allow-overlap':true,'icon-ignore-placement':true,
    'icon-size':['interpolate',['linear'],['zoom'],14,.026,16,.036,18,.07,19.5,.12]}},
  {id:'dp-prop-numer',type:'circle',source:ZRODLO,minzoom:13,filter:jest('numer'),
   paint:{'circle-radius':['interpolate',['linear'],['zoom'],13,8,15,11],'circle-color':wybrany('#ffd34d',['case',['get','zamkniecie'],KOLOR,'#fff']),
    'circle-stroke-color':['case',['get','zamkniecie'],'#fff',KOLOR],'circle-stroke-width':1.5}},
  {id:'dp-prop-numer-tekst',type:'symbol',source:ZRODLO,minzoom:13,filter:jest('numer'),
   layout:{'text-field':['to-string',['get','nr']],'text-font':czcionka,'text-size':['interpolate',['linear'],['zoom'],13,10,15,13],'text-allow-overlap':true,'text-ignore-placement':true},
   paint:{'text-color':wybrany('#172b37',['case',['get','zamkniecie'],'#fff',KOLOR])}},
  {id:'dp-prop-znacznik',type:'circle',source:ZRODLO+'-znaczniki',maxzoom:16,
   paint:{'circle-radius':['interpolate',['linear'],['zoom'],10,5,14,8],'circle-color':KOLOR,'circle-stroke-color':'#fff','circle-stroke-width':2}},
  {id:'dp-prop-nazwa',type:'symbol',source:ZRODLO+'-znaczniki',minzoom:12,maxzoom:16,
   layout:{'text-field':['get','tytul'],'text-font':czcionka,'text-size':12,'text-anchor':'top','text-offset':[0,1],'text-max-width':13},
   paint:{'text-color':KOLOR,'text-halo-color':'#fff','text-halo-width':1.8}}
 ];
}
// Przy otwartym rysunku ulicy chowamy linie i filtry obszaru, bo zasłaniałyby go;
// otwarta propozycja nie potrzebuje też własnego znacznika.
function pokazana(w){
 if(w.id==='dp-prop-znacznik'||w.id==='dp-prop-nazwa')return wlaczona;
 const rysunek=dane?.propozycje.find(p=>p.id===otwarta)?.typ==='projekt';
 return wlaczona&&!ukryte&&(w.id.startsWith('dp-prop-sm-')||!rysunek);
}
// Widocznością całej grupy steruje app.js; przełącznik „Dziś” chowa tylko rysunek propozycji.
function odswiez(){
 obrazy();
 for(const w of warstwy()){
  if(!map.getLayer(w.id))continue;
  map.setLayoutProperty(w.id,'visibility',pokazana(w)?'visible':'none');
  if(w.source===ZRODLO+'-znaczniki')map.setFilter(w.id,['!=',['get','propozycja'],otwarta||'']);
  for(const [k,v] of Object.entries(w.paint))if(JSON.stringify(v).includes('"nr"'))map.setPaintProperty(w.id,k,v);
 }
}
function widocznosc(tak){
 const zmiana=tak!==wlaczona;wlaczona=tak;
 if(tak)wczytaj().catch(e=>console.warn('[Propozycje]',e));
 if(zmiana){
  if(tak)map.setMaxZoom(ZOOM_RYSUNKU);
  else{otwarta=null;ukryte=false;zaznaczony=0;if(map.getZoom()>ZOOM_ZWYKLY)map.jumpTo({zoom:ZOOM_ZWYKLY});map.setMaxZoom(ZOOM_ZWYKLY)}
 }
 odswiez();
}
function kadr(bbox,zoom){map.fitBounds([[bbox[0],bbox[1]],[bbox[2],bbox[3]]],{padding:pokaz.padding(),maxZoom:zoom,duration:900})}

function otworz(id,{kadruj=true,nr=0}={}){
 const p=dane?.propozycje.find(x=>x.id===id);if(!p)return;
 const nowa=otwarta!==id;otwarta=id;zaznaczony=nr;if(nowa)ukryte=false;
 const root=el('div','dp-prop');
 root.append(przycisk('dp-prop-back','← Wszystkie propozycje',()=>{otwarta=null;zaznaczony=0;ukryte=false;odswiez();lista()}));
 root.append(el('div','dp-prop-tag','Propozycja, nie plan miasta'),el('h2','dp-obj-title',p.tytul),el('p','',p.opis));
 const przel=el('div','dp-prop-switch');przel.setAttribute('role','group');przel.setAttribute('aria-label','Porównanie');
 for(const [tekst,u] of [['Propozycja',false],['Dziś',true]]){
  const b=przycisk('',tekst,()=>{ukryte=u;odswiez();przel.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))});
  b.setAttribute('aria-pressed',String(ukryte===u));przel.append(b);
 }
 root.append(przel);
 if(p.dzialania){
  const ol=el('ol','dp-prop-actions');
  for(const d of p.dzialania){
   const li=el('li'),b=przycisk('','',()=>{otworz(id,{kadruj:false,nr:zaznaczony===d.nr?0:d.nr});if(zaznaczony)doDzialania(d.nr)});
   b.append(el('span','dp-prop-nr',String(d.nr)),el('strong','',d.nazwa));b.setAttribute('aria-expanded',String(nr===d.nr));li.append(b);
   if(nr===d.nr)li.append(el('p','',d.opis));
   ol.append(li);
  }
  root.append(el('h3','','Co się zmienia'),ol);
 }
 if(p.legenda){
  const ul=el('ul','dp-prop-legend');
  for(const l of p.legenda){
   const li=el('li'),pr=el('span');pr.style.background=l.kolor;
   const sz=l.szerokosci.map(x=>x.toLocaleString('pl-PL'));
   li.append(pr,el('span','',l.nazwa+(sz.length?`, szerokość ${sz.length>1?sz[0]+'–'+sz.at(-1):sz[0]} m`:'')));ul.append(li);
  }
  root.append(el('h3','','Na rysunku'),ul);
 }
 const inne=dane.propozycje.filter(x=>x.id===p.powiazana||x.powiazana===p.id);
 if(inne.length){root.append(el('h3','','Powiązane propozycje'));for(const x of inne)root.append(przycisk('dp-prop-link',x.tytul+' →',()=>otworz(x.id)))}
 root.append(el('p','source-credit',`${p.autor}, szkic z ${data(p.data)}.`+(p.typ==='projekt'?' Rysunek poglądowy, wykonany w Street Maker.':'')));
 pokaz.panel(root);odswiez();
 if(kadruj)kadr(p.bbox,p.typ==='projekt'?ZOOM_RYSUNKU-.7:ZOOM_ZWYKLY);
}
function doDzialania(nr){
 const c=dane.obszar.features.filter(f=>f.properties.nr===nr).flatMap(f=>f.geometry.type==='Point'?[f.geometry.coordinates]:f.geometry.coordinates);
 const x=c.map(a=>a[0]),y=c.map(a=>a[1]);
 kadr([Math.min(...x),Math.min(...y),Math.max(...x),Math.max(...y)],16.5);
}
function klik(f){
 const p=f.properties;
 if(p.rodzaj==='znacznik')otworz(p.propozycja);
 else otworz(p.propozycja,{kadruj:false,nr:p.nr||0});
}
// Lista propozycji pod przełącznikiem warstwy w module Więcej.
function spis(){
 const box=el('div','dp-prop-list');
 const wypelnij=()=>{for(const p of dane.propozycje)box.append(przycisk('dp-prop-link',p.tytul+' →',()=>otworz(p.id)))};
 if(dane)wypelnij();
 else wczytaj().then(wypelnij).catch(()=>box.append(el('p','note','Nie udało się wczytać propozycji. Odśwież stronę.')));
 return box;
}
window.DPPropozycje={WARSTWA,zrodla,warstwy,zasil,widocznosc,klik,spis,
 init(m,opcje){map=m;pokaz=opcje;lista=opcje.lista}};
})();
