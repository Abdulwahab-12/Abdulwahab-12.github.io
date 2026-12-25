/* Keeps the project list current. The page already contains a list, so nothing is lost if GitHub
   does not answer. New public repositories are added by themselves; forks and this website are left out. */
{
  const USER = 'Abdulwahab-12';
  const list = document.getElementById('repos'), state = document.getElementById('repo-state');
  const day = iso => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

  function show(repos) {
    const known = new Map([...list.children].map(li => [li.dataset.repo, li]));
    const mine = repos.filter(r => !r.fork && !r.archived && !/\.github\.io$/i.test(r.name) && r.name !== USER)
      .sort((a, b) => b.pushed_at.localeCompare(a.pushed_at));
    if (!mine.length) return;
    list.replaceChildren(...mine.map(r => {
      const li = known.get(r.name) || document.createElement('li');
      if (!known.has(r.name)) {
        const a = document.createElement('a'), p = document.createElement('p'), s = document.createElement('span');
        a.href = r.html_url; a.textContent = r.name; p.textContent = r.description || '';
        li.append(a, p, s);
      }
      const stars = r.stargazers_count ? `, ${r.stargazers_count} star${r.stargazers_count > 1 ? 's' : ''}` : '';
      li.querySelector('span').textContent = `${r.language ? r.language + ', ' : ''}updated ${day(r.pushed_at)}${stars}`;
      return li;
    }));
    state.textContent = 'Live from GitHub, newest first.';
  }

  async function load() {
    const key = 'repos', hour = 36e5;
    try {
      const saved = JSON.parse(sessionStorage.getItem(key));
      if (saved && Date.now() - saved.t < hour) return show(saved.repos);
    } catch { /* no storage: ask GitHub */ }
    const r = await fetch(`https://api.github.com/users/${USER}/repos?per_page=100`);
    if (!r.ok) return;
    const repos = (await r.json()).map(({ name, fork, archived, pushed_at, html_url, description, language, stargazers_count }) =>
      ({ name, fork, archived, pushed_at, html_url, description, language, stargazers_count }));
    show(repos);
    try { sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), repos })); } catch { /* fine without */ }
  }
  load().catch(() => {});
}
