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
