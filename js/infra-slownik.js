'use strict';
// Słownik infrastruktury: zamienia techniczne pola danych na opis dla użytkownika.
// Panel INFRA korzysta z DPInfraSlownik.view(grupa, właściwości). Treść jest tu, a nie w app.js,
// żeby dało się ją poprawiać bez ruszania mapy i później przenieść do CMS (KNOW-001).
// Przepisy: Prawo o ruchu drogowym (art. 17, 27, 33) oraz rozporządzenie w sprawie znaków
// i sygnałów drogowych (§ 37, 40, 44). Stan sprawdzony 31.12.2026.
(()=>{
const NIEBIESKI='#2632ef',ZIELONY='#159924',CZERWONY='#e32626',POMARANCZ='#ee9a12';

// Schematy znaków. Uproszczone, własne rysunki.
const rower=(x,y,s,k='#fff')=>`<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${k}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="-15" cy="8" r="10"/><circle cx="15" cy="8" r="10"/><path d="M-15 8 -8 -9H9L0 8H-15M-8 -9 0 8M15 8 8 -15H14M-12 -14H-5M-8 -9-9.500-14"/></g>`;
const pieszy=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})" fill="#fff"><circle cx="-4" cy="-19" r="4.500"/><path d="M-9-12H1L4 5H-1V21H-7V5H-12Z"/><circle cx="12" cy="-7" r="3.500"/><path d="M8-2H16L18 10H15V21H9V10H6Z"/></g>`;
const kolo='<circle cx="50" cy="50" r="47" fill="#0b5cab" stroke="#fff" stroke-width="2"/>';
const tabliczka=`<rect x="8" y="104" width="84" height="34" rx="3" fill="#fff" stroke="#1d2b33" stroke-width="2"/><text x="50" y="116" text-anchor="middle" font-size="11" font-family="system-ui,sans-serif" fill="#1d2b33">Nie dotyczy</text>${rower(50,127,.44,'#1d2b33')}`;
const svg=(h,opis,tresc)=>`<svg viewBox="0 0 100 ${h}" role="img" aria-label="${opis}">${tresc}</svg>`;
const ZNAKI={
 ddr:[svg(100,'Znak: biały rower na niebieskim kole',kolo+rower(50,50,1.250)),'C-13'],
 cpr:[svg(100,'Znak: pieszy i rower na niebieskim kole, przedzieleni poziomą kreską',kolo+pieszy(47,29,.78)+'<path d="M6 51H94" stroke="#fff" stroke-width="3"/>'+rower(50,70,.8)),'C-13/C-16'],
 chodnik:[svg(140,'Znak: piesi na niebieskim kole, pod nim tabliczka „Nie dotyczy” z rowerem',kolo+pieszy(47,50,1.350)+tabliczka),'C-16 z tabliczką'],
 pas:[svg(100,'Symbol białego roweru namalowany na jezdni obok białej linii','<rect x="3" y="3" width="94" height="94" rx="8" fill="#59646b"/><path d="M16 8V92" stroke="#fff" stroke-width="5" stroke-dasharray="16 10"/>'+rower(58,50,1.050)),'P-23 na jezdni'],
 kontra:[svg(140,'Znak: zakaz wjazdu, pod nim tabliczka „Nie dotyczy” z rowerem','<circle cx="50" cy="50" r="47" fill="#c8202c" stroke="#fff" stroke-width="2"/><rect x="17" y="41" width="66" height="18" fill="#fff"/>'+tabliczka),'B-2 z tabliczką']
};

