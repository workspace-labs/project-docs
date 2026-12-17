'use strict';

const live = `(moment=> {
  const refresh = 30000, lifetime = 30 * 60000;
  function update() {
    const age = Date.now() - moment;
    document.documentElement.classList.toggle('live', age >= 0 && age < lifetime);
    document.querySelectorAll('.stale').forEach(note => { note.hidden = age < lifetime; });
    const boundary = age < 0 ? -age : lifetime - age;
    if (boundary > 0) setTimeout(update, Math.min(boundary, refresh));
  }
  update();
  setTimeout(() => {
    const record = document.querySelector('.r:checked');
    const sheet = document.querySelector('.paper-toggle:checked');
    const planPosition = { record: record.id, sheet: sheet?.id, pageY: window.scrollY };
    try { history.replaceState({ planPosition }, ''); } catch {}
    location.reload();
  }, refresh);
})`;

module.exports = { live };
