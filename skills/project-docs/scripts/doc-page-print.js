(() => {
  'use strict';

  const source = document.querySelector('.project-document');
  const ar = document.documentElement.lang === 'ar';
  const millimetres = value => /^(?:\d*\.)?\d+mm$/.test(value) ? parseFloat(value) : NaN;
  const sides = ['top', 'right', 'bottom', 'left'];
  const keepWithNext = element => element.matches('h1,h2,h3,h4,h5,h6,.document-heading,.document-project,.stamp');

  function margins() {
    // Read the same A4 rule that the engines use, including a later margin
    // override. The generated document owns the stylesheet and its units.
    const result = {};
    for (const sheet of document.styleSheets) {
      for (const query of sheet.cssRules) {
        if (!/^@page\s*\{/.test(query.cssText)) continue;
        for (const side of sides) {
          const margin = millimetres(query.style.getPropertyValue('margin-' + side).trim());
          if (Number.isFinite(margin)) result[side] = margin;
        }
      }
    }
    return result;
  }

  function element(tag, className) {
    const node = document.createElement(tag);
    node.className = className;
    return node;
  }

  function parts(node) {
    if (node.matches('ol, ul')) {
      return [...node.children].map(item => ({
        node: item, group: node, open: () => node.cloneNode(false),
      }));
    }

    const table = node.matches('table') ? node : node.matches('.table-wrap') ? node.querySelector('table') : null;
    if (table && table.tBodies[0]?.rows.length) {
      return [...table.tBodies[0].rows].map(row => ({
        node: row, group: table, target: 'tbody',
        open() {
          const top = table.cloneNode(false);
          if (table.tHead) top.append(table.tHead.cloneNode(true));
          top.append(table.tBodies[0].cloneNode(false));
          if (node === table) return top;
          const outer = node.cloneNode(false);
          outer.append(top);
          return outer;
        },
      }));
    }
    return [{ node, keep: keepWithNext(node) }];
  }

  // Split only at real text boundaries, preserving all surrounding inline
  // markup. This lets a long paragraph or list entry continue without clipping.
  function splitPoints(node) {
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    const points = [];
    for (let item = walker.nextNode(); item; item = walker.nextNode()) {
      for (const space of item.data.matchAll(/\s+/g)) {
        points.push([item, space.index + space[0].length]);
      }
    }
    return points;
  }

  function slice(node, point, start) {
    const range = document.createRange();
    range.selectNodeContents(node);
    if (start) range.setEnd(...point);
    else range.setStart(...point);
    const chunk = node.cloneNode(false);
    chunk.append(range.cloneContents());
    return chunk;
  }

  function paginate() {
    if (document.querySelector('.document-paper')) return;
    const margin = margins();
    const width = 210 - margin.left - margin.right;
    // Leave one mm for pixel rounding in the native paper rectangle.
    const height = 296 - margin.top - margin.bottom;
    if (!(width > 0 && height > 0)) return;

    const paper = element('div', 'document-paper');
    paper.dataset.measuring = '';
    paper.style.setProperty('--document-print-width', width + 'mm');
    paper.style.setProperty('--document-print-height', height + 'mm');
    document.body.append(paper);

    let body, previousGroup, previousWrapper;
    function nextSheet() {
      const sheet = element('section', 'document-sheet');
      body = element('div', 'document-sheet-body');
      if (paper.childElementCount) {
        const header = element('header', 'document-heading document-sheet-continuation');
        const title = element('div', 'document-title');
        const purpose = element('div', 'document-purpose');
        title.textContent = source.dataset.documentName;
        purpose.textContent = source.querySelector('.document-purpose').textContent;
        header.append(title, purpose);
        body.append(header);
      }
      sheet.append(body);
      paper.append(sheet);
      previousGroup = previousWrapper = null;
    }
    nextSheet();

    const queue = [...source.children].filter(node => !node.matches('.document-credit')).flatMap(parts);
    let waiting = [];
    function place(part, commit) {
      const startsGroup = part.group && (part.group !== previousGroup || waiting.length > 0);
      const wrapper = startsGroup ? part.open() : part.group ? previousWrapper : null;
      const target = part.target ? wrapper.querySelector(part.target) : wrapper || body;
      const prefix = waiting.map(node => node.cloneNode(true));
      const node = part.node.cloneNode(true);
      body.append(...prefix);
      if (startsGroup) body.append(wrapper);
      target.append(node);
      const fits = body.scrollHeight <= body.clientHeight;
      if (!fits || !commit) {
        node.remove();
        if (startsGroup) wrapper.remove();
        for (const heading of prefix) heading.remove();
      } else {
        previousGroup = part.group;
        previousWrapper = wrapper;
        waiting = [];
      }
      return fits;
    }

    function divide(part) {
      if (!part.node.matches('p,li,blockquote,pre')) return null;
      const breaks = splitPoints(part.node);
      let first = 0;
      let last = breaks.length - 1;
      let best = -1;
      while (first <= last) {
        const mid = (first + last) >> 1;
        const possible = slice(part.node, breaks[mid], true);
        if (possible.textContent.trim() && place({ ...part, node: possible }, false)) {
          best = mid;
          first = mid + 1;
        } else {
          last = mid - 1;
        }
      }
      if (best < 0) return null;
      const head = slice(part.node, breaks[best], true);
      const rest = slice(part.node, breaks[best], false);
      if (!rest.textContent.trim()) return null;
      if (rest.matches('li')) rest.classList.add('print-continued');
      if (!place({ ...part, node: head }, true)) return null;
      return { ...part, node: rest };
    }

    for (let index = 0; index < queue.length; index++) {
      const part = queue[index];
      if (part.keep) {
        waiting.push(part.node);
        continue;
      }
      if (place(part, true)) continue;
      const rest = divide(part);
      if (rest) {
        queue[index] = rest;
        index--;
        nextSheet();
        continue;
      }
      if (body.lastElementChild && !body.lastElementChild.matches('.document-sheet-continuation')) {
        nextSheet();
        index--;
        continue;
      }
      if (part.node.matches('.document-pair')) {
        // A pair too tall for a whole sheet can still flow in reading order.
        const columns = [...part.node.children].flatMap(column => [...column.children].flatMap(parts));
        queue.splice(index, 1, ...columns);
        index--;
        continue;
      }
      // Content too tall even for an empty print sheet must remain available
      // in the browser's ordinary print flow.
      paper.remove();
      return;
    }

    if (waiting.length) {
      const last = waiting.pop();
      if (!place({ node: last }, true)) {
        nextSheet();
        if (!place({ node: last }, true)) {
          paper.remove();
          return;
        }
      }
    }

    const sheets = [...paper.children];
    for (const [i, sheet] of sheets.entries()) {
      const footer = element('footer', 'document-sheet-footer');
      const row = element('div', 'document-sheet-footer-line');
      const title = element('span', 'document-sheet-footer-title');
      const number = element('span', 'document-sheet-footer-number');
      title.textContent = source.dataset.documentName;
      number.textContent = ar ? `صفحة ${i + 1} من ${sheets.length}` : `Page ${i + 1} of ${sheets.length}`;
      row.append(title, number);
      footer.append(row);
      if (i === sheets.length - 1) footer.append(source.querySelector('.document-credit').cloneNode(true));
      sheet.append(footer);
    }
    delete paper.dataset.measuring;
  }

  // Prepare with the same embedded fonts used for the paper. An ordinary
  // print request also runs the layout if preparation has not finished.
  document.fonts.ready.then(paginate);
  addEventListener('beforeprint', paginate);
})();