const OBOWIAZEK='Jeśli prowadzi w Twoim kierunku, masz obowiązek z niej korzystać.';
const TYPY={
 ddr:{nazwa:'Droga dla rowerów',kolor:NIEBIESKI,linia:'solid',znak:'ddr',data:'Oddany do użytkowania',
  opis:'Droga przeznaczona dla rowerów, oddzielona od jezdni. W skrócie DDR.',
  teren:'Szukaj okrągłego, niebieskiego znaku z białym rowerem. Na nawierzchni często jest też namalowany biały symbol roweru.',
  zasady:['Jedź prawą stroną i wyprzedzaj z lewej.',OBOWIAZEK,'Gdy zjeżdżasz z niej na jezdnię, włączasz się do ruchu, więc ustąp pierwszeństwa.']},
 cpr:{nazwa:'Droga dla pieszych i rowerów',kolor:NIEBIESKI,linia:'dashed',znak:'cpr',data:'Oddany do użytkowania',
  opis:'Wspólna przestrzeń: piesi i rowerzyści korzystają z całej szerokości drogi.',
  teren:'Na niebieskim, okrągłym znaku są pieszy i rower, przedzieleni poziomą kreską.',
  zasady:['Pieszy ma tu pierwszeństwo. Zachowaj szczególną ostrożność.','Zwolnij przy mijaniu i zostaw pieszym miejsce.',OBOWIAZEK]},
 c16t22:{nazwa:'Chodnik, po którym można jechać rowerem',kolor:NIEBIESKI,linia:'dotted',znak:'chodnik',data:'Wyznaczony',
  opis:'Droga dla pieszych, na którą znak wpuszcza także rowery. Możesz z niej skorzystać, ale nie musisz.',
  teren:'Pod niebieskim znakiem z pieszymi jest tabliczka „Nie dotyczy” z symbolem roweru.',
  zasady:['Jesteś gościem: ustępuj pieszym pierwszeństwa.','Jedź powoli, w tempie zbliżonym do pieszego.']},
 pord:{nazwa:'Chodnik przy szybkiej ulicy',kolor:NIEBIESKI,linia:'dotted',data:'Dopuszczony dla rowerów',
  opis:'Przepisy pozwalają jechać tu rowerem, bo na jezdni wolno jechać szybciej niż 50 km/h, chodnik ma co najmniej 2 m szerokości i brakuje drogi lub pasa dla rowerów.',
  teren:'Zwykle nie ma tu znaku dla rowerów. Zezwolenie wynika z samych przepisów.',
  zasady:['Jedź powoli, w tempie zbliżonym do pieszego.','Ustępuj pieszym pierwszeństwa i nie utrudniaj im ruchu.']},
 pas:{nazwa:'Pas ruchu dla rowerów',kolor:ZIELONY,linia:'solid',znak:'pas',data:'Wyznaczony',
  opis:'Część jezdni wydzielona linią i przeznaczona dla rowerów.',
  teren:'Na jezdni jest linia i biały symbol roweru, czasem także czerwona nawierzchnia.',
  zasady:['Jedź w tym samym kierunku co samochody na sąsiednim pasie.','Jeśli pas prowadzi w Twoim kierunku, masz obowiązek z niego korzystać.','Uważaj na otwierane drzwi zaparkowanych samochodów.']},
 kontrapas:{nazwa:'Kontrapas rowerowy',kolor:ZIELONY,linia:'dashed',znak:'kontra',data:'Wyznaczony',
  opis:'Pas dla rowerów na ulicy jednokierunkowej, prowadzący w stronę przeciwną do ruchu samochodów.',
  teren:'Przy wjeździe „pod prąd” pod znakiem zakazu wjazdu jest tabliczka „Nie dotyczy” z rowerem, a na jezdni wydzielony pas.',
  zasady:['Kontrapasem jedź tylko pod prąd ruchu samochodów.','Jadąc zgodnie z kierunkiem ulicy, korzystaj z jezdni.','Uważaj na skrzyżowaniach: nie każdy spodziewa się roweru z tej strony.']},
 kontraruch:{nazwa:'Kontraruch rowerowy',kolor:ZIELONY,linia:'dashed',znak:'kontra',data:'Wprowadzony',
  opis:'Ulica jednokierunkowa dla samochodów, a dwukierunkowa dla rowerów. Nie ma tu osobnego pasa.',
  teren:'Pod znakiem zakazu wjazdu jest tabliczka „Nie dotyczy” z rowerem. Na drugim końcu ulicy taka sama tabliczka wisi pod znakiem drogi jednokierunkowej.',
  zasady:['Trzymaj się prawej strony, także gdy jedziesz pod prąd samochodów.','Przy mijaniu zwolnij, bo ulica bywa wąska.','Uważaj na skrzyżowaniach: nie każdy spodziewa się roweru z tej strony.']},
 suggestion:{nazwa:'Sugerowana trasa',kolor:CZERWONY,linia:'dotted',
  opis:'Połączenie w ruchu ogólnym, które podpowiada DaRoPlan. Nie ma tu osobnej infrastruktury rowerowej.',
  teren:'Nie szukaj znaków rowerowych. To wskazówka na mapie, a nie oznakowany szlak.',
  zasady:['Jedź jezdnią, blisko prawej krawędzi.','Obowiązują Cię te same znaki co kierowców.']}
};
const BUDOWA={nazwa:'W budowie lub w przygotowaniu',kolor:POMARANCZ,linia:'dashed',
 opis:'Ten odcinek jest planowany, przygotowywany albo budowany. Może być jeszcze nieprzejezdny.'};
