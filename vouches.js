{
// Address of the service in service/vouches.js. While it is empty, the page only says that writing opens soon.
const SERVICE = document.getElementById('list').dataset.service;
const $ = id => document.getElementById(id);
const apps = {'control-panel': 'Artifact Control Panel', tweaks: 'Artifact Tweaks'};
const make = (tag, text = '', name = '') => Object.assign(document.createElement(tag), {textContent: text, className: name});
const starsOf = n => {
  const stars = make('span', '★'.repeat(n), 'stars');
  stars.append(make('span', '★'.repeat(5 - n)));
  stars.setAttribute('role', 'img');
  stars.setAttribute('aria-label', `${n} of 5 stars`);
  return stars;
};
const problems = {
  LENGTH: 'Write 10 to 500 characters.',
  LINK: 'Links aren’t allowed in a vouch.',
  LOGIN: 'Your login has ended. Log in again.',
};
let page = 0, mine = [];

const ask = async (path, method = 'GET', body) => {
  const answer = await fetch(SERVICE + path, {method, headers: {
    ...(path.startsWith('/mine') && {Authorization: 'Bearer ' + Account.now.token}),
    ...(body && {'Content-Type': 'application/json'}),
  }, body: body && JSON.stringify(body)});
  const data = await answer.json();
  if (answer.ok) return data;
  if (answer.status === 401) Account.forget();
  throw new Error(problems[data.error] ?? 'It didn’t work. Try again later.');
};
const wordsOf = e => e instanceof TypeError || e instanceof SyntaxError ? 'No answer from the server. Try again later.' : e.message;

async function load(next = 0) {
  try {
    const {vouches, more, total, average} = await ask('/vouches?page=' + next);
    page = next;
    if (!next) $('list').replaceChildren();
    $('sum').textContent = total ? `${average.toFixed(1)} of 5 stars from ${total} ${total === 1 ? 'vouch' : 'vouches'}` : 'No vouches yet. Write the first one.';
    $('list').append(...vouches.map(v => {
      const item = make('article'), head = make('header');
      head.append(make('b', v.nickname), starsOf(v.stars));
      const day = new Date(v.created).toLocaleDateString('en-GB', {day: 'numeric', month: 'long', year: 'numeric'});
      item.append(head, make('p', v.text), make('small', `${apps[v.app] ?? v.app}, ${day}`));
      return item;
    }));
    $('more').hidden = !more;
  } catch (e) {
    $('sum').textContent = 'The vouches could not be loaded. ' + wordsOf(e);
  }
}

const form = $('write');
const fill = () => {
  const old = mine.find(v => v.app === form.app.value);
  form.text.value = old?.text ?? '';
  form.stars.value = old?.stars ?? '';
  $('send').textContent = old ? 'Save changes' : 'Send vouch';
  $('remove').hidden = !old;
  count();
};
const count = () => { $('count').textContent = `${form.text.value.length} of 500 characters`; };
const say = text => { $('said').textContent = text; };

async function person() {
  form.hidden = !SERVICE || !Account.now;
  $('soon').hidden = !!SERVICE;
  say('');
  mine = [];
  if (form.hidden) return;
  try {
    mine = (await ask('/mine')).vouches;
  } catch (e) {
    say(wordsOf(e));
  }
  fill();
}
const act = async (work, done) => {
  $('send').disabled = $('remove').disabled = true;
  try {
    await work();
    mine = (await ask('/mine')).vouches;
    fill();
    say(done);
    await load();
  } catch (e) {
    say(wordsOf(e));
  }
  $('send').disabled = $('remove').disabled = false;
};

form.onsubmit = e => {
  e.preventDefault();
  const text = form.text.value.trim();
  if (!form.stars.value) return say('Pick how many stars.');
  if (text.length < 10) return say(problems.LENGTH);
  act(() => ask('/mine', 'PUT', {app: form.app.value, stars: +form.stars.value, text}), 'Your vouch is on the page.');
};
$('remove').onclick = () => act(() => ask('/mine?app=' + form.app.value, 'DELETE'), 'Your vouch is deleted.');
$('more').onclick = () => load(page + 1);
form.app.onchange = () => { say(''); fill(); };
form.text.oninput = count;

Account.show($('account'));
Account.watch(person);
person();
if (SERVICE) load();
else $('sum').textContent = 'No vouches yet.';
}
