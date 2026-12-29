// Parts that the demos of both apps share: the Home page and the Account page.
const demo = (() => {
  const card = (art, title, text, button) => `<div class="card">${art}<h3>${title}</h3><p>${text}</p><div class="acts">${button}</div></div>`;
  const cover = (from, to, body) => `<svg class="cover" viewBox="0 0 300 112" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style="background:linear-gradient(100deg,${from},${to})">${body}</svg>`;
  // The three pictures under Updates; each app gives its own colors.
  const covers = ({version, notes, moon, far, near, review}) => ({
    version: cover(...version,'<path class="ring" d="M150,-10A62,62 0 1 1 90,36M90,36L84,10M90,36L114,26"/><path class="arrow" d="M150,22V76M126,54L150,78L174,54"/>'),
    notes: cover(...notes,`<circle cx="222" cy="20" r="20" fill="${moon}"/><path fill="${far}" d="M0,84L52,34L98,76L150,20L206,80L250,48L300,84V112H0Z"/><path fill="${near}" d="M0,108L64,68L120,107L184,64L240,102L300,75V112H0Z"/>`),
    review: cover(...review,'<text x="150" y="70" text-anchor="middle">★★★★★</text>'),
  });
  const discord = '<path class="solid" fill-rule="evenodd" d="M20.32 4.37C18.76 3.66 17.12 3.15 15.43 2.85 15.4 2.85 15.37 2.86 15.35 2.89 15.14 3.27 14.91 3.76 14.75 4.14 12.9 3.86 11.07 3.86 9.26 4.14 9.09 3.75 8.85 3.27 8.64 2.89 8.62 2.86 8.59 2.85 8.56 2.85 6.87 3.15 5.23 3.65 3.68 4.37 3.66 4.38 3.65 4.39 3.64 4.4 0.53 9.05-0.32 13.58 0.1 18.06 0.1 18.08 0.11 18.1 0.13 18.11 2.18 19.62 4.17 20.54 6.12 21.14 6.15 21.15 6.19 21.14 6.21 21.12 6.67 20.49 7.08 19.82 7.43 19.12 7.44 19.1 7.44 19.08 7.44 19.06 7.43 19.04 7.41 19.02 7.39 19.02 6.74 18.77 6.12 18.47 5.52 18.12 5.5 18.11 5.48 18.09 5.48 18.06 5.48 18.04 5.49 18.01 5.51 18 5.64 17.9 5.76 17.8 5.88 17.7 5.91 17.69 5.94 17.68 5.96 17.69 9.89 19.49 14.14 19.49 18.02 17.69 18.05 17.68 18.08 17.69 18.1 17.7 18.22 17.8 18.35 17.9 18.47 18 18.49 18.01 18.51 18.04 18.5 18.06 18.5 18.09 18.49 18.11 18.47 18.12 17.87 18.47 17.24 18.77 16.59 19.01 16.57 19.02 16.56 19.04 16.55 19.06 16.54 19.08 16.54 19.1 16.55 19.12 16.91 19.82 17.33 20.48 17.78 21.11 17.8 21.14 17.83 21.15 17.86 21.14 19.82 20.54 21.81 19.62 23.87 18.11 23.88 18.1 23.89 18.08 23.9 18.06 24.4 12.88 23.06 8.38 20.35 4.4 20.34 4.39 20.33 4.38 20.32 4.37ZM8.02 15.33C6.84 15.33 5.86 14.25 5.86 12.91 5.86 11.58 6.82 10.49 8.02 10.49 9.23 10.49 10.2 11.59 10.18 12.91 10.18 14.25 9.22 15.33 8.02 15.33ZM15.99 15.33C14.81 15.33 13.84 14.25 13.84 12.91 13.84 11.58 14.79 10.49 15.99 10.49 17.21 10.49 18.17 11.59 18.15 12.91 18.15 14.25 17.21 15.33 15.99 15.33Z"/>';
  const signs = {
    profile: '<path d="M6,3.5H18V20.5L12,16L6,20.5Z"/>',
    shield: '<path d="M12,2.5L20,5.5V11C20,16 16.5,19.8 12,21.5C7.5,19.8 4,16 4,11V5.5ZM12,8V15M9,12.3L12,15.3L15,12.3"/>',
    discord,
    book: '<path d="M12,6C9,4 6,4 2.5,4.5V18.5C6,18 9,18 12,20C15,18 18,18 21.5,18.5V4.5C18,4 15,4 12,6ZM12,6V20"/>',
    monitor: '<path d="M3,4H21V16H3ZM12,16V20M8,20H16"/>',
    ownSize: '<path d="M4,9V4H9M15,4H20V9M20,15V20H15M9,20H4V15M12,8.5V15.5M8.5,12H15.5"/>',
    scaling: '<path d="M14,4H20V10M20,4L13.5,10.5M10,20H4V14M4,20L10.5,13.5"/>',
    sliders: '<path d="M4,7H12M17,7H20M14.5,4.5A2.5,2.5 0 1 0 14.51,4.5M4,17H7M12,17H20M9.5,14.5A2.5,2.5 0 1 0 9.51,14.5"/>',
    balance: '<path d="M12,3A5,5 0 1 0 12.01,3M8,10A5,5 0 1 0 8.01,10M16,10A5,5 0 1 0 16.01,10"/>',
    picture: '<path d="M3,4H21V20H3ZM3,16.5L9,10.5L14,15.5L16.5,13L21,17.5M16,7A1.3,1.3 0 1 0 16.01,7"/>',
    keyboard: '<path d="M3,6H21V18H3ZM7,10H7.01M12,10H12.01M17,10H17.01M8,14.5H16"/>',
    power: '<path d="M12,3V11M7,5.8A8,8 0 1 0 17,5.8"/>',
    info: '<path d="M12,3.5A8.5,8.5 0 1 0 12.01,3.5M12,11V16.5M12,7.7V7.71"/>',
    person: '<path d="M12,3.5A4.2,4.2 0 1 0 12.01,3.5M4,20.5C4,16 7.5,14.2 12,14.2C16.5,14.2 20,16 20,20.5"/>',
    tiles: '<path d="M4,4H10V10H4ZM14,4H20V10H14ZM4,14H10V20H4ZM14,14H20V20H14Z"/>',
    shape: '<path d="M12,4.5A7.5,7.5 0 1 0 12.01,4.5M12,2V7M12,17V22M2,12H7M17,12H22"/>',
    drop: '<path d="M12,3C12,3 5.5,10 5.5,14.5A6.5,6.5 0 0 0 18.5,14.5C18.5,10 12,3 12,3Z"/>',
    outline: '<path d="M3,3H21V21H3ZM8.5,8.5H15.5V15.5H8.5Z"/>',
    move: '<path d="M12,3V21M3,12H21M9.5,5.5L12,3L14.5,5.5M9.5,18.5L12,21L14.5,18.5M5.5,9.5L3,12L5.5,14.5M18.5,9.5L21,12L18.5,14.5"/>',
    fast: '<path d="M13.5,2.5L5,13.5H11L10,21.5L19,10H12.8Z"/>',
    deep: '<path d="M12,3L13.8,8.2L19,10L13.8,11.8L12,17L10.2,11.8L5,10L10.2,8.2ZM18.5,15V20M16,17.5H21M5.5,16V19M4,17.5H7"/>',
    drive: '<path d="M5,4H19L21.5,13.5V19H2.5V13.5ZM2.5,13.5H21.5M17,16.3H18.5"/>',
    store: '<path d="M4,8H20L18.8,20H5.2ZM8.5,10.5V7A3.5,3.5 0 0 1 15.5,7V10.5"/>',
    note: '<path d="M9,18V5L19,3V16M6.5,15.5A2.5,2.5 0 1 0 6.51,15.5M16.5,13.5A2.5,2.5 0 1 0 16.51,13.5"/>',
    chat: '<path d="M4,4.5H20V16H11L6.5,20V16H4ZM8.5,10.3H8.51M12,10.3H12.01M15.5,10.3H15.51"/>',
    play: '<path d="M12,3.5A8.5,8.5 0 1 0 12.01,3.5M10,8.5L15.5,12L10,15.5Z"/>',
    gauge: '<path d="M4,17A9,9 0 1 1 20,17M12,14L16,8.5M11,14A1,1 0 1 0 13,14A1,1 0 1 0 11,14"/>',
    palette: '<path d="M12,3A9,9 0 1 0 12,21C14.5,21 13,18 14.5,16.5C16,15 21,17 21,12A9,9 0 0 0 12,3M8,9V9.1M12.5,7V7.1M7.5,13.5V13.6"/>',
    sun: '<path d="M12,8A4,4 0 1 0 12.01,8M12,2.5V4M12,20V21.5M2.5,12H4M20,12H21.5M5.3,5.3L6.3,6.3M17.7,17.7L18.7,18.7M18.7,5.3L17.7,6.3M6.3,17.7L5.3,18.7"/>',
    eye: '<path d="M2.5,12C6,5.5 18,5.5 21.5,12C18,18.5 6,18.5 2.5,12ZM12,9.3A2.7,2.7 0 1 0 12.01,9.3"/>',
    globe: '<path d="M12,3A9,9 0 1 0 12.01,3M3,12H21M12,3C7.5,7.5 7.5,16.5 12,21M12,3C16.5,7.5 16.5,16.5 12,21"/>',
    lock: '<path d="M6,10.5H18V20H6ZM8.5,10.5V7.5A3.5,3.5 0 0 1 15.5,7.5V10.5M12,14V16.5"/>',
    code: '<path d="M8,7L3,12L8,17M16,7L21,12L16,17M13.5,5L10.5,19"/>',
    star: '<path class="solid" d="M12,3L14.7,9L21,9.6L16.2,13.9L17.6,20.3L12,17L6.4,20.3L7.8,13.9L3,9.6L9.3,9Z"/>',
  };
  const sign = (name, type) => `<svg class="${type}" viewBox="0 0 24 24" aria-hidden="true">${signs[name]}</svg>`;
  const tinted = (color, icon, title, text, links) => `<div class="card tint" style="--t:${color}">${sign(icon,'back')}<div class="top">${sign(icon,'sign')}<div><h3>${title}</h3><p>${text}</p></div></div><div class="foot">${links}</div></div>`;
  const go = '<svg class="go-on" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5,7L14.5,12L9.5,17"/></svg>';
  const link = (href, name) => `<a href="${href}">${name}</a>`;
  // Made-up numbers for the chart: name, text and one value in % for every two seconds.
  const wave = (base, swing) => Array.from({length:31}, (_,i) => Math.round(base + swing * (Math.sin(i*.9) + Math.sin(i*.37+1) + Math.sin(i*2.1)*.5) / 2.5));
  const usage = {
    CPU:['Processor', wave(24,16), v => `${v} % busy`],
    GPU:['Graphics card', wave(46,26), v => `${v} % busy`],
    RAM:['Memory', wave(52,3), v => `${(v*.16).toFixed(1)} of 16.0 GB in use`],
  };
  const chart = current => {
    const [name, values, text] = usage[current], at = (v,i) => `${40 + i*12},${170 - v*1.6}`;
    return `<div class="card"><div class="use"><div><h3>${name}</h3><p>${text(values[30])}</p></div><div class="cats">${Object.keys(usage).map(u => `<button data-usage="${u}" id="u-${u}" aria-pressed="${u === current}">${u}</button>`).join('')}</div></div>
      <svg class="chart" viewBox="0 0 410 192" role="img" aria-label="${name}, the last 60 seconds">${[0,25,50,75,100].map(v => `<path class="grid" d="M40,${170-v*1.6}H400"/><text x="34" y="${174-v*1.6}" text-anchor="end">${v}%</text>`).join('')}${['60 s','45 s','30 s','15 s','now'].map((x,i) => `<text x="${40+i*90}" y="188" text-anchor="${i === 4 ? 'end' : 'middle'}">${x}</text>`).join('')}<polyline points="${values.map(at).join(' ')}"/><circle cx="400" cy="${170 - values[30]*1.6}" r="4"/></svg></div>`;
  };
  const firstSteps = steps => `<div class="card"><h3>First steps: ${steps.filter(x => x[3]).length} of 5</h3>${steps.map(([to,title,hint,done]) => `<button class="step" data-to="${to}"><i${done ? ' class="on"' : ''}>${done ? '<span class="sr">Done: </span>' : ''}</i><span>${title}<small>${hint}</small></span></button>`).join('')}</div>`;
  // A card with a round icon, a title, an optional line right under it and a faint big icon in the corner.
  const dress = (box, icon, color) => {
    const title = box.querySelector('h3'), text = title.nextElementSibling, head = document.createElement('div');
    head.className = 'head';
    head.innerHTML = sign(icon, 'sign') + '<div></div>';
    title.before(head);
    head.lastChild.append(title, ...(text?.tagName === 'P' ? [text] : []));
    box.classList.add('section');
    box.style.setProperty('--t', color);
    box.insertAdjacentHTML('afterbegin', sign(icon, 'back'));
  };

  return {sign, dress, card, covers, tinted, go, link, chart, firstSteps};
})();

