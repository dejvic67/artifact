// The Artifact account: the same nickname and password as in the apps. Kept by Keygen.
// The password goes only to Keygen; the browser keeps a token until you log out.
const Account = (() => {
  const API = 'https://api.keygen.sh/v1/accounts/44ac0de7-42af-4b14-9ce9-8bb62f657517/';
  const TYPE = 'application/vnd.api+json', KEY = 'artifact-account', DAY = 864e5;
  const NICKNAME = /^(?=.{3,20}$)[a-z0-9]+([._-][a-z0-9]+)*$/;
  const SERVICE = 'https://artifact-vouches.artifact-apps.workers.dev';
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

  const send = async (path, authorization, body, method = 'POST') => {
    const answer = await fetch(API + path, {
      method,
      headers: {Accept: TYPE, 'Content-Type': TYPE, ...(authorization && {Authorization: authorization})},
      body: body && JSON.stringify(body),
    });
    return [answer.status, await answer.json().catch(() => ({}))];
  };
  const basic = (nickname, password) =>
    'Basic ' + btoa(String.fromCharCode(...new TextEncoder().encode(`${nickname}@artifact.invalid:${password}`)));
  const token = expiry => ({data: {type: 'tokens', attributes: {expiry: new Date(expiry).toISOString()}}});
  const BUSY = 'Too many tries. Wait a minute and try again.', ENDED = 'Your login has ended. Log in again.';

  const nicknameProblem = nickname => NICKNAME.test(nickname) ? '' : 'A nickname has 3 to 20 letters or numbers, with . _ or - only between them.';
  const passwordProblem = password => password.length < 8 ? 'The password needs at least 8 characters.'
    : new TextEncoder().encode(password).length > 72 ? 'This password is too long.' : '';

  /** Returns what went wrong, or nothing. */
  const logIn = async (nickname, password, keep) => {
    const expiry = Date.now() + (keep ? 30 : 1) * DAY;
    const [status, answer] = await send('tokens', basic(nickname, password), token(expiry));
    if (status === 401) return 'Wrong nickname or password.';
    if (status === 429) return BUSY;
    if (status !== 201) return 'The login didn’t work. Try again later.';
    now = {nickname, token: answer.data.attributes.token, id: answer.data.id, user: answer.data.relationships.bearer.data.id, expiry};
    (keep ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(now));
    watchers.forEach(f => f());
  };

  // Slurs are listed only in the service. When it doesn't answer, it still refuses vouches under such a name.
  const refused = async nickname => {
    try {
      const answer = await fetch(`${SERVICE}/nickname?name=${encodeURIComponent(nickname)}`);
      return answer.ok && !(await answer.json()).allowed;
    } catch {
      return false;
    }
  };

  const setName = nickname => {
    now = {...now, nickname};
    (localStorage.getItem(KEY) ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(now));
    watchers.forEach(f => f());
  };

  const register = async (nickname, password, keep) => {
    if (await refused(nickname)) return 'This nickname isn’t allowed. Pick another one.';
    const [status, answer] = await send('users', null, {data: {type: 'users', attributes: {email: nickname + '@artifact.invalid', password}}});
    if (status === 201) return logIn(nickname, password, keep);
    if (status === 429) return BUSY;
    if (answer.errors?.some(e => e.code === 'EMAIL_TAKEN')) return 'This nickname is taken. Pick another one.';
    return 'The account wasn’t created. Try again later.';
  };

  const logOut = () => {
    const {id, token} = now;
    forget();
    fetch(API + 'tokens/' + id, {method: 'DELETE', headers: {Accept: TYPE, Authorization: 'Bearer ' + token}}).catch(() => {});
  };

  const own = () => 'users/' + (now.user ?? now.nickname + '@artifact.invalid');

  // The next three return what went wrong, or nothing. The same account opens the apps.
  const rename = async nickname => {
    if (await refused(nickname)) return 'This nickname isn’t allowed. Pick another one.';
    const [status, answer] = await send(own(), 'Bearer ' + now.token,
      {data: {type: 'users', attributes: {email: nickname + '@artifact.invalid'}}}, 'PATCH');
    if (status === 401) return forget(), ENDED;
    if (status === 429) return BUSY;
    if (answer.errors?.some(e => e.code === 'EMAIL_TAKEN')) return 'This nickname is taken. Pick another one.';
    if (status !== 200) return 'The nickname wasn’t changed. Try again later.';
    setName(nickname);
  };

  /** Keeps this login; Keygen ends all others. */
  const changePassword = async (old, password) => {
    const [status, answer] = await send(own() + '/actions/update-password', 'Bearer ' + now.token,
      {meta: {oldPassword: old, newPassword: password}});
    if (status === 401 && answer.errors?.[0]?.source?.pointer === '/meta/oldPassword') return 'The current password is wrong.';
    if (status === 401) return forget(), ENDED;
    if (status === 429) return BUSY;
    if (status !== 200) return 'The password wasn’t changed. Try again later.';
  };

  /**
   * People can't delete themselves at Keygen, only we can. So this deletes the vouches and the picture and
   * leaves an account with a random nickname and a random password, which nobody can open.
   */
  const remove = async password => {
    const [status, answer] = await send('tokens', basic(now.nickname, password), token(Date.now() + 6e5));
    if (status === 401) return 'The password is wrong.';
    if (status === 429) return BUSY;
    const FAILED = 'The account wasn’t deleted. Try again later.';
    if (status !== 201) return FAILED;
    const fresh = 'Bearer ' + answer.data.attributes.token, person = 'users/' + answer.data.relationships.bearer.data.id;
    if (!(await fetch(SERVICE + '/me', {method: 'DELETE', headers: {Authorization: fresh}})).ok) return FAILED;
    const random = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join('');
    const nickname = 'deleted-' + random(6);
    const [renamed] = await send(person, fresh, {data: {type: 'users', attributes: {email: nickname + '@artifact.invalid'}}}, 'PATCH');
    if (renamed !== 200) return 'Your vouches and picture are deleted, but the account isn’t yet. Try again later.';
    setName(nickname);
    const [locked] = await send(person + '/actions/update-password', fresh, {meta: {oldPassword: password, newPassword: random(32)}});
    if (locked !== 200) return 'Your data is deleted, but the account can still be opened. Try again in a minute.';
    await send('tokens/' + answer.data.id, fresh, null, 'DELETE').catch(() => {});
    forget();
  };

  /** A round picture, or the first letter while there is none. */
  const face = (picture, nickname) => {
    const round = Object.assign(document.createElement('span'), {className: 'face', textContent: picture ? '' : nickname[0].toUpperCase()});
    if (picture) round.append(Object.assign(document.createElement('img'), {src: `${SERVICE}/pictures/${picture}`, alt: ''}));
    else round.setAttribute('aria-hidden', 'true');
    return round;
  };

  /** Fills an element with the login form, or with who is logged in. */
  const show = place => {
    let creating = false;
    const draw = () => {
      if (now) {
        place.innerHTML = '<div class="who"><p>Logged in as <a href="account.html"></a></p><button type="button" class="btn ghost">Log out</button></div>';
        place.querySelector('a').textContent = now.nickname;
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
        wrong.textContent = nicknameProblem(nickname) || (creating ? passwordProblem(password) : '');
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

  return {SERVICE, face, show, forget, logOut, rename, changePassword, remove, nicknameProblem, passwordProblem, get now() { return now; }, watch: f => watchers.push(f)};
})();
