// The Account page of someone who is logged in.
{
const $ = id => document.getElementById(id);
const say = (place, text) => { place.textContent = text; };
const OFFLINE = 'No answer from the server. Check your internet and try again.';
let shown = null;

const service = async (path, method = 'GET', body) => {
  const answer = await fetch(Account.SERVICE + path, {method, body, headers: {Authorization: 'Bearer ' + Account.now.token}});
  if (answer.status === 401) Account.forget();
  if (!answer.ok) throw new Error(answer.status);
  return answer.json();
};

let picture = null;
const drawFace = () => {
  $('face').replaceChildren(Account.face(picture, Account.now.nickname));
  $('noPicture').hidden = !picture;
};

async function person() {
  const {now} = Account;
  $('account').hidden = !!now;
  $('settings').hidden = !now;
  if (!now) { shown = null; return; }
  $('gone').hidden = true;
  $('nickname').value = $('password').username.value = now.nickname;
  if (shown === now.token) return drawFace();
  // Someone else may have been logged in here before.
  shown = now.token;
  picture = null;
  document.querySelectorAll('#settings .wrong').forEach(p => say(p, ''));
  drawFace();
  try {
    picture = (await service('/me')).picture;
    if (shown === now.token) drawFace();
  } catch {
    if (Account.now) say($('pictureSaid'), 'Your picture could not be loaded.');
  }
}

/** Runs work with the buttons off and shows what it returns. */
const run = async (box, place, work) => {
  const buttons = box.querySelectorAll('button, input[type=file]');
  buttons.forEach(b => { b.disabled = true; });
  say(place, 'One moment.');
  try {
    say(place, await work() ?? '');
  } catch {
    say(place, OFFLINE);
  }
  buttons.forEach(b => { b.disabled = false; });
};

/** The middle of the picture as a small square JPEG. Drawing it again also drops the place where it was taken. */
const shrink = async file => {
  const image = await createImageBitmap(file), side = Math.min(image.width, image.height), size = 256;
  const canvas = Object.assign(document.createElement('canvas'), {width: size, height: size}), pen = canvas.getContext('2d');
  pen.fillStyle = '#1b1b1f';
  pen.fillRect(0, 0, size, size);
  pen.imageSmoothingQuality = 'high';
  pen.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, size, size);
  return new Promise(done => canvas.toBlob(done, 'image/jpeg', .85));
};
$('file').onchange = () => {
  const [file] = $('file').files;
  $('file').value = '';
  if (file) run($('settings'), $('pictureSaid'), async () => {
    let small;
    try { small = await shrink(file); } catch { return 'This file isn’t a picture the browser can open.'; }
    picture = (await service('/me/picture', 'PUT', small)).picture;
    drawFace();
    return 'Your picture is saved.';
  });
};
$('noPicture').onclick = () => run($('settings'), $('pictureSaid'), async () => {
  picture = (await service('/me/picture', 'DELETE')).picture;
  drawFace();
  return 'Your picture is removed.';
});

$('rename').onsubmit = e => {
  e.preventDefault();
  const place = $('rename').querySelector('.wrong'), nickname = $('nickname').value.trim().toLowerCase();
  const problem = nickname === Account.now.nickname ? 'This already is your nickname.' : Account.nicknameProblem(nickname);
  if (problem) return say(place, problem);
  run($('settings'), place, async () => {
    const wrong = await Account.rename(nickname);
    if (wrong) return wrong;
    try { await service('/me', 'PUT'); } catch { return 'Your nickname is changed. Older vouches may still show the old one.'; }
    return `You are ${nickname} now. Log in to the apps with this nickname.`;
  });
};

const fold = (button, form, open) => {
  form.hidden = !open;
  button.setAttribute('aria-expanded', open);
  form.reset();
  form.querySelectorAll('.wrong').forEach(p => say(p, ''));
  if (open) form.old.focus();
};
for (const [button, form] of [[$('openPassword'), $('password')], [$('openRemove'), $('remove')]]) {
  button.onclick = () => { fold(button, form, form.hidden); if (Account.now) $('password').username.value = Account.now.nickname; };
  form.querySelector('[data-close]').onclick = () => { fold(button, form, false); button.focus(); };
}
$('password').onsubmit = e => {
  e.preventDefault();
  const form = $('password'), place = $('passwordSaid'), old = form.old.value, fresh = form.fresh.value;
  const problem = Account.passwordProblem(fresh);
  if (problem) return say(place, problem);
  run($('settings'), place, async () => {
    const wrong = await Account.changePassword(old, fresh);
    if (wrong) return wrong;
    fold($('openPassword'), form, false);
    return 'Your password is changed.';
  });
};
$('remove').onsubmit = e => {
  e.preventDefault();
  const form = $('remove');
  run($('settings'), form.querySelector('.wrong'), async () => {
    const wrong = await Account.remove(form.old.value);
    if (wrong) return wrong;
    fold($('openRemove'), form, false);
    $('gone').hidden = false;
  });
};
$('logOut').onclick = () => {
  fold($('openPassword'), $('password'), false);
  fold($('openRemove'), $('remove'), false);
  Account.logOut();
};

Account.show($('account'));
Account.watch(person);
person();
}
