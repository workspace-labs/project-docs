'use strict';

const { clean, labelValue, paragraph, tbd } = require('./reader-trd-model');
const { isChange, hasHistory } = require('./reader-change');
const { additionalRate } = require('./reader-language');

// A priced scale must be present both in the headline and in its itemized rows.
// Reconcile exact decimals within one period and currency, never across them.
const digit = '[0-9٠-٩۰-۹]';
const integer = `(?:${digit}{1,3}(?:[,٬]${digit}{3})+|${digit}+)`;
const decimal = `(?:${integer}(?:[.٫]${digit}+)?|[.٫]${digit}+)`;
const unit = String.raw`(?:[A-Z]{3}|\p{Sc})`;
const rate = new RegExp(
  String.raw`(?<![\p{L}\p{N}\p{Sc}.,٫٬+−-])(?:`
  + String.raw`(?<before>${unit})\s*(?<afterAmount>${decimal})|(?<amount>${decimal})\s*(?<after>${unit}))`
  + String.raw`(?:\s+(?<period>a month|a year|في الشهر|في السنة)|\s*\/\s*(?<slash>month|year))(?=[\s.,;،؛)]|$)`, 'gu'
);
const exclusionMarker = /(?:^|[;؛,،])\s*(?:not counted|غير محسوب)\s*:\s*/iu;

function costSummary(section, conflict = false) {
  const summaries = section.blocks.filter(item => ['Each month', 'كل شهر'].includes(labelValue(paragraph(item))?.[0]));
  return !conflict && summaries.length === 1 ? summaries[0] : null;
}

function rates(text) {
  return Array.from(text.matchAll(rate), match => {
    const { before, afterAmount, amount, after, period, slash } = match.groups;
    // Normalize only for arithmetic. The scale and its label retain the
    // written currency; e.g. "$" alone cannot establish that it means USD.
    const number = (afterAmount || amount).replace(/[,٬]/gu, '').replace('٫', '.')
      .replace(/[٠-٩۰-۹]/gu, d => String(d.charCodeAt(0) & 15));
    const [whole, fraction = ''] = number.split('.');
    const cycle = ['a month', 'في الشهر', 'month'].includes(period || slash) ? 'month' : 'year';
    return { index: match.index, scale: (before || after) + '/' + cycle, text: match[0], units: whole || '0', fraction };
  });
}

function declaredRates(value) {
  const targets = rates(value);
  let previousEnd = 0;
  for (const target of targets) {
    const prefix = value.slice(previousEnd, target.index).trim();
    const stated = previousEnd ? additionalRate : /^(?:about|approximately|نحو|حوالي)?$/iu;
    if (!stated.test(prefix)) return [];
    previousEnd = target.index + target.text.length;
  }
  // The remainder may name the payer. An estimate, alternative or condition
  // of an unknown form stays in the document's own words.
  const tail = value.slice(previousEnd).trim();
  return /^(?:[.,;،؛]*|[,،]\s*(?:paid by|تدفعه|يدفعه) .+)$/iu.test(tail) ? targets : [];
}

function shares(rows, target) {
  const places = rows.reduce((max, row) => Math.max(max, row.fraction.length), target.fraction.length);
  const units = r => BigInt(r.units + r.fraction.padEnd(places, '0'));
  const amounts = rows.map(units);
  const total = units(target);
  if (total === 0n || amounts.reduce((sum, amount) => sum + amount, 0n) !== total) return null;
  // Use shares of a full track. CSS gives fractional flex-grow values with
  // a sum below one only that fraction of the available space.
  return amounts.map(amount => Number((amount * 10000000000n + total / 2n) / total) / 100000000);
}

function costBars(entries, total, ctx) {
  const split = exclusionMarker.exec(total);
  const targets = declaredRates(split ? total.slice(0, split.index) : total);
  const exclusions = split ? clean(total.slice(split.index + split[0].length)) : '';
  const named = exclusions.toLowerCase().split(/[,;،؛]/u).map(s => s.trim().replace(/\.$/u, ''));
  const priced = [], excludedNames = [], unknownNames = [], ambiguous = new Set();
  for (const item of entries) {
    const pair = labelValue(paragraph(item));
    if (!pair || isChange(paragraph(item))) continue;
    const name = clean(pair[0]), value = pair[1];
    const prices = rates(value);
    if (tbd.test(name) && hasHistory(item)) continue; // A TBD settled in place is closed.
    if (tbd.test(name)) {
      if (ctx.openItems?.some(open => open.line === item.line)) unknownNames.push(value.split(/\.\s/u)[0]);
      continue;
    }
    if (named.includes(name.toLowerCase())) {
      if (prices.length) excludedNames.push(name + ' · ' + prices.map(p => p.text).join(' / '));
      else unknownNames.push(name);
      continue;
    }
    // Alternatives and multiple prices for one period do not identify one charge.
    const statedAmount = !prices.length || /^(?:about|approximately|نحو|حوالي)?$/iu.test(value.slice(0, prices[0].index).trim());
    const multipleRates = prices.length > 1 && declaredRates(value).length !== prices.length;
    for (const price of prices) {
      if (!statedAmount || multipleRates || prices.filter(p => p.scale === price.scale).length > 1) ambiguous.add(price.scale);
      else priced.push({ ...price, name });
    }
  }
  let html = '';
  for (const target of targets) {
    const rows = priced.filter(row => row.scale === target.scale);
    if (!rows.length || ambiguous.has(target.scale) || targets.filter(t => t.scale === target.scale).length !== 1) continue;
    const weights = shares(rows, target);
    if (!weights) continue;
    const title = rows.map(row => row.name + ' · ' + row.text).join(' / ');
    html += '<div class="trd-cost-group"><span>' + ctx.esc(target.text) + '</span><div class="trd-bar" role="img" aria-label="' + ctx.esc(title) + '">';
    rows.forEach((row, i) => {
      html += `<i class="trd-color-${i % 3}" style="flex-grow:${weights[i]}" title="${ctx.esc(row.name + ' · ' + row.text)}"></i>`;
    });
    html += '</div></div><ul class="trd-legend">';
    rows.forEach((row, i) => {
      html += `<li><i class="trd-color-${i % 3}"></i><span>${ctx.esc(row.name)}</span><span>${ctx.esc(row.text)}</span></li>`;
    });
    html += '</ul>';
  }
  if (excludedNames.length) html += '<div class="trd-excluded">' + (ctx.ar ? 'غير محسوب' : 'Excluded') + ' · ' + ctx.esc(excludedNames.join(ctx.ar ? '، ' : ', ')) + '</div>';
  if (exclusions && !excludedNames.length && !unknownNames.length) html += '<div class="trd-excluded">' + (ctx.ar ? 'غير محسوب' : 'Not counted') + ' · ' + ctx.esc(exclusions) + '</div>';
  if (unknownNames.length) {
    const names = ' · ' + ctx.esc(unknownNames.join(ctx.ar ? '، ' : ', '));
    html += '<div class="trd-unknown"><i></i><span>' + (ctx.ar ? 'سعر غير محسوب' : 'Price still open') + names + '</span></div>';
  }
  return html;
}

module.exports = { costBars, costSummary };
