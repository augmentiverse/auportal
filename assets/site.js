const all = (selector, root = document) => [...root.querySelectorAll(selector)];
const french = document.documentElement.lang === 'fr';
const arabic = document.documentElement.lang === 'ar';


// Shared navigation and local display preferences for the three editions.
const local = (en,fr,ar) => arabic ? ar : french ? fr : en;
const root = local('/', '/fr/', '/ar/');
const html = document.documentElement;
const actions = document.querySelector('.header-actions');
const toggleTheme = document.createElement('button');
toggleTheme.className='mode-switch';
function theme(light) {
  html.dataset.theme=light?'light':'dark';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',light?'#f7f8f6':'#081f38');
  toggleTheme.title = light ? local('Dark theme','Mode sombre','الوضع الداكن') : local('Light theme','Mode clair','الوضع الفاتح');
  toggleTheme.setAttribute('aria-label',toggleTheme.title);
  toggleTheme.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">'+(light?'<path d="M21 14A9 9 0 0 1 10 3a8 8 0 0 0 11 11Z"/>':'<circle cx="12" cy="12" r="4"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4M4 4l3 3m10 10 3 3M4 20l3-3M17 7l3-3"/>')+'</svg>';
}
let light=false;
try {light=localStorage.getItem('av-theme')==='light'} catch {}
theme(light);
toggleTheme.addEventListener('click',()=>{
  theme(html.dataset.theme!=='light');
  try {localStorage.setItem('av-theme',html.dataset.theme)} catch {}
});
actions?.querySelector('.mobile-menu')?.before(toggleTheme);
const desktop=document.querySelector('.desktop-nav');
const mobile=document.querySelector('.mobile-menu nav');
function navLink(path,label){
  const a=document.createElement('a');
  a.href=root+path;
  a.textContent=label;
  if(location.pathname===a.pathname && !a.hash)a.setAttribute('aria-current','page');
  return a;
}
const atlasName=local('Atlas','Atlas','الأطلس'), watch=local('Observatory','Observatoire','المرصد');
const guide=local('AR glasses','Lunettes de RA','نظارات الواقع المعزّز');
if(desktop && mobile){
  const [technologies,standards]=all('.nav-drop',desktop);
  const concept=desktop.querySelector('a');
  if(technologies && standards && concept){
    concept.textContent=local('Understand','Comprendre','مدخل');
    const rename=(drop,label,path,extra)=>{
      drop.querySelector('summary').firstChild.textContent=label;
      const shortcut=navLink(path,extra);
      shortcut.className='drop-all';
      drop.querySelector('.dropdown').prepend(shortcut);
    };
    rename(technologies,atlasName,'#atlas',local('Interactive atlas','Atlas interactif','الأطلس التفاعلي')+' →');
    rename(standards,watch,'observatory/',local('Compare WebXR and OpenXR','Comparer WebXR et OpenXR','مقارنة WebXR وOpenXR')+' →');
    const focus=navLink('guides/',local('Field guide','Guide pratique','الدليل الميداني')+' →');
    focus.className='drop-all';
    technologies.querySelector('.dropdown').prepend(focus);
    const app=desktop.querySelector('a[href="'+root+'applications/"]');
    if(app)app.textContent=local('Use cases','Cas d’usage','التطبيقات');
    mobile.prepend(navLink('guides/',local('Field guide','Guide pratique','الدليل الميداني')),navLink('#atlas',atlasName),navLink('observatory/',watch),navLink('guides/ar-glasses/',guide));
    mobile.addEventListener('click',e=>{if(e.target.closest('a'))mobile.closest('details').open=false});
    desktop.addEventListener('click',e=>{const menu=e.target.closest('details');if(menu&&e.target.closest('a'))menu.open=false});
  }
}
const langMenu=actions?.querySelector('.language-switch');
const narrow=matchMedia('(max-width: 640px)');
function placeLanguages(){
  if(!langMenu||!mobile)return;
  if(narrow.matches)mobile.prepend(langMenu);
  else actions.prepend(langMenu);
}
placeLanguages();
narrow.addEventListener('change',placeLanguages);
all('.scene').forEach(scene=>{
  const buttons=all('button',scene);
  const pins=scene.querySelector('.pins'), data=scene.querySelector('.values');
  buttons.forEach((btn,index)=>btn.addEventListener('click',()=>{
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
    scene.dataset.view=String(index);
    pins.hidden=index!==1;
    data.hidden=index!==2;
  }));
});
all('.page-hero-grid.with-map .constellation').forEach(panel=>{
  const details=document.createElement('details'), summary=document.createElement('summary');
  summary.textContent=local('Explore connections','Explorer les connexions','استكشاف الروابط');
  details.className='compact-graph';
  panel.before(details);
  details.append(summary,panel);
  const handle=()=>{details.open=!narrow.matches};
  handle();
  narrow.addEventListener('change',handle);
});

