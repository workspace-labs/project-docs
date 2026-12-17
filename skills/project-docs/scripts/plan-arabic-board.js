'use strict';

// The 0.26.2 Arabic board, including its original keyboard behavior.
const JS = `(()=>{let opener=null;const rtl=document.dir==='rtl',pop=i=>document.getElementById('p'+i);
const cur=()=>{const o=document.querySelector('.r:checked:not(#r0)');return o?+o.id.slice(1):0;};
const settle=()=>{const i=cur();if(i){pop(i).querySelector('.x').focus();}else if(opener){opener.focus();opener=null;}};
const show=i=>{const r=document.getElementById('r'+i);if(r){r.checked=true;settle();}};
document.addEventListener('click',e=>{const l=e.target.closest&&e.target.closest('label[for]');if(!l)return;
if(!cur()&&l.matches('.card,.here'))opener=l;setTimeout(settle,0);});
document.addEventListener('keydown',e=>{const t=e.target;
if((e.key==='Enter'||e.key===' ')&&t.matches&&t.matches('label[for]')){e.preventDefault();t.click();return;}
const i=cur();if(!i)return;
if(e.key==='Escape'){e.preventDefault();show(0);return;}
if(e.key===(rtl?'ArrowLeft':'ArrowRight')){show(i+1);return;}
if(e.key===(rtl?'ArrowRight':'ArrowLeft')){if(i>1)show(i-1);return;}
if(e.key==='Tab'){const f=[...pop(i).querySelectorAll('[tabindex="0"]')],k=f.indexOf(document.activeElement);e.preventDefault();
f[e.shiftKey?(k<=0?f.length-1:k-1):(k<0||k===f.length-1?0:k+1)].focus();return;}
const b=pop(i).querySelector('.d-body'),h=b.clientHeight*0.85,by={ArrowDown:40,ArrowUp:-40,PageDown:h,PageUp:-h,Home:-1e9,End:1e9}[e.key];
if(by!==undefined&&t!==b){e.preventDefault();b.scrollBy(0,by);}});})();`;

function arabicBoard({ title, steps }, L, { CSS, STATES, esc, fieldProse, popup }) {
  const U = L.ui;
  const total = steps.length;
  const count = Object.fromEntries(STATES.map((k) => [k, steps.filter((s) => s.state === k).length]));
  const hereIndex = Math.max(0, steps.findIndex((s) => s.state !== 'done'));
  const here = steps.findIndex((s) => s.state !== 'done') === -1 ? null : steps[hereIndex];
  const circ = 2 * Math.PI * 34;
  const ring = `<svg width="84" height="84" aria-hidden="true"><circle cx="42" cy="42" r="34" fill="none" stroke="#ebe7de" stroke-width="9"/>`
    + `<circle cx="42" cy="42" r="34" fill="none" stroke="var(--done)" stroke-width="9" stroke-linecap="round" stroke-dasharray="${(circ * count.done / total).toFixed(1)} ${circ.toFixed(1)}"/></svg>`;
  const counts = STATES.map((k) => `<span class="s-${k}"><i></i><b>${count[k]}</b>${esc(U.cols[k])}</span>`).join('');
  const hereBar = `<label class="here" for="r${hereIndex + 1}" tabindex="0"><span class="pulse"></span><em>${esc(U.here)}</em>`
    + (here ? `<span>${esc(U.step(here.n))} · <strong>${esc(here.title)}</strong> — ${esc(U.where[here.state])}</span>` : `<span>${esc(U.where.done)}</span>`)
    + `<span class="go">${esc(U.open)}</span></label>`;
  const cols = STATES.map((k) => {
    const mine = steps.map((s, i) => [s, i + 1]).filter(([s]) => s.state === k);
    const cards = mine.map(([s, i]) => {
      const chips = (s.built ? `<span class="chip">${esc(U.builtChip)}</span>` : '')
        + (s.notes.length ? `<span class="chip n">${esc(U.notes(s.notes.length))}</span>` : '')
        + (s.changes.some((c) => c.kind === 'check') ? `<span class="chip n">${esc(U.changedChip)}</span>` : '')
        + (k === 'done' ? `<span class="chip">✓ ${esc(s.when)}</span>` : '');
      return `<label class="card s-${k}" for="r${i}" tabindex="0"><div class="top"><span class="num">${esc(U.step(s.n))}</span>`
        + `${s.delivery ? `<span class="tag">${esc(U.deliveryTag)}</span>` : ''}</div><h3>${esc(s.title)}</h3><p>${fieldProse(s.check)}</p>`
        + `${k === 'blocked' ? `<div class="need">${esc(U.needs + s.when)}</div>` : ''}${chips ? `<div class="meta">${chips}</div>` : ''}</label>`;
    }).join('');
    return `<section class="col s-${k}"><h2><i></i>${esc(U.cols[k])}<span>${mine.length}</span></h2>${cards || `<div class="empty">${esc(U.empty)}</div>`}</section>`;
  }).join('');
  const radios = `<input class="r" type="radio" name="open" id="r0" checked aria-hidden="true" tabindex="-1">`
    + steps.map((_, i) => `<input class="r" type="radio" name="open" id="r${i + 1}" aria-hidden="true" tabindex="-1">`).join('');
  const show = steps.map((_, i) => `#r${i + 1}:checked~.pops #p${i + 1}`).join(',') + '{display:flex}';
  const pops = steps.map((s, i) => popup(s, i + 1, total, L)).join('');
  return `<!doctype html>\n<html lang="ar" dir="rtl"><head><meta charset="utf-8">`
    + `<meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(title)} · ${esc(U.page)}</title>`
    + `<style>${CSS}${show}</style></head><body>${radios}<div class="wrap"><header><div><div class="kicker">${esc(U.kicker)}</div><h1>${esc(title)}</h1></div>`
    + `<div class="meter"><div class="ring">${ring}<b>${count.done}<small>/ ${total}</small></b></div><div class="counts">${counts}</div></div></header>`
    + `${hereBar}<div class="cols">${cols}</div><footer>${esc(U.footer)}</footer></div><div class="pops">${pops}</div><script>${JS}</script></body></html>\n`;
}

module.exports = { arabicBoard };
