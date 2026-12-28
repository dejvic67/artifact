{
// The button's data-versions file lists every version, newest first. "size" on the first
// one means that data-file is that build; without it the button stays hidden.
const $ = id => document.getElementById(id);
const make = (tag, text) => Object.assign(document.createElement(tag), {textContent:text});
const day = d => new Date(d + 'T12:00').toLocaleDateString('en-GB', {day:'numeric', month:'long', year:'numeric'});

fetch($('dl').dataset.versions, {cache:'no-cache'}).then(r => r.json()).then(list => {
  const top = list[0];
  if (top?.size) {
    $('state').textContent = `${top.name}, ${day(top.date)}, ${top.size}`;
    $('dl').href = $('dl').dataset.file + '?v=' + encodeURIComponent(top.name);
    $('dl').hidden = false;
  }
  $('log').replaceChildren(...list.map(v => {
    const item = document.createElement('article'), notes = document.createElement('ul');
    notes.append(...v.notes.map(n => make('li', n)));
    item.append(make('h3', v.name), make('time', day(v.date)), notes);
    return item;
  }));
}).catch(() => $('log').replaceChildren(make('p', 'The list of changes could not be loaded. Try reloading the page.')));
}
