(() => {
  'use strict';

  const source = document.querySelector('.it-document');
  const isForm = source.dataset.itForm === 'true';
  const arabic = document.documentElement.lang === 'ar';
  const sides = ['top', 'right', 'bottom', 'left'];
  const headingSelector = 'h1, h2, h3, h4, h5, h6';
  const stylesheet = document.querySelector('style').sheet;
  let fontsSettled = false;
  let fullBleedRule;

  function margins() {
    const result = {};
    for (const sheet of document.styleSheets) {
      for (const rule of sheet.cssRules) {
        if (!/^@page\s*\{/.test(rule.cssText)) continue;
        for (const side of sides) {
          const value = rule.style.getPropertyValue('margin-' + side).trim();
          if (/^(?:\d*\.)?\d+mm$/.test(value)) result[side] = parseFloat(value);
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

  function tableStart(table) {
    const copy = table.cloneNode(false);
    for (const child of table.children) {
      copy.append(child.cloneNode(child.localName !== 'tbody'));
    }
    return copy;
  }

  function filledEnding(nodes) {
    if (isForm) return null;
    const signature = nodes.findIndex(node => node.matches('.it-sign'));
    if (signature < 0) return null;
    let start = signature;
    while (nodes[start - 1]?.matches(headingSelector)) start--;
    const ending = element('div', 'it-filled-ending');
    ending.append(...nodes.splice(start).map(node => node.cloneNode(true)));
    return ending;
  }

  function formEnding(nodes) {
    if (!isForm) return null;
    const tracker = nodes.findIndex(node => node.matches('.it-tracking'));
    if (tracker < 0) return null;
    const start = tracker - Number(nodes[tracker - 1]?.matches('h2') ?? false);
    const end = element('div', 'it-form-ending');
    end.append(...nodes.splice(start).map(node => node.cloneNode(true)));
    return end;
  }

  function footerFor(page, count) {
    const footer = element('footer', 'it-sheet-footer');
    const documentId = document.createElement('span');
    const name = document.createElement('b');
    name.textContent = source.dataset.documentName;
    documentId.append(name);
    if (source.dataset.projectName) documentId.append('   ' + source.dataset.projectName);
    const number = document.createElement('span');
    number.textContent = arabic ? `صفحة ${page} من ${count}` : `Page ${page} of ${count}`;
    footer.append(documentId, number);
    return footer;
  }

  // Preserve all writing space and the signatures together at the end of the
  // form. Expand the boxes using real rows and lines at their authored heights.
  function extendForm(end, fits) {
    const rows = end.querySelector('.it-tracking tbody');
    const notes = end.querySelector('.it-notes');
    const row = rows?.querySelector('.it-blank-row');
    const line = notes?.querySelector('i');
    while (grow(rows, row, fits) || grow(notes, line, fits)) {
      // Give the note area a writing line whenever there is room after a row.
      grow(notes, line, fits);
    }
  }

  function grow(parent, example, fits) {
    if (!parent || !example) return false;
    const next = example.cloneNode(true);
    parent.append(next);
    if (fits()) return true;
    next.remove();
    return false;
  }

  function paginate() {
    const previous = document.querySelector('.it-paper');
    if (previous && (!fontsSettled || previous.hasAttribute('data-fonts-settled'))) return;
    fullBleedRule?.style.removeProperty('margin');
    const margin = margins();
    const width = 210 - margin.left - margin.right;
    // Leave one millimetre for native paper rounding, outside the folio.
    const height = 296 - margin.top - margin.bottom;
    if (!(width > 0 && height > 0)) return;

    previous?.remove();
    const paper = element('div', 'it-paper');
    paper.dataset.measuring = '';
    if (fontsSettled) paper.dataset.fontsSettled = '';
    paper.dataset.itForm = String(isForm);
    paper.style.setProperty('--it-print-width', width + 'mm');
    paper.style.setProperty('--it-print-height', height + 'mm');
    paper.style.setProperty('--it-print-insets', sides.map(side => margin[side] + 'mm').join(' '));
    document.body.append(paper);

    let body;
    let activeTable;
    let activeCopy;
    let headings = [];
    function startSheet() {
      const sheet = element('section', 'it-sheet');
      body = element('div', 'it-sheet-body');
      sheet.append(body);
      paper.append(sheet);
      activeTable = activeCopy = null;
    }
    startSheet();

    // Measure natural layout, including the last table's trailing margin.
    const bodyHeight = body.getBoundingClientRect().height;
    const fits = () => body.getBoundingClientRect().height <= bodyHeight;
    function tryPlace(node, table = null, closing = null) {
      const prefix = headings.map(heading => heading.cloneNode(true));
      const startsTable = table && (table !== activeTable || prefix.length);
      const copy = startsTable ? tableStart(table) : table ? activeCopy : null;
      const target = table ? copy.tBodies[0] : body;
      body.append(...prefix);
      if (startsTable) body.append(copy);
      target.append(node);
      if (closing) body.append(closing);
      if (!fits()) {
        closing?.remove();
        node.remove();
        if (startsTable) copy.remove();
        for (const heading of prefix) heading.remove();
        return false;
      }
      headings = [];
      activeTable = table;
      activeCopy = copy;
      return true;
    }

    function place(node, table = null, closing = null) {
      if (tryPlace(node, table, closing)) return true;
      if (!body.children.length) return false;
      startSheet();
      return tryPlace(node, table, closing);
    }

    const queue = [...source.children];
    const filled = filledEnding(queue);
    const ending = formEnding(queue);
    const lastContent = filled ? queue.at(-1) : null;
    for (const original of queue) {
      if (original.matches(headingSelector)) {
        headings.push(original);
        continue;
      }
      // Fit the closing block with the final content. When it is a table, only
      // its final row needs to carry the block onto a continuation sheet.
      const closing = original === lastContent ? filled : null;
      const rows = original.matches('table') ? [...original.tBodies[0]?.rows ?? []] : [];
      const placed = rows.length
        ? rows.every((row, index) => place(row.cloneNode(true), original, index === rows.length - 1 ? closing : null))
        : place(original.cloneNode(true), null, closing);
      if (!placed) {
        // A single item taller than an entire sheet needs native print flow
        // to keep its content available without clipping.
        paper.remove();
        return;
      }
    }
    if (ending && !tryPlace(ending)) {
      // When the essential ending needs another sheet, make any earlier
      // space big enough for the tracking heading and a row usable too.
      const tracking = ending.querySelector('.it-tracking');
      const room = element('div', 'it-tracking-space');
      if (tracking.previousElementSibling?.matches('h2')) room.append(tracking.previousElementSibling.cloneNode(true));
      const tracker = tableStart(tracking);
      const row = tracking.querySelector('.it-blank-row');
      room.append(tracker);
      if (row && tryPlace(room)) {
        if (grow(tracker.tBodies[0], row, fits)) {
          while (grow(tracker.tBodies[0], row, fits)) { /* fill the preceding sheet */ }
        } else room.remove();
      }
      startSheet();
      if (!tryPlace(ending)) {
        paper.remove();
        return;
      }
    }
    if (ending) extendForm(ending, fits);

    if (headings.length) {
      const last = headings.pop().cloneNode(true);
      if (!place(last)) {
        paper.remove();
        return;
      }
    }

    const sheets = [...paper.children];
    for (const [index, sheet] of sheets.entries()) sheet.append(footerFor(index + 1, sheets.length));
    delete paper.dataset.measuring;

    // Generated sheets carry the requested margins as padding. Keep the
    // original physical margins when falling back to native print flow.
    if (!fullBleedRule) {
      const index = stylesheet.insertRule('@page {}', stylesheet.cssRules.length);
      fullBleedRule = stylesheet.cssRules[index];
    }
    fullBleedRule.style.setProperty('margin', '0', 'important');
  }

  // Start every embedded face, including the print-only ones. A print can
  // arrive sooner, so discard its provisional measurements once fonts settle.
  Promise.allSettled([...document.fonts].map(font => font.load())).then(() => {
    fontsSettled = true;
    paginate();
  });
  addEventListener('beforeprint', paginate);
})();
