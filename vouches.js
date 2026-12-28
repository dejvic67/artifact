{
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
  HATE: 'Slurs and hate aren’t allowed here.',
  NICKNAME: 'Your nickname isn’t allowed here. Change it on the Account page first.',
  ADMIN: 'This link was already used, or your account can’t do this.',
  LOGIN: 'Your login has ended. Log in again.',
};
let page = 0, mine = [], admin = false;

const ask = async (path, method = 'GET', body) => {
  if (method !== 'GET' && !Account.now) throw new Error(problems.LOGIN);
  const answer = await fetch(Account.SERVICE + path, {method, headers: {
    ...((method !== 'GET' || path[1] === 'm') && {Authorization: 'Bearer ' + Account.now.token}),
    ...(typeof body === 'object' && {'Content-Type': 'application/json'}),
  }, body: typeof body === 'string' ? body : body && JSON.stringify(body)});
  const data = await answer.json();
  if (answer.ok) return data;
  if (answer.status === 401) Account.forget();
  throw new Error(problems[data.error] ?? 'It didn’t work. Try again later.');
};
const wordsOf = e => e instanceof TypeError || e instanceof SyntaxError ? 'No answer from the server. Try again later.' : e.message;

/** Deletes someone's vouch on the second click. Only for us; the service checks it. */
const eraser = ({app, nickname, created}, item) => {
  const button = Object.assign(make('button', 'Delete', 'btn danger small-btn'), {type: 'button'});
  let sure = false;
  button.onblur = () => { sure = false; button.textContent = 'Delete'; };
  button.onclick = async () => {
    if (!sure) { sure = true; button.textContent = 'Really delete?'; return; }
    button.disabled = true;
    try {
      await ask('/vouches?' + new URLSearchParams({app, nickname, created}), 'DELETE');
      await load();
    } catch (e) {
      item.append(make('p', wordsOf(e), 'wrong'));
      button.disabled = false;
    }
  };
  return button;
};

async function load(next = 0) {
  try {
    const {vouches, more, total, average} = await ask('/vouches?page=' + next);
    page = next;
    if (!next) $('list').replaceChildren();
    $('sum').textContent = total ? `${average.toFixed(1)} of 5 stars from ${total} ${total === 1 ? 'vouch' : 'vouches'}` : 'No vouches yet. Write the first one.';
    $('list').append(...vouches.map(v => {
      const item = make('article'), head = make('header'), who = make('b', v.nickname);
      who.prepend(Account.face(v.picture, v.nickname));
      head.append(who, starsOf(v.stars));
      const day = new Date(v.created).toLocaleDateString('en-GB', {day: 'numeric', month: 'long', year: 'numeric'});
      if (admin) head.append(eraser(v, item));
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
  form.hidden = !Account.now;
  say('');
  mine = [];
  const was = admin;
  admin = false;
  if (form.hidden) return was && load();
  try {
    const code = /^#claim=([0-9a-f]{32,})$/.exec(location.hash)?.[1];
    if (code) {
      history.replaceState(null, '', location.pathname);
      await ask('/admin', 'PUT', code);
      $('admin').textContent = 'You can now delete any vouch with the button next to it.';
      $('admin').hidden = false;
    }
  } catch (e) {
    $('admin').textContent = wordsOf(e);
    $('admin').hidden = false;
  }
  try {
    admin = Account.now ? (await ask('/me')).admin : false;
    if (admin !== was) await load();
  } catch { /* only the buttons are missing */ }
  if (!Account.now) return;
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
addEventListener('hashchange', person);
person();
load();
}
