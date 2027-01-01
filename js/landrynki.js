/* Landrynki Rowerowe: moduł mapy i panelu, bez zmian w istniejących warstwach. */
(()=>{
'use strict';
const API=()=>window.DPLandrynkiAPI;
let map=null,show=null,onExit=null,active=false,items=[],selected=null,packageData=null,frame=0,last=0,revision=0;
let packageList=[],packagePins=[],detailsCache=new Map(),listSession=0,view='closed',message=null;
const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
const rad=Math.PI/180;
// C12: przy ograniczeniu ruchu w systemie przejazdy stoją w połowie trasy, bez pętli animacji.
const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
let focusNext=null;
// Tempo jak w filmie właściciela z mostu Piłsudskiego i kładki Bernatka (X, 1.03.2023): punkt pokonuje
// ok. 1/8 szerokości kadru na sekundę. Liczone dla kadru paczuszki; późniejszy zoom nie zmienia prędkości.
const FRAME_SHARE=.125;
let speed=40,fromFeed=false;
// B10: przerysowanie panelu nie gubi fokusu klawiatury (ten sam element albo nagłówek ekranu).
function keepFocus(draw){
 const panel=document.getElementById('infoPanel'),a=document.activeElement;
 const had=Boolean(panel&&a&&a!==panel&&panel.contains(a));
 const key=focusNext||(had?a.dataset.focusKey:null);focusNext=null;
 draw();
 if(!had)return;
 const p=document.getElementById('infoPanel');
 let t=key?p?.querySelector('[data-focus-key="'+CSS.escape(key)+'"]'):null;
 if(!t){t=p?.querySelector('.dp-landrynki-title');if(t)t.tabIndex=-1}
 t?.focus({preventScroll:true});
}
function startAnimation(){
 cancelAnimationFrame(frame);frame=0;last=0;
 if(reduceMotion.matches){for(const obj of items)obj.marker.setLngLat(locate(obj,obj.length/2));return}
 frame=requestAnimationFrame(loop);
}
reduceMotion.addEventListener?.('change',()=>{if(active&&items.length)startAnimation()});
function meters(a,b){const x=(b[0]-a[0])*rad*Math.cos((a[1]+b[1])*rad/2)*6371000,y=(b[1]-a[1])*rad*6371000;return Math.hypot(x,y)}
function build(route){
 const points=route.coordinates,parts=[],sum=[0];for(let i=1;i<points.length;i++){const d=meters(points[i-1],points[i]);sum.push(sum[i-1]+d);parts.push(d)}
 return {route,points,sum,length:sum[sum.length-1],marker:null};
}
function locate(obj,dist){
 if(obj.length<=0)return obj.points[0];
 const d=dist%obj.length;let lo=1,hi=obj.sum.length-1;while(lo<hi){const mid=(lo+hi)>>1;if(obj.sum[mid]<d)lo=mid+1;else hi=mid}
 const prev=obj.sum[lo-1],span=obj.sum[lo]-prev||1,t=(d-prev)/span,a=obj.points[lo-1],b=obj.points[lo];return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
}
function loop(time){
 if(!active)return;
 const delta=last?Math.min(80,time-last):0;last=time;
 for(const obj of items){
  obj.distance=(obj.distance||0)+delta/1000*speed;
  obj.marker.setLngLat(locate(obj,obj.distance));
 }
 frame=requestAnimationFrame(loop);
}
function opacity(){
 // Stan zaznaczenia w CSS, niezależny od aktualnie załadowanego stylu Mapbox.
 // Klasa na naszym markerze nie znika przy map.setStyle().
 for(const o of items){
  const marker=o.marker.getElement();
  marker.classList.toggle('dp-landrynki-dimmed',Boolean(selected&&selected!==o.route.id));
  marker.style.removeProperty('opacity');
 }
}
function refreshOpacity(){if(view==='package')opacity();}
function back(){if(selected)focusNext='route-'+selected;selected=null;opacity();render()}
function exitLandrynki(){
 const panel=document.getElementById('infoPanel'),had=Boolean(panel?.contains(document.activeElement));
 deactivate();onExit?.();
 if(had)document.querySelector('.bottom-nav button[data-mode="historia"]')?.focus({preventScroll:true});
}
// Znak Landrynek na mapie: trzy kropki jadące w przecinających się kierunkach (css/landrynki.css).
// Awatar to znak całego profilu na X, YouTube i Instagramie, także wpisów DASIE.
const kropki=()=>[1,2,3].map(()=>el('i'));
function removeRouteMarkers(){cancelAnimationFrame(frame);frame=0;last=0;for(const obj of items)obj.marker.remove();items=[];active=false;selected=null;packageData=null;}
function syncPins(){for(const item of packagePins)item.marker.getElement().hidden=view==='closed'||(view==='package'&&packageData?.id===item.id);}
function onPanelHide(){
 // Wygaszenie wideo bez otwierania ukrytego panelu. Animacje pozostają aktywne.
 if(view==='package'&&selected){selected=null;opacity();render({silent:true});}
}
function goList(){revision++;removeRouteMarkers();view='list';syncPins();renderList();focusPins();}
function pick(id){selected=id;opacity();render()}
function render({silent=false}={}){
 if(!active||!packageData||!show)return;
 const wrap=el('div','dp-landrynki');
 if(selected){
  const route=packageData.routes.find(r=>r.id===selected);
  if(!route){selected=null;return render()}
  const heading=el('div','dp-landrynki-heading');
  const b=el('button','dp-landrynki-back','←');b.type='button';b.setAttribute('aria-label','Wróć do listy przejazdów');b.onclick=back;
  heading.append(b,el('h2','dp-landrynki-title',route.name));wrap.append(heading);
  if(route.youtubeId){
   const video=el('iframe','dp-landrynki-video');
   const desktop=window.matchMedia('(min-width:881px)').matches;
   // Autoplay w przeglądarkach desktopowych działa niezawodniej z wyciszonym dźwiękiem.
   video.src='https://www.youtube-nocookie.com/embed/'+encodeURIComponent(route.youtubeId)+'?rel=0&playsinline=1'+(desktop?'&autoplay=1&mute=1':'');
   video.title='Film: '+route.name;video.loading='lazy';video.allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';video.allowFullscreen=true;wrap.append(video);
  }else wrap.append(el('p','','Brak filmu dla tego przejazdu.'));
  if(route.description)wrap.append(el('p','dp-landrynki-description',route.description));
 }else{
  const heading=el('div','dp-landrynki-heading');
  const exitButton=el('button','dp-landrynki-back','←');exitButton.type='button';exitButton.setAttribute('aria-label',fromFeed?'Wróć do STORY':'Wróć do listy paczuszek Landrynek');exitButton.title=fromFeed?'Powrót do STORY':'Wszystkie paczuszki';exitButton.onclick=backFromPackage;
  heading.append(exitButton,el('h2','dp-landrynki-title',packageData.title));wrap.append(heading);
  // Opis HTML z CMS wyświetlamy jako tekst; nie wstawiamy niezweryfikowanego HTML.
  if(packageData.descriptionHtml){const text=htmlToText(packageData.descriptionHtml);if(text)wrap.append(el('p','dp-landrynki-description',text));}
  const grid=el('div','dp-landrynki-thumbs');
  for(const route of packageData.routes){
   const b=el('button','dp-landrynki-thumb');b.type='button';b.title=route.name;b.setAttribute('aria-label','Pokaż przejazd: '+route.name);b.style.borderColor=route.color;b.dataset.focusKey='route-'+route.id;
   if(route.youtubeId){const img=el('img');img.src='https://img.youtube.com/vi/'+encodeURIComponent(route.youtubeId)+'/hqdefault.jpg';img.alt='';img.loading='lazy';b.append(img)}else b.append(el('span','','▶'));
   b.onclick=()=>pick(route.id);grid.append(b);
  }
  wrap.append(grid);
 }
 if(!silent){show(packageData.title,wrap)}else{
  const panel=document.getElementById('infoContent');
  if(panel)panel.replaceChildren(wrap);
 }
}
// Akapity i <br> z CMS jako znaki nowej linii; CSS ma white-space:pre-line.
function htmlToText(html){
 const body=new DOMParser().parseFromString(html,'text/html').body;
 for(const br of body.querySelectorAll('br'))br.replaceWith('\n');
 for(const block of body.querySelectorAll('p,div,li,h1,h2,h3,h4,h5,h6,blockquote'))block.append('\n\n');
 return (body.textContent||'').replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim();
}
// Wspólny ekran wczytywania i błędu: strzałka powrotu, tekst, opcjonalnie „Spróbuj ponownie”.
function showMessage(next){
 message=next;view='message';syncPins();renderMessage();
}
function renderMessage(){
 if(view!=='message'||!message||!show)return;
 const {title,text,back,backLabel,retry}=message;
 const box=el('div','dp-landrynki');
 const heading=el('div','dp-landrynki-heading');
 const b=el('button','dp-landrynki-back','←');b.type='button';b.title=backLabel;b.setAttribute('aria-label',backLabel);b.onclick=back;
 heading.append(b,el('h2','dp-landrynki-title',title));box.append(heading);
 const p=el('p','',text);if(!retry)p.setAttribute('aria-live','polite');box.append(p);
 if(retry){const r=el('button','dp-landrynki-open','Spróbuj ponownie');r.type='button';r.onclick=retry;box.append(r)}
 show(title,box);
}
function backFromPackage(){if(fromFeed)exitLandrynki();else if(packageList.length)goList();else choose()}
function showCurrent(){
 if(view==='package'&&packageData){render();return true}
 if(view==='list'){renderList();return true}
 if(view==='message'){renderMessage();return true}
 return false;
}
function deactivate(){
 revision++;listSession++;fromFeed=false;removeRouteMarkers();for(const obj of packagePins)obj.marker.remove();packagePins=[];packageList=[];detailsCache.clear();view='closed';message=null;
}
function addMarkers(data){
 for(const route of data.routes){
  const item=build(route),button=el('button','dp-landrynki-dot');button.type='button';button.style.setProperty('--landrynki-color',route.color);button.title=route.name;button.setAttribute('aria-label','Pokaż przejazd: '+route.name);
  button.onclick=e=>{e.preventDefault();e.stopPropagation();pick(route.id)};
  item.marker=new mapboxgl.Marker({element:button,anchor:'center'}).setLngLat(route.coordinates[0]).addTo(map);
  items.push(item);
 }
 opacity();
}
function framePackage(){
 const pts=packageData.routes.flatMap(r=>r.coordinates);
 if(!pts.length)return;
 const bounds=new mapboxgl.LngLatBounds(pts[0],pts[0]);pts.forEach(p=>bounds.extend(p));
 const mobile=window.matchMedia('(max-width:880px)').matches;
 const options={padding:mobile?{top:90,bottom:Math.round(innerHeight*.48),left:45,right:45}:{top:85,bottom:85,left:55,right:Math.min(560,Math.round(innerWidth*.40))},maxZoom:16};
 const zoom=map.cameraForBounds(bounds,options)?.zoom??16;
 const frame=mobile?Math.min(innerWidth,innerHeight*.48):Math.min(innerHeight,innerWidth-Math.min(520,innerWidth*.48));
 speed=frame*FRAME_SHARE*40075017*Math.cos(bounds.getCenter().lat*rad)/(512*2**zoom);
 map.fitBounds(bounds,{...options,duration:650});
}
// fromFeed: paczuszka otwarta z listy wpisów STORY, więc strzałka wraca prosto do STORY.
async function open(id,options={}){
 if(!map||!API())return;
 if('fromFeed' in options)fromFeed=options.fromFeed;
 revision++;const current=revision;removeRouteMarkers();
 const cached=detailsCache.get(Number(id)),title=cached?.title||packageList.find(p=>p.id===Number(id))?.title||'Landrynki';
 const back={back:backFromPackage,backLabel:fromFeed?'Wróć do STORY':'Wróć do listy paczuszek Landrynek'};
 if(!cached)showMessage({title,text:'Wczytywanie…',...back});
 try{
  const data=cached||await API().detail(id);
  if(current!==revision)return;
  if(!data.routes.length){console.warn('[Landrynki] Brak poprawnych tras w paczuszce',id);showMessage({title,text:'Ta paczuszka nie ma jeszcze przejazdów do pokazania.',...back});return}
  detailsCache.set(data.id,data);packageData=data;active=true;view='package';message=null;syncPins();addMarkers(data);render();framePackage();startAnimation();
 }catch(err){
  if(current!==revision)return;console.warn('[Landrynki]',err);
  showMessage({title,text:'Nie udało się wczytać tej paczuszki. Sprawdź połączenie z internetem i spróbuj ponownie.',...back,retry:()=>open(id)});
 }
}
function renderList(){
 if(view!=='list'||!show)return;
 const box=el('div','dp-landrynki-list');
 const heading=el('div','dp-landrynki-heading');
 const exit=el('button','dp-landrynki-back','←');exit.type='button';exit.title='Powrót do STORY';exit.setAttribute('aria-label','Zakończ Landrynki i wróć do STORY');exit.onclick=exitLandrynki;
 heading.append(exit,el('h2','dp-landrynki-title','Landrynki Rowerowe'));box.append(heading);
 if(!packageList.length)box.append(el('p','','Brak opublikowanych paczuszek.'));
 for(const item of packageList){
  // Ten sam wygląd wpisu co na liście STORY (js/story.js).
  box.append(window.DPStory.karta(window.DPStory.zLandrynek([item])[0],()=>open(item.id)));
 }
 show('Landrynki Rowerowe',box);
}
function addPackagePin(data,label){
 const points=data.routes.flatMap(r=>r.coordinates);
 if(!points.length)return;
 let minLon=Infinity,minLat=Infinity,maxLon=-Infinity,maxLat=-Infinity;
 for(const [lon,lat] of points){minLon=Math.min(minLon,lon);minLat=Math.min(minLat,lat);maxLon=Math.max(maxLon,lon);maxLat=Math.max(maxLat,lat)}
 addPackagePinAt(data.id,[(minLon+maxLon)/2,(minLat+maxLat)/2],label);
}
function addPackagePinAt(id,center,label){
 if(view==='closed'||packagePins.some(p=>p.id===id))return;
 const data={id};
 const button=el('button','dp-landrynki-package-pin');
 button.append(...kropki());
 button.type='button';button.title='Landrynki: '+label;button.setAttribute('aria-label','Otwórz paczuszkę Landrynek: '+label);
 button.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();open(data.id)});
 const marker=new mapboxgl.Marker({element:button,anchor:'bottom'}).setLngLat(center).addTo(map);
 packagePins.push({id:data.id,marker,center});syncPins();
}
function focusPins(){
 if(view!=='list'||!packagePins.length)return;
 const pts=packagePins.map(p=>p.center),bounds=new mapboxgl.LngLatBounds(pts[0],pts[0]);pts.forEach(p=>bounds.extend(p));
 const mobile=window.matchMedia('(max-width:880px)').matches;
 map.fitBounds(bounds,{padding:mobile?{top:80,bottom:Math.round(innerHeight*.52),left:40,right:40}:{top:80,bottom:80,left:50,right:Math.min(510,Math.round(innerWidth*.37))},maxZoom:13.5,duration:600});
}
async function loadPins(list,session){
 // Pozycja paczuszki: środek prostokąta tras z listy (audyt B8); bez niego (starsze API) z geometrii szczegółów.
 for(const entry of list)if(entry.bbox)addPackagePinAt(entry.id,[(entry.bbox[0]+entry.bbox[2])/2,(entry.bbox[1]+entry.bbox[3])/2],entry.title);
 const results=await Promise.allSettled(list.filter(entry=>!entry.bbox).map(async entry=>{
  const data=await API().detail(entry.id);
  if(session!==listSession||view==='closed')return;
  detailsCache.set(data.id,data);addPackagePin(data,entry.title);
 }));
 if(session!==listSession||view!=='list')return;
 if(!packagePins.length)return;
 focusPins();
 if(results.some(r=>r.status==='rejected'))console.warn('[Landrynki] Niektóre paczuszki nie mają geometrii do znacznika.');
}
async function choose(){
 if(!map||!API())return;
 deactivate();const current=revision,session=listSession;
 const back={back:exitLandrynki,backLabel:'Zakończ Landrynki i wróć do STORY'};
 showMessage({title:'Landrynki Rowerowe',text:'Wczytywanie…',...back});
 try{
  const list=await API().list();
  if(current!==revision||session!==listSession)return;
  packageList=list;view='list';message=null;renderList();
  // Nie wybieraj automatycznie pierwszej paczuszki, nawet jeśli jest jedyna.
  loadPins(list,session);
 }catch(err){
  if(current!==revision||session!==listSession)return;
  console.warn('[Landrynki]',err);
  showMessage({title:'Landrynki Rowerowe',text:'Nie udało się wczytać Landrynek. Sprawdź połączenie z internetem i spróbuj ponownie.',...back,retry:choose});
 }
}
window.DPLandrynki=Object.freeze({kropki,init(m,renderPanel,exitCallback){map=m;show=(title,node)=>keepFocus(()=>renderPanel(title,node));onExit=exitCallback},choose,open,deactivate,onPanelHide,showCurrent,refreshOpacity,isActive:()=>view!=='closed'});
})();