// Keep the user's place when switching between equivalent pages.
all('[data-language-switch]').forEach(link => {
  function updateLanguageLink() {
    const url = new URL(link.href);
    url.hash = location.hash;
    const query = new URLSearchParams(location.search);
    // Categories use shared stable values; free-text search belongs to its language.
    if (!location.pathname.endsWith('/search/') && link.lang !== document.documentElement.lang) query.delete('q');
    url.search = query.toString();
    link.href = url.href;
  }
  updateLanguageLink();
  link.addEventListener('click', updateLanguageLink);
  window.addEventListener('hashchange', updateLanguageLink);
});

// Native details remain functional when JavaScript is absent.
const menus = all('.nav-drop, .mobile-menu');
menus.forEach(menu => menu.addEventListener('toggle', () => {
  if (menu.open) menus.filter(other => other !== menu).forEach(other => { other.open = false; });
}));
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  menus.filter(menu => menu.open).forEach(menu => {
    if (menu.contains(document.activeElement)) menu.querySelector('summary').focus();
    menu.open = false;
  });
});
document.addEventListener('click', event => {
  menus.filter(menu => menu.open && !menu.contains(event.target)).forEach(menu => { menu.open = false; });
});

const normalise = text => text.toLocaleLowerCase(arabic ? 'ar' : french ? 'fr' : 'en').normalize('NFKD').replace(/[\u0300-\u036f\u0640\u064b-\u065f\u0670]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').trim();
all('.filter-scope').forEach(scope => {
  const input = scope.querySelector('[data-filter-search]');
  const category = scope.querySelector('[data-filter-category]');
  const items = all('.filter-item', scope).map(element => ({ element, text: normalise(element.textContent+' '+(element.dataset.terms || '')) }));
  const params = new URLSearchParams(location.search);
  input.value = params.get('q') || '';
  if ([...category.options].some(option => option.value === params.get('category'))) category.value = params.get('category');
  function update() {
    const words = normalise(input.value).split(/\s+/).filter(Boolean);
    let count = 0;
    items.forEach(({ element, text }) => {
      const match = (category.value === 'all' || element.dataset.category === category.value) && words.every(word => text.includes(word));
      element.hidden = !match;
      if (match) count++;
    });
    scope.querySelector('[data-filter-count]').textContent = arabic ? `عدد النتائج: ${count}` : `${count} ${french ? (count === 1 ? 'résultat' : 'résultats') : (count === 1 ? 'result' : 'results')}`;
    scope.querySelector('[data-empty]').hidden = count > 0;
    const url = new URL(location.href);
    input.value.trim() ? url.searchParams.set('q', input.value.trim()) : url.searchParams.delete('q');
    category.value !== 'all' ? url.searchParams.set('category', category.value) : url.searchParams.delete('category');
    history.replaceState(null, '', url);
  }
  input.addEventListener('input', update);
  category.addEventListener('change', update);
  update();
});

all('[data-copy]').forEach(button => button.addEventListener('click', async () => {
  const target = document.getElementById(button.dataset.copy);
  const status = button.closest('.citation').querySelector('.copy-status');
  try {
    await navigator.clipboard.writeText(target.textContent);
    status.textContent = arabic ? 'تم نسخ الاستشهاد.' : french ? 'Citation copiée.' : 'Citation copied.';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(target);
    const selection = getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    status.textContent = arabic ? 'تم تحديد الاستشهاد. استخدم أمر النسخ في المتصفح.' : french ? 'La citation est sélectionnée. Utilisez la commande Copier de votre navigateur.' : 'The citation is selected. Use your browser’s Copy command.';
  }
}));

// Existing links into the old single-page site keep a meaningful destination.
if (location.pathname === '/' || location.pathname === '/index.html') {
  const oldAnchors = { concept: '/concept/', technologies: '/technologies/', standards: '/standards/', 'use-cases': '/applications/', timeline: '/timeline/', people: '/people-organizations/', glossary: '/glossary/', bibliography: '/bibliography/', faq: '/faq/', newsletter: '/contact/' };
  const destination = oldAnchors[location.hash.slice(1)];
  if (destination) location.replace(destination);
}

// The lightweight projection is loaded only when its panel reaches the viewport.
all('.constellation').forEach(panel => {
  let loaded = false;
  async function enhance() {
    if (loaded) return;
    loaded = true;
    try {
      const { mountConstellation } = await import('./constellation.js');
      await mountConstellation(panel);
    } catch {
      panel.querySelector('.atlas-note').textContent = arabic ? 'عرض ثابت للمنظومة. تظل جميع روابط الموضوعات متاحة.' : french ? 'Vue statique de l’écosystème. Tous les liens vers les sujets restent disponibles.' : 'Static ecosystem view. Every topic link remains available.';
    }
  }
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { observer.disconnect(); enhance(); }
    }, { rootMargin: '80px' });
    observer.observe(panel);
  } else enhance();
});
