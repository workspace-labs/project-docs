(() => {
  'use strict';
  const source = document.querySelector('.planner');
  const ar = document.documentElement.lang === 'ar';
  const mm = 96 / 25.4;
  function pageMargins() {
    const result = {};
    for (const sheet of document.styleSheets) for (const rule of sheet.cssRules) {
      if (!/^@page\s*\{/.test(rule.cssText)) continue;
      for (const side of ['top','right','bottom','left']) {
        const value = rule.style.getPropertyValue('margin-' + side).trim();
        if (/^[\d.]+mm$/.test(value)) result[side] = parseFloat(value);
      }
    }
    return result;
  }
  function el(tag, cls) { const node = document.createElement(tag); node.className = cls; return node; }
  function fitLetters() {
    for (const text of source.querySelectorAll('text[data-fit]')) {
      text.removeAttribute('textLength');
      if (text.getComputedTextLength() > +text.dataset.fit) {
        text.setAttribute('lengthAdjust', 'spacingAndGlyphs');
        text.setAttribute('textLength', text.dataset.fit);
      }
    }
  }
  function paginate() {
    document.querySelector('.document-paper')?.remove();
    fitLetters();
    const m = pageMargins(), w = 210 - m.left - m.right, h = 296 - m.top - m.bottom;
    if (!(w > 0 && h > 0)) return;
    const paper = el('div', 'document-paper');
    paper.dataset.measuring = '';
    paper.style.setProperty('--w', w + 'mm'); paper.style.setProperty('--h', h + 'mm');
    document.body.append(paper);
    let body, container, part, occupied = false, prefix = [];
    const capacity = (h - 10) * mm;
    function sheet() {
      const page = el('section', 'document-sheet');
      body = el('div', 'sheet-body');
      page.append(body); paper.append(page);
      container = null; occupied = false;
    }
    function place(node, commit, continuation) {
      const fresh = !container;
      if (fresh) {
        container = part.cloneNode(false);
        const header = part.firstElementChild.cloneNode(true);
        if (continuation) {
          const h1 = header.querySelector('h1'), title = el('div', 'continuation-title');
          title.textContent = h1.textContent;
          h1.replaceWith(title);
        }
        container.append(header); body.append(container);
      }
      const heads = prefix.map(n => n.cloneNode(true));
      container.append(...heads, node);
      const fits = body.getBoundingClientRect().height <= capacity;
      if (!fits || !commit) {
        node.remove(); heads.forEach(h => h.remove());
        if (fresh) { container.remove(); container = null; }
      } else { occupied = true; prefix = []; }
      return fits;
    }
    // BEGIN DEVELOPMENT PRINT
    // A workflow column and a risks note can carry whole items onto a new sheet.
    // Keep the remaining column and any budget after the continuation in the queue.
    function splitDevelopmentGrid(node, continuation) {
      if (!node.matches('.grid')) return null;
      const column = node.firstElementChild;
      const workflow = column?.matches('.workflow');
      const note = node.matches('.decisions.c1') && column?.querySelector(':scope > h2 + .note');
      if (!workflow && !note) return null;

      const label = workflow ? column.firstElementChild : note.previousElementSibling;
      const items = [...(workflow ? column.children : note.firstElementChild.children)];
      if (workflow) items.shift();
      if (items.length < 2 || column.querySelector('.planner-atomic')) return null;

      function fragment(first, end, isTail) {
        const grid = node.cloneNode(false), box = column.cloneNode(false);
        // Reproduce the heading as text, like the part's continuation title.
        const title = label.cloneNode(true);
        if (isTail) title.removeAttribute('data-print-ink');
        box.append(title);
        const rows = items.slice(first, end).map(item => item.cloneNode(true));
        if (workflow) box.append(...rows);
        else {
          const wrap = note.cloneNode(false), inner = note.firstElementChild.cloneNode(false);
          inner.append(...rows); wrap.append(inner); box.append(wrap);
          if (isTail) for (let extra = note.nextElementSibling; extra; extra = extra.nextElementSibling) {
            box.append(extra.cloneNode(true));
          }
        }
        grid.append(box);
        if (isTail) grid.append(...[...node.children].slice(1).map(child => child.cloneNode(true)));
        if (grid.children.length === 1) {
          grid.classList.remove('c2', 'c3'); grid.classList.add('c1');
        }
        return grid;
      }

      let lo = 1, hi = items.length - 1, best = 0;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (place(fragment(0, mid, false), false, continuation)) { best = mid; lo = mid + 1; }
        else hi = mid - 1;
      }
      if (!best || !place(fragment(0, best, false), true, continuation)) return null;
      return fragment(best, items.length, true);
    }
    // END DEVELOPMENT PRINT
    // Slice a long plain box at block, table-row or word boundaries. A Range keeps
    // list nesting and inline marks intact. Each table continuation repeats its head.
    function split(node, continuation, oversized) {
      // BEGIN DEVELOPMENT PRINT
      const developmentTail = splitDevelopmentGrid(node, continuation);
      if (developmentTail) return developmentTail;
      // END DEVELOPMENT PRINT
      if (node.matches('.planner-atomic,.picture-unit') || (!oversized && node.classList.contains('grid'))) return null;
      const points = [];
      function visit(parent) {
        for (const child of parent.childNodes) {
          if (child.nodeType === Node.TEXT_NODE) {
            if (oversized) for (const space of child.data.matchAll(/\s+/g)) {
              points.push([child, space.index + space[0].length]);
            }
          } else if (child.nodeType === Node.ELEMENT_NODE) {
            if (child.matches('thead,h1,h2,h3,h4,h5,h6,.cap,.pill,.chip,.section-start')) continue;
            if (!child.matches('tr,svg,.planner-atomic')) visit(child);
            if (child.matches('p,li,tr,blockquote,pre,.leaf,.box,.crossed,.risk')) {
              points.push([parent, Array.prototype.indexOf.call(parent.childNodes, child) + 1]);
            }
          }
        }
      }
      visit(node);
      function slice(point, first) {
        const range = document.createRange();
        range.selectNodeContents(node);
        if (first) range.setEnd(...point); else range.setStart(...point);
        const copy = node.cloneNode(false); copy.append(range.cloneContents());
        for (const table of copy.querySelectorAll('table')) {
          if (!table.querySelector('tbody tr')) table.remove();
          else if (!table.tHead && node.querySelector('thead')) table.prepend(node.querySelector('thead').cloneNode(true));
        }
        return copy;
      }
      let lo = 0, hi = points.length - 1, best = -1;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        const head = slice(points[mid], true);
        if (head.textContent.trim() && place(head, false, continuation)) { best = mid; lo = mid + 1; }
        else hi = mid - 1;
      }
      if (best < 0) return null;
      const head = slice(points[best], true), tail = slice(points[best], false);
      if (!tail.textContent.trim() || !place(head, true, continuation)) return null;
      return tail;
    }
    function filledToText() {
      const top = body.getBoundingClientRect().top;
      const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
      const range = document.createRange();
      let bottom = top;
      for (let text = walker.nextNode(); text; text = walker.nextNode()) {
        if (!text.data.trim()) continue;
        range.selectNodeContents(text);
        for (const rect of range.getClientRects()) if (rect.width) bottom = Math.max(bottom, rect.bottom);
      }
      return (bottom - top) / (h * mm);
    }
    sheet();
    for (part of source.querySelectorAll(':scope > .planner-part')) {
      if (occupied && filledToText() >= .77) sheet();
      container = null;
      let continuation = false;
      const queue = [...part.children].slice(1).map(n => n.cloneNode(true));
      if (!queue.length) queue.push(el('div', 'unit'));
      for (let i = 0; i < queue.length; i++) {
        const n = queue[i];
        if (n.classList.contains('section-start') && i + 1 < queue.length) { prefix.push(n); continue; }
        if (place(n, true, continuation)) { continuation = true; continue; }
        // A remaining card can take the full width. Try it beneath the new part
        // heading before leaving a short sheet, preserving every complete card.
        if (occupied && n.matches('.grid') && n.children.length > 1 && filledToText() < .77) {
          const first = n.cloneNode(false), rest = n.cloneNode(false);
          first.classList.remove('c2','c3'); first.classList.add('c1');
          first.append(n.firstElementChild.cloneNode(true));
          if (place(first, true, continuation)) {
            rest.classList.remove('c2','c3'); rest.classList.add('c' + (n.children.length - 1));
            rest.append(...[...n.children].slice(1)); queue[i] = rest; i--; continuation = true; continue;
          }
        }
        const tail = split(n, continuation, !occupied);
        if (tail) { queue[i] = tail; i--; continuation = true; sheet(); continue; }
        if (occupied) { sheet(); i--; continue; }
        // A giant piece of imported prose or a table row may exceed a physical sheet.
        // Preserve the complete source in the engine's ordinary print flow.
        paper.remove(); return;
      }
    }
    const pages = [...paper.children];
    pages.forEach((page, i) => {
      const footer = el('footer', 'document-sheet-footer'), number = el('span', 'folio');
      number.textContent = ar ? 'صفحة ' + (i + 1) + ' من ' + pages.length : 'Page ' + (i + 1) + ' of ' + pages.length;
      const name = el('span', 'footer-name'), credit = source.querySelector('.document-credit').cloneNode(true);
      const brand = el('span', 'document-credit');
      brand.dir = 'ltr'; brand.replaceChildren(...credit.childNodes);
      if (credit.hasAttribute('data-print-ink')) brand.setAttribute('data-print-ink', credit.getAttribute('data-print-ink'));
      name.append(brand, ' | ' + source.dataset.documentName);
      footer.append(number, name); page.append(footer);
    });
    delete paper.dataset.measuring;
  }
  // Screen can be narrow when the file opens. Measure with paper widths and embedded fonts.
  document.fonts.ready.then(paginate);
  addEventListener('beforeprint', paginate);
})();
