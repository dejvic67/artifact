// Parts that the demos of both apps share: the Home page and the Account page.
const demo = (() => {
  const discord = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M20.32 4.37C18.76 3.66 17.12 3.15 15.43 2.85 15.4 2.85 15.37 2.86 15.35 2.89 15.14 3.27 14.91 3.76 14.75 4.14 12.9 3.86 11.07 3.86 9.26 4.14 9.09 3.75 8.85 3.27 8.64 2.89 8.62 2.86 8.59 2.85 8.56 2.85 6.87 3.15 5.23 3.65 3.68 4.37 3.66 4.38 3.65 4.39 3.64 4.4 0.53 9.05-0.32 13.58 0.1 18.06 0.1 18.08 0.11 18.1 0.13 18.11 2.18 19.62 4.17 20.54 6.12 21.14 6.15 21.15 6.19 21.14 6.21 21.12 6.67 20.49 7.08 19.82 7.43 19.12 7.44 19.1 7.44 19.08 7.44 19.06 7.43 19.04 7.41 19.02 7.39 19.02 6.74 18.77 6.12 18.47 5.52 18.12 5.5 18.11 5.48 18.09 5.48 18.06 5.48 18.04 5.49 18.01 5.51 18 5.64 17.9 5.76 17.8 5.88 17.7 5.91 17.69 5.94 17.68 5.96 17.69 9.89 19.49 14.14 19.49 18.02 17.69 18.05 17.68 18.08 17.69 18.1 17.7 18.22 17.8 18.35 17.9 18.47 18 18.49 18.01 18.51 18.04 18.5 18.06 18.5 18.09 18.49 18.11 18.47 18.12 17.87 18.47 17.24 18.77 16.59 19.01 16.57 19.02 16.56 19.04 16.55 19.06 16.54 19.08 16.54 19.1 16.55 19.12 16.91 19.82 17.33 20.48 17.78 21.11 17.8 21.14 17.83 21.15 17.86 21.14 19.82 20.54 21.81 19.62 23.87 18.11 23.88 18.1 23.89 18.08 23.9 18.06 24.4 12.88 23.06 8.38 20.35 4.4 20.34 4.39 20.33 4.38 20.32 4.37ZM8.02 15.33C6.84 15.33 5.86 14.25 5.86 12.91 5.86 11.58 6.82 10.49 8.02 10.49 9.23 10.49 10.2 11.59 10.18 12.91 10.18 14.25 9.22 15.33 8.02 15.33ZM15.99 15.33C14.81 15.33 13.84 14.25 13.84 12.91 13.84 11.58 14.79 10.49 15.99 10.49 17.21 10.49 18.17 11.59 18.15 12.91 18.15 14.25 17.21 15.33 15.99 15.33Z"/></svg>';
  const more = '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M3,1L7,5L3,9"/></svg>';
  const link = (href, name) => `<a class="go-on" href="${href}">${name}${more}</a>`;
  const go = (attributes, name) => `<button type="button" class="go-on" ${attributes}>${name}${more}</button>`;
  const part = (title, text, links) => `<div class="box"><h3>${title}</h3><p>${text}</p><div class="links">${links}</div></div>`;
  // Made-up numbers for the chart: name, text and one value in % for every two seconds.
  const wave = (base, swing) => Array.from({length:31}, (_,i) => Math.round(base + swing * (Math.sin(i*.9) + Math.sin(i*.37+1) + Math.sin(i*2.1)*.5) / 2.5));
  const usage = {
    CPU:['Processor', wave(24,16), v => `${v} % busy`],
    GPU:['Graphics card', wave(46,26), v => `${v} % busy`],
    RAM:['Memory', wave(52,3), v => `${(v*.16).toFixed(1)} of 16.0 GB in use`],
  };
  const chart = current => {
    const [name, values, text] = usage[current], points = values.map((v,i) => `${40 + i*12},${170 - v*1.6}`).join(' ');
    return `<div class="box"><div class="use"><div><small>${name}</small><div class="big">${text(values[30])}</div></div><div class="seg">${Object.keys(usage).map(u => `<button type="button" data-usage="${u}" id="u-${u}" aria-pressed="${u === current}">${u}</button>`).join('')}</div></div>
      <svg class="chart" viewBox="0 0 410 192" role="img" aria-label="${name}, the last 60 seconds">${[0,25,50,75,100].map(v => `<path class="grid" d="M40,${170-v*1.6}H400"/><text x="34" y="${173-v*1.6}" text-anchor="end">${v}%</text>`).join('')}${['60 s','45 s','30 s','15 s','now'].map((x,i) => `<text x="${40+i*90}" y="188" text-anchor="${i === 4 ? 'end' : 'middle'}">${x}</text>`).join('')}<polygon points="40,170 ${points} 400,170"/><polyline points="${points}"/><circle cx="400" cy="${170 - values[30]*1.6}" r="3.5"/></svg></div>`;
  };
  const firstSteps = steps => `<div class="box"><h3>First steps: ${steps.filter(x => x[3]).length} of 5</h3>${steps.map(([to,title,hint,done]) => `<button type="button" class="step" data-to="${to}"><i${done ? ' class="on"' : ''}>${done ? '<span class="sr">Done: </span>' : ''}</i><span>${title}<small>${hint}</small></span></button>`).join('')}</div>`;
  /** The whole Home page. own is the first of the six parts, news the place with the app's versions. */
  const home = ({current, steps, own, guide, news}) => `<div class="cols wide">${chart(current)}${firstSteps(steps)}</div>
    <div class="cols thirds">${own}
    ${part('Need help?','Ask us on our Discord server.',link('https://discord.gg/44qBZnQBjP','Open Discord'))}
    ${part('How to use it','Every section explained in a minute.',link(guide,'Open guide'))}
    ${part('Newest version','New versions install by themselves when the app starts.',link(news,'Read'))}
    ${part('Patch Notes','All versions and what changed in them.',link(news,'Read'))}
    ${part('Write a Review','Tell others how the app works for you.',link('vouches.html','Write'))}</div>`;
  /** Three small live charts, as Control Panel has them. */
  const charts = () => `<div class="cols thirds">${Object.values(usage).map(([name, values, text]) => {
    const points = values.map((v,i) => `${(i*10/3).toFixed(1)},${100 - v}`).join(' '), [big, ...more] = text(values[30]).split(' ');
    return `<div class="box live"><p>${name}</p><div class="big">${big} <small>${more.join(' ').replace(' in use','')}</small></div><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polygon points="0,100 ${points} 100,100"/><polyline points="${points}"/></svg></div>`;
  }).join('')}</div>`;
  const rest = ({steps, guide, news}) => `<div class="cols thirds">${firstSteps(steps)}<div>
    ${part('Newest version','New versions install by themselves when the app starts.',link(news,'Read'))}
    ${part('Need help?','Ask us on our Discord server.',link('https://discord.gg/44qBZnQBjP','Open Discord'))}</div><div>
    ${part('How to use it','Every section explained in a minute.',link(guide,'Open guide'))}
    ${part('Write a Review','Tell others how the app works for you.',link('vouches.html','Write'))}</div></div>`;
  return {discord, go, part, home, charts, rest};
})();

// The Account page in the demos of both apps. Nothing here touches a real account.
const accountDemo = (() => {
  let nick = 'player';
  return box => {
    box.innerHTML = `<div class="who-am"><span class="initial big" aria-hidden="true"></span><div><strong class="big"></strong><small role="status">Artifact account</small></div><button type="button" class="plain-btn">Sign out</button></div>
      <div class="cols acct"><form class="box"><h3>Nickname</h3><p>You log in with it here, in our other app and on the website.</p>
        <input maxlength="20" aria-label="Nickname" autocomplete="off" autocapitalize="none" spellcheck="false"><button class="main" disabled>Save</button></form>
      <div class="box"><h3>Leave a vouch</h3><p>Do you like the app? Tell others on our website. Log in there with the same account.</p>
        <div class="acts"><a href="vouches.html">Leave a vouch</a></div></div></div>`;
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
    box.querySelector('.who-am button').onclick = () => { line.textContent = 'In the app this opens the login'; };
    show();
  };
})();
