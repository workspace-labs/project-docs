'use strict';

const language = {
  en: {
    tbd: /^(?:\*\*)?TBD:\s*/, tbdWord: 'TBD',
    stamp: /^v[1-9]\d* · (?:Draft|Approved \d{4}-\d{2}-\d{2}(?: by \S.*)?)$/,
  },
  ar: {
    tbd: /^(?:\*\*)?لم يُحسم بعد:\s*/, tbdWord: 'لم يُحسم بعد',
    stamp: /^الإصدار [1-9]\d* · (?:مسودة|معتمد \d{4}-\d{2}-\d{2}(?: من \S.*)?)$/,
  },
};

const decisionTrigger = /\.(\s+)(?:Decided when|يُحسم عندما)\s+/u;
// Security may append a source citation to the TRD's terms question.
const providerTermsQuestion = /^(?:what .+ may keep or train on|ما يحق ل.+ الاحتفاظ به أو التدريب عليه)(?=$|[\s\p{P}])/iu;
const additionalRate = /^[,،]?\s*(?:plus|إضافةً? إلى)\s*(?:about|نحو)?$/iu;

// Data relationships have their own source and display words.
const relationship = {
  fields: /^`?(\w+)\.(\w+)`?\s*(→|←|references|يشير إلى)\s*`?(\w+)\.(\w+)`?\.?$/iu,
  phrases: [
    /^Each (.+?) (?:belongs to|points at) (.+)$/iu,
    /^كل (.+?) يخص (.+)$/u,
    /^يشير كل (.+?) إلى (.+)$/u,
  ],
  arrow: ' → ',
  references: { en: ' references ', ar: ' يشير إلى ' },
  caption: { en: 'Field → referenced field', ar: 'من الحقل إلى الحقل المُشار إليه' },
};

// The Arabic developer page labels its fixed headings in English, like an engineering sheet;
// the text under them stays Arabic.
const englishHeading = {
  'قواعد العمل': 'Work rules', 'الواجهة': 'Screen', 'الخادم': 'Brain', 'تخزين البيانات': 'Data storage',
  'أين يعمل': 'Where it lives', 'الخدمات الخارجية': 'Outside services', 'جزء الذكاء الاصطناعي': 'AI part',
  'تكلفة التشغيل': 'Running cost', 'القواعد التي يلتزم بها': 'Rules it must follow', 'طريقة كتابة الكود': 'How the code is written',
  'الإحساس': 'The feel', 'الألوان': 'Colors', 'الخطوط': 'Fonts', 'الأشكال والمسافات': 'Shapes and spacing',
  'العناصر': 'Pieces', 'قواعد لا بد منها': 'Must-have rules', 'القيم الجاهزة': 'Ready values',
  'ما يحفظه': 'What it saves', 'الجداول': 'Sheets', 'كيف ترتبط الجداول': 'How the sheets link', 'الكود الجاهز': 'Ready block',
  'من يستطيع الدخول': 'Who can get in', 'كيف يُحمى': "How it's protected", 'الأسرار': 'Secrets',
  'البيانات الشخصية': 'Personal data', 'إذا حدث خطأ': 'If something goes wrong',
};
const headingLabel = title => englishHeading[title] || title;

module.exports = { headingLabel, language, decisionTrigger, providerTermsQuestion, additionalRate, relationship };