const PUNKTY={
 stojaki:{nazwa:'Stojaki rowerowe',kolor:'#0071ac',jednostki:['stojak','stojaki','stojaków'],opis:'Miejsce, w którym przypniesz rower. Najbezpieczniej przypiąć do stojaka ramę, a nie samo koło.'},
 shelters:{nazwa:'Wiata rowerowa',kolor:'#c026d3',opis:'Zadaszone miejsce na rower, dobre na dłuższy postój i na deszcz.'},
 supports:{nazwa:'Podpórka dla rowerzystów',kolor:'#00a676',jednostki:['podpórka','podpórki','podpórek'],opis:'Barierka przy światłach. Oprzyj na niej rękę lub nogę i czekaj na zielone bez zsiadania z roweru.'},
 repairs:{nazwa:'Stacja naprawy rowerów',kolor:'#0e81a6',opis:'Samoobsługowe miejsce, w którym dopompujesz koło lub zrobisz drobną naprawę.'}
};

const MIESIACE=['styczniu','lutym','marcu','kwietniu','maju','czerwcu','lipcu','sierpniu','wrześniu','październiku','listopadzie','grudniu'];
// RRRRMMDD; dzień bywa wpisany tylko dla kompletności, więc go nie pokazujemy.
// RRRR0000 = znany tylko rok. 19900000 to wpis zastępczy (nieznana data), nie rok budowy.
function kiedy(v){
 const m=/^(\d{4})(\d{2})\d{2}$/.exec(String(v??'').trim());
 if(!m||m[1]==='1990')return '';
 const mies=Number(m[2]);
 if(mies>12)return '';
 return mies?`w ${MIESIACE[mies-1]} ${m[1]} roku`:`w ${m[1]} roku`;
}
function dlugosc(v){
 const n=Number(String(v??'').replace(',','.'));
 if(!Number.isFinite(n)||n<=0)return '';
 return n<1000?`${Math.round(n)} m`:`${(n/1000).toLocaleString('pl-PL',{maximumFractionDigits:2})} km`;
}
const duza=s=>s?s.charAt(0).toLocaleUpperCase('pl')+s.slice(1):'';
const czysty=v=>String(v??'').replace(/\s+/g,' ').trim();
const jestPrzejazdem=s=>/^prze[jz]{1,2}a[zd]{1,2}y?( dla)? rower/i.test(s);
function nazwaOdcinka(v){
 const s=czysty(v);
 return !s||/^(line|poza krakowem)$/i.test(s)?'':duza(s);
}
function nawierzchnia(v){
 const s=czysty(v).toLowerCase();
 const poprawki={asflat:'asfalt',plyty:'płyty','plytki chodnikowe':'płytki chodnikowe','plyty chodnikowe 50x50':'płyty chodnikowe 50 × 50 cm'};
 return poprawki[s]||s;
}
function szerokosc(v){
 const n=Number(String(v??'').replace(',','.'));
 return Number.isFinite(n)&&n>0?n.toLocaleString('pl-PL')+' m':'';
}
function odmiana(n,[jeden,kilka,wiele]){
 if(n===1)return jeden;
 const d=n%10,s=n%100;
 return d>=2&&d<=4&&!(s>=12&&s<=14)?kilka:wiele;
}
const el=(tag,klasa,tekst)=>{const n=document.createElement(tag);if(klasa)n.className=klasa;if(tekst)n.textContent=tekst;return n};

