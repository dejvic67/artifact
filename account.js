// The Artifact account: the same nickname and password as in the apps. Kept by Keygen.
// The password goes only to Keygen; the browser keeps a token until you log out.
const Account = (() => {
  const API = 'https://api.keygen.sh/v1/accounts/44ac0de7-42af-4b14-9ce9-8bb62f657517/';
  const TYPE = 'application/vnd.api+json', KEY = 'artifact-account', DAY = 864e5;
  const NICKNAME = /^(?=.{3,20}$)[a-z0-9]+([._-][a-z0-9]+)*$/;
  const watchers = [];

  const load = () => {
    for (const store of [sessionStorage, localStorage]) {
      try {
        const kept = JSON.parse(store.getItem(KEY));
        if (kept?.token && kept.expiry > Date.now()) return kept;
      } catch { /* not ours or damaged */ }
    }
    return null;
  };
  let now = load();

  const forget = () => {
    sessionStorage.removeItem(KEY);
    localStorage.removeItem(KEY);
    now = null;
    watchers.forEach(f => f());
  };

  const send = async (path, authorization, attributes) => {
    const answer = await fetch(API + path, {
      method: 'POST',
      headers: {Accept: TYPE, 'Content-Type': TYPE, ...(authorization && {Authorization: authorization})},
      body: JSON.stringify({data: {type: path, attributes}}),
    });
    return [answer.status, await answer.json().catch(() => ({}))];
  };

  /** Returns what went wrong, or nothing. */
  const logIn = async (nickname, password, keep) => {
    const bytes = new TextEncoder().encode(`${nickname}@artifact.invalid:${password}`);
    const expiry = Date.now() + (keep ? 30 : 1) * DAY;
    const [status, answer] = await send('tokens', 'Basic ' + btoa(String.fromCharCode(...bytes)), {expiry: new Date(expiry).toISOString()});
    if (status === 401) return 'Wrong nickname or password.';
    if (status === 429) return 'Too many tries. Wait a minute and try again.';
    if (status !== 201) return 'The login didn’t work. Try again later.';
    now = {nickname, token: answer.data.attributes.token, id: answer.data.id, expiry};
    (keep ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(now));
    watchers.forEach(f => f());
  };

  const register = async (nickname, password, keep) => {
    const [status, answer] = await send('users', null, {email: nickname + '@artifact.invalid', password});
    if (status === 201) return logIn(nickname, password, keep);
    if (status === 429) return 'Too many tries. Wait a minute and try again.';
    if (answer.errors?.some(e => e.code === 'EMAIL_TAKEN')) return 'This nickname is taken. Pick another one.';
    return 'The account wasn’t created. Try again later.';
  };

  const logOut = () => {
    const {id, token} = now;
    forget();
    fetch(API + 'tokens/' + id, {method: 'DELETE', headers: {Accept: TYPE, Authorization: 'Bearer ' + token}}).catch(() => {});
  };

  /** Fills an element with the login form, or with who is logged in. */
  const show = place => {
    let creating = false;
    const draw = () => {
      if (now) {
        place.innerHTML = '<div class="who"><p>Logged in as <b></b></p><button type="button" class="btn ghost">Log out</button></div>';
        place.querySelector('b').textContent = now.nickname;
        place.querySelector('button').onclick = logOut;
        return;
      }
      place.innerHTML = `<form class="form">
        <h2>${creating ? 'Create an account' : 'Log in'}</h2>
        <p>${creating ? 'It works on this website and in all Artifact apps.' : 'Use the same nickname and password as in the apps.'}</p>
        <label>Nickname<input name="nickname" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="20" required></label>
        <label>Password<input name="password" type="password" autocomplete="${creating ? 'new' : 'current'}-password" required></label>
        <label class="keep-in"><input name="keep" type="checkbox">Keep me logged in for 30 days</label>
        <p class="wrong" role="alert"></p>
        <div class="go"><button class="btn">${creating ? 'Create account' : 'Log in'}</button>
        <button type="button" class="btn ghost" data-other>${creating ? 'I have an account' : 'Create an account'}</button></div>
      </form>`;
      const form = place.querySelector('form'), wrong = place.querySelector('.wrong');
      place.querySelector('[data-other]').onclick = () => { creating = !creating; draw(); place.querySelector('input').focus(); };
      form.onsubmit = async e => {
        e.preventDefault();
        const nickname = form.nickname.value.trim().toLowerCase(), password = form.password.value;
        wrong.textContent = !NICKNAME.test(nickname) ? 'A nickname has 3 to 20 letters or numbers, with . _ or - only between them.'
          : creating && password.length < 8 ? 'The password needs at least 8 characters.' : '';
        if (wrong.textContent) return;
        const button = form.querySelector('.btn');
        button.disabled = true;
        try {
          wrong.textContent = await (creating ? register : logIn)(nickname, password, form.keep.checked) ?? '';
        } catch {
          wrong.textContent = 'No answer from the server. Check your internet and try again.';
        }
        button.disabled = false;
      };
    };
    watchers.push(draw);
    draw();
  };

  const link = document.querySelector('nav [href="account.html"]');
  const name = () => { if (link) link.textContent = now ? now.nickname : 'Log in'; };
  watchers.push(name);
  name();

  return {show, forget, get now() { return now; }, watch: f => watchers.push(f)};
})();
