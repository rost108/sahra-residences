/* Language by place. The country comes from the device's time zone, so nothing is sent anywhere and it works from a file too.
   Order: ?lang= in the address → the visitor's own choice → the country → the browser's language → English.
   A new language = its time zones in PLACES and a dictionary in DICT; the key is the English text on the page. */
(() => {
const PLACES = {uk:['Europe/Kyiv','Europe/Kiev','Europe/Uzhgorod','Europe/Zaporozhye','Europe/Simferopol']};
const uk = {
  // page head, menu
  'Sahra Residences — park-side living in Dubai':'Sahra Residences — життя біля парку в Дубаї',
  'Sections':'Розділи','Menu':'Меню','Close menu':'Закрити меню','Mobile menu':'Меню',
  'Concept':'Квартал','Choose a home':'Обрати квартиру','Amenities':'Зручності','Location':'Розташування','Progress':'Будівництво','Home types':'Типи квартир','Questions':'Запитання',
  'Book a viewing':'Записатися на перегляд','Book a':'Записатися','viewing':'на перегляд',
  // tower
  'Choose a floor':'Оберіть поверх','Sahra Residences, Tower A, at dusk on the lagoon':'Sahra Residences, вежа A, у сутінках біля лагуни','Floors of the tower':'Поверхи вежі',
  'Freehold apartments · Dubai Lagoon':'Квартири у власність · Dubai Lagoon','The city nearby,':'Місто поруч,','calm':'спокій','at home':'вдома',
  'Tower A handover: Q4 2027.':'Здача вежі A: IV квартал 2027.','. Pick a floor to see plans.':'. Оберіть поверх, щоб побачити плани.','Pick a floor to see plans.':'Оберіть поверх, щоб побачити плани.',
  'Filter by size':'Фільтр за розміром','All homes':'Усі','All':'Усі','Studio':'Студія','1 bed':'1 спальня','2 bed':'2 спальні','3 bed':'3 спальні',
  'Show apartment · 3 bed':'Шоурум · 3 спальні','Walk through the rooms':'Пройтися кімнатами','Floors':'Поверхи','Floor · availability':'Поверх · вільно','Floor':'Поверх','available':'вільно',
  'Available':'Вільна','Reserved':'Заброньована','Sold':'Продана','Hover the tower · click a floor or a home':'Наведіть на вежу · натисніть поверх або квартиру',
  'Floor {0}':'Поверх {0}','Floor {0}: {1} {2} available':'Поверх {0}, вільних квартир: {1}','{0} {1} available':'Вільних квартир: {0}','Fully reserved':'Вільних квартир немає','No {0} homes available':'Немає вільних: {0}',
  '{0}{1}, from {2} (illustrative)':'{0}{1}, від {2} (умовна ціна)','{0} to ':'від {0} до ',
  'Apartment {0}':'Квартира {0}','Click to open the plan':'Натисніть, щоб відкрити план','Click to view':'Натисніть, щоб переглянути','Apartment {0}, {1}, {2}':'Квартира {0}, {1}, {2}','Apartment {0}, {1}, {2} square metres, {3}':'Квартира {0}, {1}, {2} квадратних метрів, {3}',
  // film, marquee
  'Fly over the district':'Політ над районом','Downtown Dubai from above at night':'Центр Дубая вночі з висоти','Downtown · 12 minutes’ drive':'Центр · 12 хвилин автомобілем','The whole city':'Усе місто','at your feet':'біля ваших ніг',
  'Lagoon park':'Парк біля лагуни','200 steps':'200 кроків','to the water':'до води','Homes':'Квартири','38 to 112 m²,':'Від 38 до 112\u00a0м²,','each with a balcony':'кожна з балконом',
  'Phase 1 · Tower A · handover Q4 2027':'Перша черга · вежа A · здача у IV кварталі 2027','Come and see':'Приїздіть і','it in daylight':'побачте все вдень',
  'Highlights':'Головне','Lagoon park in 3 minutes':'Парк за 3 хвилини','A balcony in every home':'Балкон у кожній квартирі','District cooling':'Централізоване охолодження','Infinity pool':'Панорамний басейн',
  // concept
  'A quarter that makes you slow down':'Квартал, де хочеться сповільнитися',
  'Towers line the perimeter, so the courtyard stays shaded, quiet and green all year. Cars go straight underground, so children have a car-free courtyard to play in.':'Вежі стоять по периметру, тому двір цілий рік затінений, тихий і зелений. Автомобілі одразу заїжджають під землю, і діти граються у дворі без машин.',
  'The tower in parts':'Вежа по частинах','Tower A from its top floors down to the courtyard':'Вежа A від верхніх поверхів до двору','Which floor suits you?':'На якому поверсі жити?','{0} available: {1}':'Вільних: {0} · {1}','{0} studio':'студія {0}','{0} studios':'студій {0}','{0} one-bed':'з 1 спальнею {0}','{0} two-bed':'з 2 спальнями {0}','{0} three-bed':'з 3 спальнями {0}','Plans of floor {0}':'Плани поверху {0}',
  'The four highest floors: the city to the north, the lagoon and park to the south.':'Чотири найвищі поверхи: на північ місто, на південь лагуна й парк.',
  'Ten floors in the middle of the tower, with seven homes on each.':'Десять поверхів у середині вежі, на кожному сім квартир.','Closest to the courtyard and the park.':'Найближчі до двору й парку.',
  
  'residential towers':'житлові вежі','ha private courtyard':'га закритого двору','homes in the quarter':'квартир у кварталі','steps to the lagoon':'кроків до лагуни',
  // home types
  'Four types of home':'Чотири типи квартир','From a 38 m² studio to a 112 m² three-bedroom. Every home has floor-to-ceiling glass and its own balcony. Live availability below.':'Від студії 38 м² до квартири 112 м² з трьома спальнями. У кожній — вікна від підлоги до стелі й власний балкон. Нижче видно, скільки квартир вільно.',
  'One bedroom':'Одна спальня','Two bedrooms':'Дві спальні','Three bedrooms':'Три спальні','Type S':'Тип S','Type A':'Тип A','Type B':'Тип B','Type C':'Тип C','from {0} · illustrative price':'від {0} · умовна ціна',
  'Net area':'Чиста площа','Balcony':'Балкон','View':'Вид','Room areas are gross':'Площі кімнат — зі стінами','{0} available now':'Зараз вільно: {0}','See them on the tower':'Показати на вежі','Walk the show home':'Пройтися шоурумом','{0} interior':'{0}, інтер’єр','{0} plan':'{0}, план','{0} or {1}':'{0} або {1}',
  // amenities
  'Everything you need —':'Усе потрібне\u00a0—','within the quarter':'у межах кварталу','rooftop, 25 m':'на даху, 25 м','3 minutes on foot':'3 хвилини пішки','Padel courts':'Корти для паделу','shaded, floodlit':'з навісом і освітленням','Café & bakery':'Кав’ярня та пекарня','ground floor':'на першому поверсі','Co-working':'Коворкінг','for residents':'для мешканців','Kids\' club':'Дитячий клуб','indoor, air-conditioned':'у приміщенні, з кондиціонером',
  // location
  'Map of the district: Sahra Residences beside Lagoon park, on the lagoon side':'Мапа району: Sahra Residences поруч із парком, з боку лагуни','Lagoon':'Лагуна','Metro':'Метро','Close to everything that matters':'Близько до всього важливого','Metro station':'Станція метро','5 min walk':'5 хв пішки','Downtown Dubai':'Центр Дубая','12 min drive':'12 хв автомобілем','Beach':'Пляж','15 min drive':'15 хв автомобілем','DXB airport':'Аеропорт DXB','20 min drive':'20 хв автомобілем',
  // progress
  'Construction progress':'Хід будівництва','Phase 1 is Tower A, handover Q4 2027. Towers B, C and D follow in later phases. Each percentage is for the work named under it, not for the whole tower. Payments are escrow-protected.':'Перша черга — вежа A, здача у IV кварталі 2027. Вежі B, C і D — у наступних чергах. Кожен відсоток стосується робіт, названих під ним, а не всієї вежі. Платежі захищено ескроу-рахунком.',
  'Tower A':'Вежа A','Tower B':'Вежа B','Tower C':'Вежа C','Tower D':'Вежа D','Structure, facade and glazing complete':'Каркас, фасад і скління завершено','Facade and services':'Фасад та інженерні мережі','Concrete frame':'Бетонний каркас','Foundations':'Фундамент',
  // questions
  'Before you book':'Перед записом','When is handover?':'Коли здача?','Phase 1 is Tower A, where all the homes on this page are. Its handover is Q4 2027; the structure, facade and glazing are complete.':'Перша черга — вежа A, у ній усі квартири на цій сторінці. Здача у IV кварталі 2027; каркас, фасад і скління завершено.',
  'What can I see now?':'Що можна побачити зараз?','The sales gallery, a furnished show home and the courtyard. On this page you can open the plan of every apartment in Tower A.':'Відділ продажу, мебльований шоурум і двір. На цій сторінці можна відкрити план кожної квартири вежі A.',
  'Can I view it from abroad?':'Чи можна подивитися з-за кордону?','Yes. Choose “Video tour” in the form below.':'Так. Оберіть «Відеотур» у формі нижче.',
  'Can I buy as a foreign national?':'Чи може купити іноземець?','Yes. Homes at Sahra Residences are freehold: a foreign buyer can own an apartment here in full.':'Так. Квартири в Sahra Residences продаються у повну власність: іноземець може повністю володіти квартирою.',
  'How much does an apartment cost?':'Скільки коштує квартира?','Illustrative prices start from AED 950,000 for a studio, AED 1,125,000 for one bedroom, AED 1,700,000 for two bedrooms and AED 2,800,000 for three bedrooms. The price of each home is on request: pick one on the':'Умовні ціни в дирхамах ОАЕ (AED): студія від 950\u00a0000\u00a0AED, одна спальня від 1\u00a0125\u00a0000\u00a0AED, дві спальні від 1\u00a0700\u00a0000\u00a0AED, три спальні від 2\u00a0800\u00a0000\u00a0AED. Ціна конкретної квартири — за запитом: оберіть її на','tower':'вежі','and press “Get price and viewing”.':'і натисніть «Запитати ціну й перегляд».',
  'How are my payments protected?':'Як захищено мої платежі?','Payments are escrow-protected: they are held in an escrow account, not paid straight to the developer.':'Платежі захищено: гроші зберігаються на ескроу-рахунку, а не йдуть одразу забудовнику.',
  // form
  'Viewing':'Перегляд','Come and see it in person':'Приїздіть і подивіться самі','Visit the sales gallery, a furnished show home and the courtyard — or book a video tour from abroad.':'Завітайте до відділу продажу, мебльованого шоуруму та двору — або замовте відеотур з-за кордону.',
  'How would you like to see it?':'Як вам зручно подивитися?','In person':'Особисто','Video tour':'Відеотур','Name':'Ім’я','Phone or email':'Телефон або email','For a phone number, include the country code':'Телефон — із кодом країни','Interested in':'Що цікавить','Investment':'Інвестиція','Not sure yet':'Ще не вирішили','Apartment {0} · {1}':'Квартира {0} · {1}',
  'Thank you. We will contact you within one working day to agree a time for your':'Дякуємо. Ми зв’яжемося з вами протягом одного робочого дня, щоб погодити час','of viewing':'перегляду','of video tour':'відеотуру','(Concept page — nothing is sent.)':'(Це концепт: нічого не надсилається.)',
  'Please enter your name':'Вкажіть, будь ласка, ім’я','Enter a phone number or an email':'Вкажіть телефон або email',
  'Sahra Residences, Dubai':'Sahra Residences, Дубай','Portfolio concept. Brand, prices, figures and plans are fictional. Interiors and amenities are visualisations. Aerial photos: Unsplash. Typeface: e-Ukraine by Dmytro Rastvortsev, CC BY 4.0.':'Концепт для портфоліо. Бренд, ціни, цифри й плани вигадані. Інтер’єри та зручності — візуалізації. Аерофото: Unsplash. Шрифт e-Ukraine: Дмитро Растворцев, CC BY 4.0.',
  // floor and apartment
  'Floor explorer':'Огляд поверху','Floor, furnished cut-away':'Поверх у розрізі, з меблями','Floor {0}, furnished cut-away':'Поверх {0} у розрізі, з меблями','View mode':'Вигляд','Plan':'План','Photo':'Фото','Furniture':'Меблі','Close':'Закрити','3D model of the apartment. Drag to orbit.':'3D-модель квартири. Потягніть, щоб обернути.',
  '← Tower':'← Вежа','← Floor {0}':'← Поверх {0}','Garden floors':'Нижні поверхи','Mid floors':'Середні поверхи','Sky floors':'Верхні поверхи','Floor above':'Поверх вище','Floor below':'Поверх нижче',
  '{0} of 7 homes available.':'Вільно {0} із 7 квартир.','No':'немає','{0} {1} {2} available on this floor.':'Вільних на цьому поверсі ({1}): {0}.','North side looks over the city, south side over the lagoon and park.':'Північна сторона виходить на місто, південна — на лагуну й парк.',
  'balcony {0} m²':'балкон\u00a0{0}\u00a0м²','Typical floor shown furnished. Concept for a portfolio: building, layouts and availability are fictional.':'Показано типовий поверх із меблями. Концепт для портфоліо: будинок, планування й наявність вигадані.',
  'Lagoon & park':'Лагуна й парк','City':'Місто','Lagoon & park view':'вид на лагуну й парк','City view':'вид на місто',
  'One-bedroom home':'Квартира з однією спальнею','Two-bedroom home':'Квартира з двома спальнями','Three-bedroom home':'Квартира з трьома спальнями','{0} with a {1} m² balcony.':'{0}, балкон {1}\u00a0м².',
  'Floor plan':'План','3D view':'3D','Walk through':'Прогулянка','Status':'Статус','Facade width':'Ширина фасаду','Ceiling height':'Висота стелі','{0} from (illustrative)':'{0}, від (умовно)','Price of this home':'Ціна цієї квартири','On request':'За запитом',
  'Last viewed: {0}':'Переглядали: {0}','Rooms (gross)':'Кімнати (площа зі стінами)','Or see a similar available home · {0}':'Або подивіться схожу вільну · {0}','Get price and viewing':'Запитати ціну й перегляд','Join the waiting list':'До списку очікування','See a similar home · {0}':'Схожа квартира · {0}','Ask about similar homes':'Запитати про схожі',
  'Furnished plan of apartment {0}':'План квартири {0} з меблями','{0} home, living room':'{0}, вітальня','{0} home · visualisation of this type':'{0} · візуалізація цього типу','Balcony {0} m² · {1} · {2}':'Балкон {0} м² · {1} · {2}','facing south':'на південь','facing north':'на північ',
  'Loading the 3D view…':'Завантажуємо 3D…','The 3D view could not load. Here is the floor plan instead.':'3D не завантажилося. Показуємо план квартири.',
  'Living & sleeping':'Вітальня-спальня','Bath':'Ванна','Kitchen':'Кухня','Bedroom':'Спальня','Living & kitchen':'Вітальня з кухнею','Hall':'Хол','Bedroom 1':'Спальня 1','Bedroom 2':'Спальня 2','Bedroom 3':'Спальня 3','Living, dining & kitchen':'Вітальня, їдальня та кухня','Shower & laundry':'Душова з пральнею','Main bedroom':'Головна спальня','En-suite':'Ванна спальні','Storage':'Комора',
  'Living':'Вітальня','Bed':'Спальня','Bed 1':'Сп. 1','Bed 2':'Сп. 2','Bed 3':'Сп. 3','Shower':'Душова','Main bed':'Спальня','Store':'Комора',
  // request dialog
  'Price and viewing':'Ціна та перегляд','An advisor will send you the price of this home and agree a time to see it.':'Консультант надішле ціну цієї квартири й погодить час перегляду.','Send request':'Надіслати запит','Cancel':'Скасувати','Thank you':'Дякуємо','An advisor will get back to you within one working day.':'Консультант відповість протягом одного робочого дня.',
  'An advisor will get back to you about Apartment {0} within one working day.':'Консультант відповість щодо квартири {0} протягом одного робочого дня.','An advisor will send you the price of Apartment {0} and agree a viewing time within one working day.':'Консультант надішле ціну квартири {0} і погодить час перегляду протягом одного робочого дня.','An advisor will send you the price of Apartment {0} and agree a time for your video tour within one working day.':'Консультант надішле ціну квартири {0} і погодить час відеотуру протягом одного робочого дня.',
  // show-home tour
  'Sending…':'Надсилаємо…','Could not send. Please check the connection and try again.':'Не вдалося надіслати. Перевірте зв’язок і спробуйте ще раз.','Too many requests. Please try again in ten minutes.':'Забагато заявок. Спробуйте ще раз за десять хвилин.','Portfolio concept: homes and prices are fictional. We keep your name and contact only for this request.':'Концепт для портфоліо: квартири й ціни вигадані. Ім’я та контакт зберігаємо лише для цього запиту.','(Concept page: your request is saved in a demo database.)':'(Це концепт: заявку збережено в демонстраційній базі.)','Please check your name and your phone or email.':'Перевірте ім’я та телефон або пошту.','all are reserved or sold':'усі заброньовані або продані','Could not send. Please try again a little later.':'Не вдалося надіслати. Спробуйте ще раз трохи згодом.','Slide a finger along the tower':'Проведіть пальцем по будинку','or tap a floor':'або торкніться поверху','Open':'Відкрити','Back to the list of floors':'До списку поверхів','Pause the film':'Зупинити відео','Play the film':'Увімкнути відео','Pause the walk-through':'Зупинити прогулянку','Play the walk-through':'Продовжити прогулянку','Show apartment walk-through':'Прогулянка шоурумом','Sahra · Show apartment':'Sahra · Шоурум','Drag to look · ← → or 1–4 to move · Esc to leave':'Потягніть, щоб роззирнутися · ← → або 1–4 — перейти · Esc — вийти','Close walk-through':'Закрити прогулянку','Three-bedroom home · 112 m² · lagoon side':'Три спальні · 112 м² · бік лагуни','Rooms':'Кімнати','Previous room':'Попередня кімната','Next room':'Наступна кімната','Plan with the camera position':'План із позицією камери','You are here':'Ви тут','{0}, show apartment':'{0}, шоурум',
  'Great room':'Вітальня','Kitchen & dining':'Кухня та їдальня','Terrace':'Тераса','Calacatta marble island':'Острів із мармуру Calacatta','Bouclé sofa':'Диван із букле','Glass globe pendants':'Скляні підвісні світильники','Open water view':'Вид на воду','Marble kitchen':'Мармурова кухня','Walnut dining table':'Стіл із горіха','Oak entrance door':'Дубові вхідні двері','Teak loungers':'Шезлонги з тику','Frameless glass balustrade':'Скляна огорожа без рами','Lagoon view':'Вид на лагуну','Travertine deck':'Підлога з травертину','Linen bedding':'Лляна постіль','Sheer linen curtains':'Прозорі лляні штори','Lagoon-facing glass':'Вікно на лагуну','Oak wardrobe':'Дубова шафа',
};
const DICT = {uk}, LANGS = ['en', ...Object.keys(DICT)], KEY = 'sahra-lang';
const store = v => { try{ return v ? localStorage.setItem(KEY, v) : localStorage.getItem(KEY); }catch{ return null; } };
const ok = l => LANGS.includes(l) ? l : null;
const asked = ok(new URLSearchParams(location.search).get('lang')); if(asked) store(asked);
const byPlace = () => { try{ const z = Intl.DateTimeFormat().resolvedOptions().timeZone; return Object.keys(PLACES).find(l => PLACES[l].includes(z)); }catch{ return null; } };
const byBrowser = () => (navigator.languages || [navigator.language || '']).map(l => ok(l.slice(0, 2).toLowerCase())).find(Boolean);
const lang = asked || ok(store()) || byPlace() || byBrowser() || 'en', D = DICT[lang];
document.documentElement.lang = lang;
const T = (s, ...a) => (D?.[s] ?? s).replace(/\{(\d)\}/g, (_, i) => a[i]);
const ATTR = ['aria-label', 'alt', 'title', 'placeholder'];
/* translates what is written in the page itself; texts made by scripts go through T() */
function page(root = document.body){
  if(!D) return;
  const tr = s => { const k = s.replace(/\s+/g, ' ').trim(), v = k && D[k]; return v ? s.match(/^\s*/)[0] + v + s.match(/\s*$/)[0] : null; };
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, n => /^(SCRIPT|STYLE|NOSCRIPT)$/.test(n.parentNode.nodeName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT);
  while(w.nextNode()){ const v = tr(w.currentNode.data); if(v !== null) w.currentNode.data = v; }
  for(const e of root.querySelectorAll(ATTR.map(a => `[${a}]`).join())) for(const a of ATTR){ const v = e.hasAttribute(a) && tr(e.getAttribute(a)); if(v) e.setAttribute(a, v); }
  document.title = T(document.title);
}
/* the switch: shows the other language and remembers the choice. The open floor or apartment stays in the address;
   the place on the page, the filter and what was typed travel in this tab's storage and are deleted once read */
const KEEP = 'sahra-keep', SECT = 'main > section';
const kept = (() => { try{ const v = sessionStorage.getItem(KEEP); sessionStorage.removeItem(KEEP); return JSON.parse(v); }catch{ return null; } })();
const other = lang === 'en' ? 'uk' : 'en', full = other === 'en' ? 'English' : 'Українська';
const state = {filter:kept?.filter || 'all'};
function links(root = document){
  for(const a of root.querySelectorAll('a.lang')){ a.href = '?lang=' + other; a.hreflang = a.lang = other; a.setAttribute('aria-label', full); a.querySelector('span').textContent = a.dataset.full !== undefined ? full : other === 'en' ? 'EN' : 'UA'; a.hidden = false; }
}
document.addEventListener('click', e => {
  if(!e.target.closest?.('a.lang') || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault(); store(other);
  const all = [...document.querySelectorAll(SECT)], i = Math.max(0, all.findLastIndex(s => s.getBoundingClientRect().top <= 90)), r = all[i].getBoundingClientRect(), f = document.querySelector('#form');
  try{ sessionStorage.setItem(KEEP, JSON.stringify({i, rise:window.__rise && scrollY < __rise.end ? scrollY / __rise.end : null, at:(90 - r.top) / r.height, top:scrollY < 10, filter:state.filter, form:f && {how:f.how.value, n:f.n.value, p:f.p.value, t:f.t.selectedIndex}})); }catch{}
  location.href = '?lang=' + other + location.hash;
});
function restore(){
  if(!kept) return;
  const f = document.querySelector('#form'), v = kept.form; if(f && v){ f.how.value = v.how; f.n.value = v.n; f.p.value = v.p; f.t.selectedIndex = v.t; }
  if(kept.top) return;
  let left = 8;   // heights settle while fonts and pictures arrive, so aim again until the page stays put or the visitor scrolls
  const stop = () => { left = 0; }; for(const t of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(t, stop, {once:true, passive:true});
  const go = () => { if(left-- <= 0) return; setTimeout(go, 150); window.__lenis?.resize(); const s = document.querySelectorAll(SECT)[kept.i]; if(!s) return; const r = s.getBoundingClientRect(), y = kept.rise != null && window.__rise ? kept.rise * __rise.end : Math.max(0, r.top + scrollY + kept.at * r.height - 90);
    window.__lenis ? __lenis.scrollTo(y, {immediate:true, force:true}) : scrollTo({top:y, behavior:'instant'}); };
  const run = () => setTimeout(() => { window.ScrollTrigger?.refresh(); go(); }, 60);
  document.readyState === 'complete' ? run() : addEventListener('load', run, {once:true});
}
window.SAHRA_I18N = {lang, T, page, links, restore, kept:!!kept, state, num:n => lang === 'uk' ? String(n).replace('.', ',') : String(n)};
})();