function naglowek(typ,tytul,punkt){
 const kafelek=el('div','dp-obj-type');
 const probka=el('span',punkt?'dp-obj-dot':'dp-obj-line');
 probka.setAttribute('aria-hidden','true');
 if(punkt)probka.style.background=typ.kolor;else{probka.style.borderTopColor=typ.kolor;probka.style.borderTopStyle=typ.linia}
 kafelek.append(probka,el('span','',tytul===typ.nazwa?'Bez nazwy na mapie':typ.nazwa));
 return [kafelek,el('h2','dp-obj-title',tytul)];
}
function fakty(wiersze){
 const lista=el('dl','dp-obj-facts');
 for(const [nazwa,wartosc] of wiersze){
  if(!wartosc)continue;
  const w=el('div');w.append(el('dt','',nazwa),el('dd','',wartosc));lista.append(w);
 }
 return lista.childElementCount?lista:null;
}
function wiedza(typ,tytulOpisu){
 const s=el('section','dp-obj-know');
 s.append(el('h3','',tytulOpisu),el('p','',typ.opis));
 if(typ.teren){
  s.append(el('h3','','Jak to poznasz na ulicy'));
  const w=el('div','dp-obj-sign');
  if(typ.znak){
   const f=el('figure');
   const obraz=el('div');obraz.innerHTML=ZNAKI[typ.znak][0]; // stały rysunek z tego pliku, nie dane z mapy
   f.append(obraz,el('figcaption','',ZNAKI[typ.znak][1]));w.append(f);
  }
  w.append(el('p','',typ.teren));s.append(w);
 }
 if(typ.zasady){
  s.append(el('h3','','Jak jechać'));
  const u=el('ul');for(const z of typ.zasady)u.append(el('li','',z));s.append(u);
 }
 return s;
}

function widokOdcinka(p){
 const kat=czysty(p.category),planowany=/^(ddr|cpr|kontraruch|kontrapas)-?p$/.test(kat);
 const typ=planowany?BUDOWA:TYPY[kat];
 if(!typ)return null;
 const root=el('div','dp-obj');
 const uwaga=czysty(p.additional_info);
 const przejazd=jestPrzejazdem(uwaga)||jestPrzejazdem(czysty(p.name));
 const jednokier=/^(one-way|ddr jednokierunkowa)$/i.test(uwaga);
 const data=planowany?'':kiedy(p.date);
 root.append(...naglowek(typ,nazwaOdcinka(p.name)||typ.nazwa,false));
 const f=fakty([
  ['Docelowo',planowany?TYPY[kat.replace(/-?p$/,'')].nazwa:''],
  ['Długość zaznaczonego odcinka',dlugosc(p.len_m)],
  [typ.data||'Data',data],
  ['Nawierzchnia',nawierzchnia(p.surface)],
  ['Szerokość',szerokosc(p.width)],
  ['Kierunek',jednokier?'jednokierunkowy':''],
  ['Fragment',przejazd?'przejazd dla rowerów':'']
 ]);
 if(f)root.append(f);
 root.append(wiedza(typ,planowany?'Co to znaczy':'Co to jest'));
 if(uwaga&&!przejazd&&!jednokier&&!/^kontraruch$/i.test(uwaga))root.append(el('p','dp-obj-note','Uwaga do odcinka: '+uwaga));
 return root;
}
function widokPunktu(grupa,p){
 const typ=PUNKTY[grupa],root=el('div','dp-obj'),n=Number(p.liczba);
 root.append(...naglowek(typ,duza(czysty(p.adres||p.nazwa))||typ.nazwa,true));
 const f=fakty([
  ['Liczba',typ.jednostki&&n>0?`${n} ${odmiana(n,typ.jednostki)}`:''],
  ['Opis',duza(czysty(p.opis))]
 ]);
 if(f)root.append(f);
 root.append(wiedza(typ,'Do czego służy'),el('p','source-credit','Źródło: Zarząd Transportu Publicznego w Krakowie'));
 return root;
}
// Zwraca gotowy element albo null, gdy słownik nie zna obiektu (wtedy zostaje panel ogólny).
function view(grupa,p={}){
 if(PUNKTY[grupa])return widokPunktu(grupa,p);
 if(grupa==='suggestions'||grupa==='construction'||String(grupa).startsWith('infra:'))return widokOdcinka(p);
 return null;
}
window.DPInfraSlownik={view,kiedy,dlugosc,odmiana};
})();