// The Account page in the demos of both apps. Nothing here touches a real account.
const accountDemo = (() => {
  let nick = 'player';
  return box => {
    box.innerHTML = `<div class="hero-card">
      <svg viewBox="0 0 860 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><circle cx="634" cy="74" r="56" fill="#ffffff2b"/><circle cx="634" cy="74" r="34" fill="var(--moon)"/><path fill="var(--far)" d="M0,146L90,92L170,140L302,61L430,138L540,84L650,146L752,75L860,124V200H0Z"/><path fill="var(--mid)" d="M0,168L130,120L250,162L378,110L500,162L634,119L742,158L860,115V200H0Z"/><path fill="var(--near)" d="M0,182L160,152L345,184L518,147L690,182L860,150V200H0Z"/></svg>
      <span class="initial" aria-hidden="true"></span><div><strong></strong><small role="status">Artifact account</small></div><button type="button">Sign out</button></div>
      <div class="acct"><form><h3>Nickname</h3><p>You log in with it here, in our other app and on the website.</p>
        <input maxlength="20" aria-label="Nickname" autocomplete="off" autocapitalize="none" spellcheck="false"><button class="main" disabled>Save</button></form>
      <div><h3>Leave a vouch</h3><p>Do you like the app? Tell others on our website. Log in there with the same account.</p>
        <span class="gold" role="img" aria-label="5 stars">★★★★★</span><a href="vouches.html">Leave a vouch</a></div></div>`;
    const form = box.querySelector('form'), [input] = form, save = form.querySelector('button'), line = box.querySelector('small');
    const show = () => {
      box.querySelector('strong').textContent = nick;
      box.querySelector('.initial').textContent = nick[0].toUpperCase();
      input.value = nick;
      save.disabled = true;
    };
    const typed = () => input.value.trim().toLowerCase();
    input.oninput = () => { save.disabled = typed() === nick; };
    form.onsubmit = e => {
      e.preventDefault();
      if (!/^(?=.{3,20}$)[a-z0-9]+([._-][a-z0-9]+)*$/.test(typed())) {
        line.textContent = 'A nickname has 3 to 20 letters or numbers.';
        return;
      }
      nick = typed();
      show();
      line.textContent = 'Changed in this preview only';
      input.focus({preventScroll: true});
    };
    box.querySelector('.hero-card button').onclick = () => { line.textContent = 'In the app this opens the login'; };
    show();
  };
})();
