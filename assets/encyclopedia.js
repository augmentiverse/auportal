const input = document.querySelector('#lookup');
const cards = [...document.querySelectorAll('.av-index a')];
const clean = text => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');
function filter() {
  const query = clean(input.value.trim());
  for (const card of cards) card.hidden = !clean(card.dataset.key+' '+card.textContent).includes(query);
  document.querySelector('output').value = cards.filter(c=>!c.hidden).length+' / '+cards.length;
}
input.closest('.av-lab').hidden=false;
input.addEventListener('input',filter);
filter();
