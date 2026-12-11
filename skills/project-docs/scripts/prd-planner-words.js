'use strict';

// Only these headings and labels select a treatment. Client prose never selects one.
const en = {
  lead: 'What it is', picture: 'The picture', why: 'Why', who: "Who it's for",
  today: 'How it works today', after: 'How it will work', decides: 'Who decides',
  must: 'What it must do', excluded: 'What it will NOT do', later: 'Later',
  risks: 'Assumptions and risks', proof: 'How we know it worked', terms: 'Dates and budget',
  product: 'Product', outside: 'Outside', waiting: 'Outside, waiting',
  document: 'Product requirements', beforeAfter: 'Before and after', evidence: 'The proof',
  dates: 'Dates', budget: 'Budget', fixed: 'fixed', movable: 'can move', fixedTag: 'Fixed', moveTag: 'Can move',
  check: 'Check:', checkTitle: 'How we check it', mustChip: 'Must', waitTag: 'Waits for approval',
  version: 'Version', date: 'Date', approval: 'Approval', approved: 'Approved',
  months: 'January February March April May June July August September October November December'.split(' '),
  people: ['Owner', 'Approves the scope', 'Approves the prototype', 'Accepts it (UAT)', 'Others to involve'],
  riskLabels: ['Assumption', 'Risk'],
};
const ar = {
  lead: 'ما هو', picture: 'الصورة', why: 'لماذا', who: 'لمن',
  today: 'كيف يسير العمل اليوم', after: 'كيف سيسير العمل معه', decides: 'من يقرر',
  must: 'ما يجب أن يفعله', excluded: 'ما لن يفعله', later: 'لاحقًا',
  risks: 'الافتراضات والمخاطر', proof: 'كيف نعرف أنه نجح', terms: 'المواعيد والميزانية',
  product: 'المنتج', outside: 'خدمة خارجية', waiting: 'خدمة خارجية، بانتظار الموافقة',
  document: 'متطلبات المنتج', beforeAfter: 'قبل وبعد', evidence: 'الدليل',
  dates: 'المواعيد', budget: 'الميزانية', fixed: 'ثابت', movable: 'قابل للتغيير', fixedTag: 'ثابت', moveTag: 'قابل للتغيير',
  check: 'الفحص:', checkTitle: 'كيف نفحصه', mustChip: 'متطلب', waitTag: 'ينتظر الموافقة',
  version: 'الإصدار', date: 'التاريخ', approval: 'الاعتماد', approved: 'معتمد',
  months: 'يناير فبراير مارس أبريل مايو يونيو يوليو أغسطس سبتمبر أكتوبر نوفمبر ديسمبر'.split(' '),
  people: ['المالك', 'يعتمد النطاق', 'يعتمد النموذج الأولي', 'يقبله (اختبار القبول UAT)', 'جهات أخرى'],
  riskLabels: ['افتراض', 'خطر'],
};

const developmentMarks = {
  'works today': 'Works today',
  changes: 'Changes',
  'found in code': 'Found in code, not confirmed',
  'يعمل اليوم': 'يعمل اليوم',
  'يتغير': 'يتغير',
};

module.exports = { en, ar, developmentMarks };
