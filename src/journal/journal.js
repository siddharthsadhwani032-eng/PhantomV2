import { EVIDENCE, GHOSTS } from '../ghosts/ghost.js';

export function createJournal(ghost, onClose) {
  const el = document.createElement('div');
  el.hidden = true;
  el.style.cssText = 'position:fixed;inset:4vh 6vw;overflow:auto;background:#e6dcc3;color:#2a2118;padding:24px;z-index:5';
  el.innerHTML = `<h2 style="color:#2a2118">Ghost Journal</h2><p>${EVIDENCE.map((e, i) =>
    `<label><span>${e}</span><input type="checkbox" value="${i}"></label>`).join('')}</p>
    <div id="matches"></div><textarea rows="4" style="width:100%" placeholder="Your notes"></textarea><p><button id="shut">Close journal</button></p>`;
  document.body.append(el);
  const list = el.querySelector('#matches');
  let picked, over;

  function end(title) {
    over = true;
    document.exitPointerLock();
    el.hidden = false; el.style.zIndex = 9;
    el.innerHTML = `<h2 style="color:#2a2118">${title}</h2><p>The ghost was <b>${ghost.type.name}</b>.</p>
      <p>Evidence: ${ghost.type.ev.map(i => EVIDENCE[i]).join(', ')}</p>
      <button onclick="location.reload()">New investigation</button><p>MADE BY SIDDHARTH SADHWANI</p>`;
  }
  function render() {
    const found = [...el.querySelectorAll('input:checked')].map(i => Number(i.value));
    const matches = GHOSTS.filter(g => found.every(i => g.ev.includes(i)));
    list.innerHTML = `<p>${matches.length} possible</p>` + (matches.map(g => `<p><b>${g.name}</b>: ${g.info}<br>
      Needs: ${g.ev.map(i => found.includes(i) ? `<s>${EVIDENCE[i]}</s>` : EVIDENCE[i]).join(', ')}
      <button data-name="${g.name}">${picked === g.name ? 'Confirm' : 'Choose'}</button></p>`).join('') || '<p>No ghost has all of these. Recheck your evidence.</p>');
  }
  el.addEventListener('change', render);
  el.addEventListener('click', e => {
    if (e.target.id === 'shut') { el.hidden = true; onClose(); }
    const name = e.target.dataset.name;
    if (!name) return;
    if (picked === name) return end(name === ghost.type.name ? 'Correct identification' : 'Wrong ghost');
    picked = name; render();
  });
  render();
  return { el, end, toggle() { if (over) return; el.hidden = !el.hidden; if (!el.hidden) document.exitPointerLock(); } };
}
