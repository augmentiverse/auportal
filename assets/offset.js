const lab = document.querySelector('.av-lab');
const [distance, angle] = lab.querySelectorAll('input');
const lang = document.documentElement.lang;
const format = new Intl.NumberFormat(lang, { maximumFractionDigits: 2 });
const label = {en:'Lateral offset',fr:'Décalage latéral',ar:'الإزاحة الجانبية'}[lang];
// Top view, with equal scales for both axes. The target moves with d.
lab.insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 480 112" aria-hidden="true">
  <path d="M20 56H460" fill="none" stroke="currentColor" stroke-dasharray="5 5"/>
  <path id="plane" stroke="currentColor" stroke-width="2"/>
  <path id="ray" stroke="var(--accent)" stroke-width="2" fill="none"/>
  <circle cx="20" cy="56" r="5" fill="currentColor"/>
  <circle id="impact" r="4" fill="var(--accent)"/>
</svg>`);
function updateOffset() {
  const d = distance.valueAsNumber;
  const a = angle.valueAsNumber;
  lab.querySelector('#distance').textContent = format.format(d);
  lab.querySelector('#angle').textContent = format.format(a);
  const cm = 100 * d * Math.tan(a * Math.PI / 180);
  const x = 20 + 44 * d;
  const y = 56 - 0.44 * cm;
  lab.querySelector('#plane').setAttribute('d', 'M'+x+' 6V106');
  lab.querySelector('#ray').setAttribute('d', 'M20 56L'+x+' '+y);
  lab.querySelector('#impact').setAttribute('cx', x);
  lab.querySelector('#impact').setAttribute('cy', y);
  lab.querySelector('output').value = label + ' · ' + format.format(cm) + (lang === 'ar' ? ' سم' : ' cm');
}
lab.addEventListener('input', updateOffset);
updateOffset();
lab.hidden = false;
