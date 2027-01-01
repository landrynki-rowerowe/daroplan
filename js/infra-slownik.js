'use strict';
// Słownik infrastruktury: zamienia techniczne pola danych na opis dla użytkownika.
// Panel INFRA korzysta z DPInfraSlownik.view(grupa, właściwości). Treść jest tu, a nie w app.js,
// żeby dało się ją poprawiać bez ruszania mapy i później przenieść do CMS (KNOW-001).
// Przepisy: Prawo o ruchu drogowym (art. 17, 27, 33) oraz rozporządzenie w sprawie znaków
// i sygnałów drogowych (§ 37, 40, 44). Stan sprawdzony 31.12.2026.
(()=>{
const NIEBIESKI='#2632ef',ZIELONY='#159924',CZERWONY='#e32626',POMARANCZ='#ee9a12';

// Znaki z assets/znaki/ (źródła: ZRODLA.txt). Jeden rysunek to jeden słupek: znak i ewentualna tabliczka.
const ZNAKI={
 'C-13':{pliki:['c-13'],opis:'Biały rower na niebieskim kole'},
 'C-13/C-16':{pliki:['c-13-c-16-pozioma'],opis:'Pieszy nad rowerem, przedzieleni poziomą kreską'},
 'C-13/C-16 obok siebie':{pliki:['c-13-c-16-pionowa'],opis:'Rower i pieszy obok siebie, przedzieleni pionową kreską'},
 'C-16 z tabliczką':{pliki:['c-16','nie-dotyczy-rowerow'],opis:'Piesi na niebieskim kole, niżej tabliczka „Nie dotyczy” z rowerem'},
 'B-2 z tabliczką':{pliki:['b-2','nie-dotyczy-rowerow'],opis:'Zakaz wjazdu, niżej tabliczka „Nie dotyczy” z rowerem'},
 'P-23 na jezdni':{pliki:['p-23'],opis:'Biały symbol roweru namalowany na jezdni'}
};
// Standardy rowerowe Krakowa: rozdział właściwy dla typu infrastruktury.
const STANDARDY='https://rowerowy.otwartyplan.org/standardy-rowerowe-miasta-krakowa/';

const OBOWIAZEK='Jeśli prowadzi w Twoim kierunku, masz obowiązek z niej korzystać.';
const TYPY={
 ddr:{nazwa:'Droga dla rowerów',kolor:NIEBIESKI,linia:'solid',znaki:['C-13','C-13/C-16 obok siebie'],standard:['06-drogi-dla-rowerow/index.html','Drogi dla rowerów'],data:'Oddany do użytkowania',
  opis:'Droga przeznaczona dla rowerów, oddzielona od jezdni. W skrócie DDR.',
  teren:['Szukaj okrągłego, niebieskiego znaku z białym rowerem. Często obok pieszych oddzielonych białą ',['pionową'],' kreską. Na nawierzchni powinien być także namalowany biały symbol roweru.'],
  zasady:['Jedź prawą stroną i wyprzedzaj z lewej.',OBOWIAZEK,'Gdy zjeżdżasz z niej na jezdnię, włączasz się do ruchu, więc ustąp pierwszeństwa.']},
 cpr:{nazwa:'Droga dla pieszych i rowerów',kolor:NIEBIESKI,linia:'dashed',znaki:['C-13/C-16'],standard:['06-drogi-dla-rowerow/06-04-drogi-dla-rowerow-i-pieszych.html','Drogi dla rowerów i pieszych'],data:'Oddany do użytkowania',
  opis:'Wspólna przestrzeń: piesi i rowerzyści korzystają z całej szerokości drogi.',
  teren:['Na niebieskim, okrągłym znaku są pieszy i rower, przedzieleni białą ',['poziomą'],' kreską.'],
  zasady:['Pieszy ma tu pierwszeństwo. Zachowaj szczególną ostrożność.','Zwolnij przy mijaniu i zostaw pieszym miejsce.','Jeśli dzwonisz, to tylko informacyjnie, delikatnie.',OBOWIAZEK]},
 c16t22:{nazwa:'Chodnik, po którym można jechać rowerem',kolor:NIEBIESKI,linia:'dotted',znaki:['C-16 z tabliczką'],standard:['04-ruch-rowerowy-w-jezdni-na-zasadach/index.html','Ruch rowerowy na zasadach ogólnych'],data:'Wyznaczony',
  opis:'Droga dla pieszych, na którą znak wpuszcza także rowery. Możesz z niej skorzystać, ale nie musisz.',
  teren:'Pod niebieskim znakiem z pieszymi jest tabliczka „Nie dotyczy” z symbolem roweru.',
  zasady:['Jesteś gościem: ustępuj pieszym pierwszeństwa.','Jedź powoli, w tempie zbliżonym do pieszego.']},
 pord:{nazwa:'Chodnik przy szybkiej ulicy',kolor:NIEBIESKI,linia:'dotted',data:'Dopuszczony dla rowerów',standard:['','Spis treści'],
  opis:'Droga dla pieszych, po której możesz jechać rowerem, bo spełnia trzy warunki:',
  warunki:['ma co najmniej 2 m szerokości,','na jezdni wolno jechać szybciej niż 50 km/h,','nie ma tu drogi ani pasa dla rowerów.'],
  teren:'Nie ma tu specjalnego oznakowania dla rowerzystów. Zezwolenie wynika z samych przepisów.',
  zasady:['Jedź powoli, w tempie zbliżonym do pieszego.','Ustępuj pieszym pierwszeństwa i nie utrudniaj im ruchu.']},
 pas:{nazwa:'Pas ruchu dla rowerów',kolor:ZIELONY,linia:'solid',znaki:['P-23 na jezdni'],standard:['05-pasy-ruchu-dla-rowerow/index.html','Pasy ruchu dla rowerów'],data:'Wyznaczony',
  opis:'Część jezdni wydzielona linią i przeznaczona dla rowerów.',
  teren:'Na jezdni jest linia i biały symbol roweru, czasem także czerwona nawierzchnia.',
  zasady:['Jedź w tym samym kierunku co samochody na sąsiednim pasie.','Jeśli pas prowadzi w Twoim kierunku, masz obowiązek z niego korzystać.','Uważaj na otwierane drzwi zaparkowanych samochodów.']},
 kontrapas:{nazwa:'Kontrapas rowerowy',kolor:ZIELONY,linia:'dashed',znaki:['B-2 z tabliczką'],standard:['05-pasy-ruchu-dla-rowerow/05-03-kontrapasy.html','Kontrapasy'],data:'Wyznaczony',
  opis:'Pas dla rowerów na ulicy jednokierunkowej, prowadzący w stronę przeciwną do ruchu samochodów.',
  teren:'Przy wjeździe „pod prąd” pod znakiem zakazu wjazdu jest tabliczka „Nie dotyczy” z rowerem, a na jezdni wydzielony pas.',
  zasady:['Kontrapasem jedź tylko pod prąd ruchu samochodów.','Jadąc zgodnie z kierunkiem ulicy, korzystaj z jezdni.','Uważaj na skrzyżowaniach: nie każdy spodziewa się roweru z tej strony.']},
 kontraruch:{nazwa:'Kontraruch rowerowy',kolor:ZIELONY,linia:'dashed',znaki:['B-2 z tabliczką'],standard:['04-ruch-rowerowy-w-jezdni-na-zasadach/04-02-dwukierunkowy-ruch-rowerow-w-ulicach.html','Dwukierunkowy ruch rowerów w ulicach jednokierunkowych'],data:'Wprowadzony',
  opis:'Ulica jednokierunkowa dla samochodów, a dwukierunkowa dla rowerów. Nie ma tu osobnego pasa.',
  teren:'Pod znakiem zakazu wjazdu jest tabliczka „Nie dotyczy” z rowerem. Na drugim końcu ulicy taka sama tabliczka wisi pod znakiem drogi jednokierunkowej.',
  zasady:['Trzymaj się prawej strony, także gdy jedziesz pod prąd samochodów.','Przy mijaniu zwolnij, bo ulica bywa wąska.','Niepisana zasada: ustępuje ten, kto ma zaparkowane auta po swojej stronie. Stoją po stronie samochodu? Pierwszeństwo masz Ty. Stoją po Twojej? Przepuść samochód. Stoją po obu? Musicie się dogadać :)','Uważaj na skrzyżowaniach: nie każdy spodziewa się roweru z tej strony.']},
 suggestion:{nazwa:'Sugerowana trasa',kolor:CZERWONY,linia:'dotted',standard:['04-ruch-rowerowy-w-jezdni-na-zasadach/index.html','Ruch rowerowy w jezdni na zasadach ogólnych'],
  opis:'Połączenie w ruchu ogólnym, które podpowiada DaRoPlan. Nie ma tu osobnej infrastruktury rowerowej.',
  teren:'Nie szukaj znaków rowerowych. To wskazówka na mapie, a nie oznakowany szlak.',
  zasady:['Jedź jezdnią, blisko prawej krawędzi.','Obowiązują Cię te same znaki co kierowców.']}
};
const BUDOWA={nazwa:'W budowie lub w przygotowaniu',kolor:POMARANCZ,linia:'dashed',
 opis:'Ten odcinek jest planowany, przygotowywany albo budowany. Może być jeszcze nieprzejezdny.'};
const PUNKTY={
 stojaki:{nazwa:'Stojaki rowerowe',standard:['09-parkingi-stojaki-dla-rowerow.html','Parkingi dla rowerów'],kolor:'#0071ac',jednostki:['stojak','stojaki','stojaków'],opis:'Miejsce, w którym przypniesz rower. Najbezpieczniej przypiąć do stojaka ramę, a nie samo koło.'},
 shelters:{nazwa:'Wiata rowerowa',standard:['09-parkingi-stojaki-dla-rowerow.html','Parkingi dla rowerów'],kolor:'#c026d3',opis:'Zadaszone miejsce na rower, dobre na dłuższy postój i na deszcz.'},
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
 return [el('h2','dp-obj-title',tytul),kafelek];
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
 if(typ.warunki){const u=el('ul');for(const w of typ.warunki)u.append(el('li','',w));s.append(u)}
 if(typ.teren){
  s.append(el('h3','','Jak to poznasz na ulicy'));
  const w=el('div','dp-obj-sign');
  if(typ.znaki){
   const grupa=el('div','dp-obj-signs');
   for(const nazwa of typ.znaki){
    const f=el('figure');
    ZNAKI[nazwa].pliki.forEach((plik,i)=>{const img=el('img');img.src=`assets/znaki/${plik}.svg`;img.alt=i?'':ZNAKI[nazwa].opis;f.append(img)});
    f.append(el('figcaption','',nazwa));grupa.append(f);
   }
   w.append(grupa);
  }
  const opis=el('p');
  for(const c of [].concat(typ.teren))opis.append(Array.isArray(c)?el('strong','',c[0]):c);
  w.append(opis);s.append(w);
 }
 if(typ.zasady){
  s.append(el('h3','','Jak jechać'));
  const u=el('ul');for(const z of typ.zasady)u.append(el('li','',z));s.append(u);
 }
 return s;
}
function standard(typ){
 if(!typ.standard)return [];
 const a=el('a','action',`Standardy rowerowe Krakowa: ${typ.standard[1]} →`);
 a.href=STANDARDY+typ.standard[0];a.target='_blank';a.rel='noopener';
 return [a];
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
 root.append(...standard(planowany?TYPY[kat.replace(/-?p$/,'')]:typ));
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
 root.append(wiedza(typ,'Do czego służy'),...standard(typ),el('p','source-credit','Źródło: Zarząd Transportu Publicznego w Krakowie'));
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
