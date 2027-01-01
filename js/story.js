'use strict';
// Widok główny STORY: wpisy jak w serwisie społecznościowym (propozycje FOP, Landrynki, archiwum DASIE).
// Mapa pokazuje znaczniki tylko pierwszych wpisów z listy. Otwieraniem wpisów steruje app.js.
(()=>{
const NA_MAPIE=5,PORCJA=12;
const RODZAJE={propozycja:'Propozycja FOP',landrynka:'Landrynki Rowerowe',dasie:'DASIE, archiwum'};
const FILTRY=[['','Wszystko'],['propozycja','Propozycje'],['landrynka','Landrynki'],['dasie','DASIE']];
let map=null,otworz=null,kadr=null,filtr='',ile=PORCJA,znaczniki=[],klucz='',widoczne=false,korzen=null,kadrowac=false;
const zrodla={propozycja:null,landrynka:null,dasie:null}; // null = jeszcze niewczytane
const bledy=new Set();

const el=(tag,klasa,tekst)=>{const n=document.createElement(tag);if(klasa)n.className=klasa;if(tekst)n.textContent=tekst;return n};
const data=s=>{const d=new Date(String(s).slice(0,10)+'T12:00:00');return isNaN(d)?'':d.toLocaleDateString('pl-PL',{day:'numeric',month:'long',year:'numeric'})};
const miejsca=n=>n+' '+(n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?'miejsca':'miejsc');
const srodekBbox=b=>[(b[0]+b[2])/2,(b[1]+b[3])/2];

function zPropozycji(lista){
 return lista.map(p=>({rodzaj:'propozycja',id:p.id,tytul:p.tytul,tekst:p.opis,data:p.data,punkt:p.srodek,obraz:`assets/propozycje/${p.id}.jpg`}))
  .sort((a,b)=>b.data.localeCompare(a.data));
}
function zLandrynek(lista){
 return lista.map(l=>({rodzaj:'landrynka',id:l.id,tytul:l.title,tekst:l.excerpt||window.DPLandrynkiAPI.routeLabel(l.routeCount),punkt:l.bbox&&srodekBbox(l.bbox),obraz:l.featuredImageUrl}));
}
// Jeden wpis DASIE może mieć wiele miejsc; API zwraca osobny obiekt na każde z nich.
function zDasie(fc){
 const wpisy=new Map();
 for(const f of fc.features){
  const p=f.properties,id=String(p.dasie_id??f.id);
  const w=wpisy.get(id);
  if(w){w.miejsc++;continue}
  const nazwa=String(p.name||'').trim(),bezNazwy=!nazwa||/^DASIE X\b/.test(nazwa);
  const dzien=p.published_date||p.tweet_published_date||'';
  const g=f.geometry,punkt=g.type==='Point'?g.coordinates:g.coordinates[Math.floor(g.coordinates.length/2)];
  wpisy.set(id,{rodzaj:'dasie',id,bezNazwy,tytul:bezNazwy?'Wpis bez nazwy miejsca':nazwa,data:dzien,kategorie:(p.categories||[]).map(k=>k.name),miejsc:1,punkt,feature:f});
 }
 return [...wpisy.values()].sort((a,b)=>a.bezNazwy-b.bezNazwy||b.data.localeCompare(a.data));
}
// Na przemian: propozycja, landrynka, propozycja, DASIE. Archiwum ma setki wpisów, więc samo zajęłoby całą listę.
function lista(){
 if(filtr)return zrodla[filtr]||[];
 const kolejki=Object.fromEntries(Object.entries(zrodla).map(([k,v])=>[k,[...(v||[])]])),wynik=[];
 while(Object.values(kolejki).some(k=>k.length))
  for(const k of ['propozycja','landrynka','propozycja','dasie'])if(kolejki[k].length)wynik.push(kolejki[k].shift());
 return wynik;
}
const kluczWpisu=w=>w.rodzaj+':'+w.id;

function karta(w,akcja){
 const b=el('button','dp-post dp-post-'+w.rodzaj);b.type='button';b.dataset.wpis=kluczWpisu(w);
 const glowka=el('span','dp-post-meta');
 glowka.append(el('b','',RODZAJE[w.rodzaj]));
 if(w.data)glowka.append(el('span','',data(w.data)));
 b.append(glowka,el('strong','',w.tytul));
 const tekst=w.rodzaj==='dasie'?[w.miejsc>1?miejsca(w.miejsc):'',...w.kategorie].filter(Boolean).join(' · '):w.tekst;
 if(tekst)b.append(el('span','dp-post-tekst',tekst));
 if(w.obraz){const i=el('img');i.src=w.obraz;i.alt='';i.loading='lazy';i.onerror=()=>i.remove();b.append(i)}
 b.onclick=akcja;
 b.onpointerenter=()=>wyroznij(w,true);b.onpointerleave=()=>wyroznij(w,false);
 return b;
}
function wyroznij(w,tak){znaczniki.find(z=>z.klucz===kluczWpisu(w))?.marker.getElement().classList.toggle('is-hot',tak)}

function rysuj(){
 if(!korzen)return;
 const fokus=korzen.contains(document.activeElement)?document.activeElement.dataset:null;
 const filtry=el('div','dp-feed-filtry');filtry.setAttribute('role','group');filtry.setAttribute('aria-label','Rodzaj wpisów');
 for(const [id,nazwa] of FILTRY){
  if(id&&zrodla[id]&&!zrodla[id].length&&!bledy.has(id))continue;
  const b=el('button','',nazwa);b.type='button';b.dataset.filtr=id||'wszystko';b.setAttribute('aria-pressed',String(filtr===id));
  b.onclick=()=>{filtr=id;ile=PORCJA;kadrowac=true;rysuj()};filtry.append(b);
 }
 const wpisy=lista(),box=el('div','dp-feed-lista');
 for(const w of wpisy.slice(0,ile))box.append(karta(w,()=>otworz(w)));
 const czeka=Object.entries(zrodla).some(([k,v])=>!v&&!bledy.has(k)&&(!filtr||k===filtr));
 if(czeka)box.append(el('p','note','Wczytywanie…'));
 const nieudane=[...bledy].filter(k=>!filtr||k===filtr);
 if(nieudane.length)box.append(el('p','note','Nie udało się wczytać: '+nieudane.map(k=>RODZAJE[k]).join('; ')+'. Odśwież stronę, żeby spróbować ponownie.'));
 korzen.replaceChildren(filtry,box);
 if(wpisy.length>ile){
  const b=el('button','dp-feed-wiecej','Pokaż więcej');b.type='button';
  b.onclick=()=>{const od=ile;ile+=PORCJA;rysuj();korzen.querySelectorAll('.dp-post')[od]?.focus({preventScroll:true})};
  korzen.append(b);
 }
 if(fokus){
  const cel=fokus.filtr?`[data-filtr="${fokus.filtr}"]`:fokus.wpis?`[data-wpis="${CSS.escape(fokus.wpis)}"]`:'';
  if(cel)korzen.querySelector(cel)?.focus({preventScroll:true});
 }
 naMapie(!czeka);
}
function naMapie(gotowe){
 if(!map)return;
 const wpisy=widoczne?lista().slice(0,NA_MAPIE).filter(w=>w.punkt):[];
 const nowy=wpisy.map(kluczWpisu).join();
 if(nowy!==klucz){
  klucz=nowy;for(const z of znaczniki)z.marker.remove();
  znaczniki=wpisy.map(w=>{
   const b=el('button','dp-pin dp-pin-'+w.rodzaj);b.type='button';b.title=w.tytul;b.setAttribute('aria-label',RODZAJE[w.rodzaj]+': '+w.tytul);
   if(w.rodzaj==='landrynka')b.append(...window.DPLandrynki.kropki());
   b.onclick=e=>{e.stopPropagation();otworz(w)};
   return {klucz:kluczWpisu(w),marker:new mapboxgl.Marker({element:b}).setLngLat(w.punkt).addTo(map)};
  });
 }
 if(gotowe&&kadrowac&&wpisy.length){
  kadrowac=false;
  kadr(wpisy.map(w=>w.punkt));
 }
}
function ustaw(rodzaj,obietnica,zamien){
 obietnica.then(d=>{zrodla[rodzaj]=zamien(d);bledy.delete(rodzaj)}).catch(e=>{console.warn('[STORY]',rodzaj,e);bledy.add(rodzaj)}).finally(rysuj);
}
let wczytane=false;
window.DPStory=Object.freeze({
 init(m,opcje){map=m;otworz=opcje.otworz;kadr=opcje.kadr;if(!window.DPPropozycje)zrodla.propozycja=[]},
 // DASIE pobiera app.js przy starcie; Landrynki i propozycje dopiero przy pierwszym wejściu do STORY.
 dasie(fc){if(fc){zrodla.dasie=zDasie(fc);bledy.delete('dasie')}else bledy.add('dasie');rysuj()},
 node(){
  korzen??=el('div','dp-feed');
  if(!wczytane){
   wczytane=true;
   if(window.DPPropozycje)ustaw('propozycja',window.DPPropozycje.wczytaj(),d=>zPropozycji(d.propozycje));
   ustaw('landrynka',window.DPLandrynkiAPI.list(),zLandrynek);
  }
  rysuj();return korzen;
 },
 widocznosc(tak){if(tak!==widoczne){widoczne=tak;naMapie(false)}},
 kadruj(){kadrowac=true;if(korzen)rysuj()},
 karta,zLandrynek
});
})();
