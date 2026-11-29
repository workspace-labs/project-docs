'use strict';

const { inlineText } = require('./reader-inline');
const { hasHistory, isChange } = require('./reader-change');
const { language, decisionTrigger, providerTermsQuestion } = require('./reader-language');
const tbd = /^(?:TBD|لم يُحسم بعد)(?=:|\.$|$)/iu;
const none = /^(?:None|لا شيء)(?=:|\.$|$)/iu;

// Read only the fixed forms from references/trd.md. Other prose remains in the sheet.
const headings = {
  work: ['Work rules', 'قواعد العمل'], screen: ['Screen', 'الواجهة'],
  brain: ['Brain', 'الخادم'], data: ['Data storage', 'تخزين البيانات'],
  host: ['Where it lives', 'أين يعمل'], services: ['Outside services', 'الخدمات الخارجية'],
  ai: ['AI part', 'جزء الذكاء الاصطناعي'], cost: ['Running cost', 'تكلفة التشغيل'],
  rules: ['Rules it must follow', 'القواعد التي يلتزم بها'], code: ['How the code is written', 'طريقة كتابة الكود'],
};

const technology = ['screen', 'brain', 'data', 'host', 'services', 'ai'];
const modelNames = ['Model', 'النموذج'];
const recovery = /^(?:\*\*)?(?:Release recovery:|التعافي عند الإصدار:|TBD: (?:the )?release recovery\b|لم يُحسم بعد: قرار التعافي عند الإصدار)/iu;

function paragraph(item) {
  if (item?.t !== 'item' || item.kids[0]?.t !== 'para') return '';
  if (item.kids[0].lines.some(line => /^\s*\|?(?:\s*:?-{3,}:?\s*\|)+/u.test(line))) return '';
  return item.kids[0].lines.join(' ');
}

function clean(line) {
  return inlineText(line).trim();
}

function labelValue(line) {
  const pair = /^(?:\*\*([^*]+?):\*\*|\*\*([^*]+?)\*\*:|([^:]+?):)\s*(.+)$/u.exec(line);
  return pair && [pair[1] || pair[2] || pair[3], pair[4]];
}

function trdSections(doc) {
  const L = doc.ar ? language.ar : language.en;
  const conflicts = new Set(), states = new Map();
  const sections = { conflicts, states }, other = [];
  for (const section of doc.sections) {
    const key = Object.keys(headings).find(k => headings[k].includes(section.title));
    if (key && !sections[key]) sections[key] = section;
    else {
      if (key) conflicts.add(key);
      other.push(section);
    }
  }
  for (const section of doc.sections) {
    const key = technology.find(k => headings[k].includes(section.title));
    if (!key) continue;
    for (const item of section.blocks) {
      const line = paragraph(item);
      if (!line || isChange(line) || (key === 'host' && recovery.test(line))) continue;
      const declaration = L.tbd.test(line) ? inlineText(line) : line;
      states.set(item, technologyChoice(item, declaration, key, section.title));
    }
  }
  const aiRows = sections.ai?.blocks || [];
  const models = aiRows.filter(item => states.get(item)?.isModel);
  if (models.length > 1 || (models.length && aiRows.some(item => none.test(paragraph(item))))) conflicts.add('ai');
  sections.modelEntry = models.length === 1 ? models[0] : null;
  const declarations = sections.host?.blocks.filter(item => states.get(item)?.hostDeclaration) || [];
  sections.hostEntry = declarations.length === 1 ? declarations[0] : null;
  return { sections, other, conflicts };
}

// The choice/reason form belongs to the plain technology declaration.
const declarationReason = /,\s+because(?=\s|$)|،\s*لأن(?:ه|ها|هم|هن|هما|كم|كن|كما|ك|ني|نا)?(?=\s|$)/iu;
const declaredServiceContract = /(?:^|[;؛])\s*(?:sends|يرسل)\s+.+[;؛]\s*(?:expects|ينتظر)\s+/iu;

