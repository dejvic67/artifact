{
// Each versions file lists every version, newest first. "size" on the first one of the loader
// means that data-file is that build; without it the button stays hidden.
const $ = id => document.getElementById(id);
const make = (tag, text) => Object.assign(document.createElement(tag), {textContent:text});
const day = d => new Date(d + 'T12:00').toLocaleDateString('en-GB', {day:'numeric', month:'long', year:'numeric'});
const load = file => fetch(file, {cache:'no-cache'}).then(r => r.json());

load($('dl').dataset.versions).then(([top]) => {
  if (!top?.size) return;
  $('state').textContent = `${top.name}, ${day(top.date)}, ${top.size}`;
  $('dl').href = $('dl').dataset.file + '?v=' + encodeURIComponent(top.name);
  $('dl').hidden = false;
}).catch(() => { $('state').textContent = 'The newest version could not be loaded. Try reloading the page.'; });

const picks = [...document.querySelectorAll('[data-list]')];
const show = async pick => {
  for (const p of picks) p.setAttribute('aria-pressed', p === pick);
  let items;
  try {
    items = (await load(pick.dataset.list)).map(v => {
      const item = document.createElement('article'), notes = document.createElement('ul');
      notes.append(...v.notes.map(n => make('li', n)));
      item.append(make('h3', v.name), make('time', day(v.date)), notes);
      return item;
    });
  } catch {
    items = [make('p', 'The list of changes could not be loaded. Try reloading the page.')];
  }
  // Another one may have been picked meanwhile.
  if (pick.getAttribute('aria-pressed') === 'true') $('log').replaceChildren(...items);
};
for (const p of picks) p.addEventListener('click', () => show(p));
show(picks.find(p => '#' + p.dataset.name === location.hash) ?? picks[0]);
}