function technologyChoice(item, line, key, title) {
  const pair = labelValue(line);
  const isModel = key === 'ai' && modelNames.includes(pair?.[0]);
  const declaredPending = pair && tbd.test(pair[0]);
  const text = isModel ? pair[1] : line;
  const reason = declarationReason.exec(text);
  let choice = reason ? text.slice(0, reason.index) : text;
  let why = reason ? text.slice(reason.index + 1).trimStart() : '';
  if (declaredPending || (pair && !isModel && ['ai', 'services'].includes(key))) {
    [choice, why] = pair;
  }
  const hostDeclaration = key === 'host' && Boolean(reason || tbd.test(choice));
  const question = tbd.test(choice) && labelValue(choice);
  const details = question ? question[1] : declaredPending ? pair[1] : isModel ? pair[0] : title;
  const boundary = decisionTrigger.exec(details);
  const pending = tbd.test(choice) && {
    what: boundary ? details.slice(0, boundary.index) : details.replace(/\.$/u, ''),
    when: boundary ? details.slice(boundary.index + boundary[0].length) : '',
    line: item.line, open: true,
  };
  const continuation = key === 'services' && declaredPending && boundary && {
    lead: why.slice(0, boundary.index + 1),
    condition: why.slice(boundary.index + 1 + boundary[1].length),
  };
  return { choice, why, pair, isModel, hasReason: Boolean(reason), hostDeclaration, pending, continuation };
}

function deployment(sections) {
  const state = sections.states.get(sections.hostEntry);
  return state && !state.pending && !none.test(state.choice) && clean(state.choice);
}

function modelPart(sections) {
  if (sections.conflicts?.has('ai')) return null;
  const state = sections.states.get(sections.modelEntry);
  if (!state || !state.choice || state.pending || none.test(state.choice)) return null;
  return { kind: 'ai', title: sections.ai.title, name: clean(state.choice) };
}

function systemModel(sections, ctx) {
  const { ar, docs } = ctx;
  const prd = docs.find(d => d.id === 'prd');
  const actors = prd?.sections.find(s => ["Who it's for", 'لمن'].includes(s.title));
  const people = prd ? actors?.blocks.map(paragraph)
    .filter(line => !isChange(line)).map(line => labelValue(line)?.[0]) : [ar ? 'الأشخاص' : 'People'];
  if (!people?.length || people.some(actor => !actor)) return null;

  if (['host', 'screen', 'brain', 'data', 'services'].some(key => sections.conflicts?.has(key))) return null;
  if (prd?.sections.filter(s => ["Who it's for", 'لمن'].includes(s.title)).length > 1) return null;
  const host = deployment(sections);
  if (!host) return null;
  const parts = [];
  for (const id of ['screen', 'brain', 'data']) {
    const section = sections[id];
    if (!section) continue;
    if (section.blocks.length !== 1) return null; // No unambiguous single component.
    const state = sections.states.get(section.blocks[0]);
    // The main line is the current choice; Changed lines under it are history text.
    if (state?.pending && hasHistory(section.blocks[0])) continue; // A TBD settled in place is closed.
    const name = state?.choice;
    if (state && none.test(name) && section.blocks[0].kids.length === 1) continue;
    if (!state || !name || state.pending || none.test(name) || !state.hasReason) return null;
    parts.push({ title: section.title, name: clean(name), kind: id });
  }
  if (!parts.length) return null;

  const services = [];
  let noOutsideService = false;
  for (const item of sections.services?.blocks || []) {
    const service = sections.states.get(item);
    if (!service?.pair) return null;
    const [declared, contract] = service.pair;
    if (!service.hasReason && !declaredServiceContract.test(contract)
        && !tbd.test(declared) && !none.test(declared)) return null;
    const name = clean(service.choice);
    if (none.test(name)) { noOutsideService = true; continue; }
    if (service.pending && hasHistory(item)) continue; // A TBD settled in place is closed.
    if (service.pending) {
      const question = clean(service.pending.what);
      if (providerTermsQuestion.test(question)) continue;
      services.push({ name: question, when: clean(service.pending.when), kind: 'pending' });
      continue;
    }
    services.push({ name, kind: 'service' });
  }
  if (noOutsideService && services.length) return null;
  return { people: people.map(clean), host, parts, services };
}

module.exports = { trdSections, headings, none, tbd, clean, paragraph, labelValue, deployment, modelPart, systemModel };
