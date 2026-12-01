# Data: what it saves

Only when the project saves something. It maps every "sheet" (users, orders, messages…), what each
column holds, how the sheets link, and **where personal and secret data lives**, so it gets protected.
It is written as plain tables a non-developer can read, then one ready block for the AI.

## Contents

The first question · Gather first · The questions · The read-back · The document · In Arabic

## The first question

**"Does this project save anything?"** (accounts, orders, messages, settings, files…). Skip it when the
PRD already answers it (a "must do" line that keeps orders means yes).

- **No** → write no data document. Tell the person, and go on to Security (which then says "saves nothing").
- **Yes** → go on.

## Gather first

- The approved PRD: each "must do" line hints at what is saved ("book a visit" → visits, patients).
- The TRD's **Data storage** choice: it decides the ready block. If it is `TBD`, the ready block waits.
- Tables, models or migrations already in the code: offer them as `(found in code)`.

## The questions

**Round 1: the sheets.** Propose them from the PRD and let the person shape the list:
"I see 4 sheets: Patients · Doctors · Visits · Staff. Keep them, add one, remove one, or rename?"

**Then the sheets, 2 or 3 a round, one question each.** For each sheet, show your proposal as a small
table and ask the person to confirm or change it: what one row is, the columns, the marks, who can see it
(when that differs by column, say which columns each audience sees), which columns are required or unique,
how long a row is kept, and how a personal row is removed. Keep this in the same proposal, not a new round. For example:

> **Orders** (one row = one order): customer name 🔒, phone 🔒, items, pickup day. Only you see it; kept until
> the Saturday after pickup. Right, or change something?

- **Columns:** propose them from the PRD. Each one must serve a "must do" line, so never add one "just in
  case". A column the client named in the meeting counts when you can say which line uses it; otherwise
  ask. Then walk each "must do" line and check it has every column it needs (a total per item needs a
  price, if the PRD shows money). A minimal audit sheet can instead serve the agreed Security rule;
  do not add one for a project that does not need it.
- **Required and unique:** propose which columns must be present (including generated IDs) and which
  cannot repeat. Name the columns in backticks; say **None** when no uniqueness beyond the ID applies.
  State a combined or conditional uniqueness rule plainly, such as one non-cancelled visit per doctor
  and start time. The ready block must implement these same constraints, not silently choose them.
- **Removal:** for a sheet with personal or secret data, say who may remove a row, how the request or
  expiry is handled, and what happens to linked rows. An agreed retention period needs a removal route,
  not just a date. Audit IDs are personal too; include their visibility, retention and removal without
  copying the records they describe. Keep these facts with each sheet; reuse the agreed answers.
- **Marks:** point out every column that is 🔒 **personal** (a name, a phone number, an email, an ID number,
  a birth date, a location, health or money details, or a link to one person such as `patient_id`) or
  🔐 **secret** (a password, a sign-in code, a key, a token). A name is personal even when it is shown to
  everyone on purpose (a doctor's name on the booking page): the mark says it identifies someone, and
  "who can see it" says who may.
- **How long it's kept:** for a sheet with nothing personal in it (a menu), propose "as long as the project
  runs". If the person doesn't know, write `TBD` and Security will carry it.
- **Old records:** when the meeting form says records move in from paper or an old system, ask where
  from, how many, and who checks them after the move. Write it under **How long it's kept**, or `TBD`.
- **If this copy is lost:** when the saved records cannot easily be typed in again (a thousand paper
  records that take weeks to retype cannot), ask once where a copy
  someone can read is, and how much of the latest work may be lost. Reuse a filled meeting form's answer.
  The person decides: never assume a backup exists. Keep this line with whatever is confirmed. For anything
  still open, write `open: see the TBD below` in its place and add right under it one
  `- TBD: how the saved records are recovered. Decided when <…>.` Settle it with a `Changed` line. Until then,
  every Plan step that entrusts real records to the product waits for that exact name. When they can easily be
  typed in again, write `None: it can easily be typed in again`.
- **Linked rows:** when a sheet points at another (`book_id`), ask what happens to its rows when the row they
  point at is removed: they go with it, or they stay. Write the answer under **How the sheets link**.

Secrets are never saved as they are: a password or a sign-in code is saved only as a scrambled copy (a hash)
that cannot be turned back. Say this plainly when you mark a 🔐 column.

## The read-back

> It saves 4 sheets. Patients (name and phone, both personal), Doctors, Visits (who, which doctor, when),
> Staff (from the clinic's Microsoft login). Front desk sees everything; a patient sees only their own
> visits. Visits are kept two years. Is that it?

## The document

Write exactly these headings, in this order. Under **Sheets**, give each sheet its own `###` heading with its
name in the code in brackets (`### Orders (orders)`), its table and its lines. In the table, the **Mark** column holds `🔒 personal`, `🔐 secret` or `–`.

When the person changes an approved choice, put the current value on its main line or table row. Keep any fixed label.
For a list or labelled line, put the dated `Changed` line underneath. For a table, leave one blank line after
the whole table and add the notes there as top-level list items in date order. Never put them between rows.
Name the row in the old value. The **Ready block** follows its own rule below.

`- Changed 2026-12-01: status booked or cancelled → booked, moved or cancelled, because patients can move a visit.`

`- تغيّر في 2026-12-01: من status محجوز أو ملغى إلى محجوز أو مؤجّل أو ملغى، لأن المريض يستطيع تأجيل موعده.`

````markdown
# Data: <Project name>
> v1 · Draft

## What it saves
<One or two sentences, then the sheets in one line.>
- **If this copy is lost:** <where a copy someone can read is, and how much of the latest work may be lost / None: it can easily be typed in again>

## Sheets

### <Sheet name> (<code name>)
One row is <…>.

| Column | Holds | Example | Mark |
|---|---|---|---|
| <name> | <what it holds> | <a made-up example> | <🔒 personal / 🔐 secret / –> |

- **Who can see it:** <…>
- **How long it's kept:** <…>
- **Required:** <column names in backticks, including generated IDs>
- **Unique:** <individual column names, or None beyond the ID; describe combined rules separately>
- **Removal:** <who removes personal rows and how, including expiry and linked rows; None with a reason when not applicable>

## How the sheets link
- <Each Visit belongs to one Patient and one Doctor.>

## Ready block
<For the database the TRD locked: the tables as code, in one code block.
If the TRD's data storage is still TBD, write only:
"Waits: the TRD's data storage is still TBD.">
````

When an approved database choice changes or reopens, preserve the exact superseded generated ready block
in a collapsed `<details data-project-docs-history>` record at the end of **How the sheets link**, outside
the active **Ready block**.
Label it as historical, with the superseding date and "do not build from this" (translate the label in an
Arabic document), and add a dated `Changed` line saying why it was superseded. The active **Ready block**
holds only the current code, or exactly the waiting sentence above while storage is TBD. Raise the
version and return to Draft. Keep the sheets, columns, marks and links unless the decision affects them.

Examples in the tables are always made up: never a real person's name, phone number or email.

## In Arabic

When the person asks for Arabic, write the same document in Arabic with these headings and fixed words.
Table and column names stay in English, as they will be in the code: put the table's code name in brackets
after its Arabic name.

ضمن اقتراح الجدول نفسه، اذكر الأعمدة المطلوبة والفريدة بأسمائها بين علامتي backtick، وكيف يُحذف الصف
الشخصي أو السري: من يحق له حذفه، وكيف يُنفّذ الطلب أو انتهاء مدة الحفظ، ومصير الصفوف المرتبطة.
اذكر القيد المركّب أو المشروط بوضوح، وطبّق القيود نفسها في الكود الجاهز. جدول التدقيق الصغير لا يُضاف
إلا لقاعدة أمان متفق عليها؛ معرّفاته الشخصية لها رؤية ومدة حفظ وطريقة حذف أيضًا. لا تضف جولة أسئلة.

**إذا ضاعت هذه النسخة:** عندما لا يمكن إدخال السجلات المحفوظة من جديد بسهولة (ألف سجل ورقي تحتاج إعادة كتابته أسابيع لا يُعد سهلًا)، اسأل مرة واحدة: أين توجد نسخة
يستطيع أحد قراءتها، وكم من آخر العمل قد يضيع؟ أعد استخدام جواب نموذج الاجتماع المعبّأ. الشخص هو من يقرر، ولا
تفترض وجود نسخة احتياطية. أبقِ هذا السطر بما تأكّد منه. وما بقي مفتوحًا فاكتب مكانه «مفتوح: انظر ما لم يُحسم أدناه»،
وأضف تحته مباشرة `- لم يُحسم بعد: كيف تُستعاد السجلات المحفوظة. يُحسم عندما <…>.` ويُحسم بسطر «تغيّر في». وحتى
ذلك تنتظر بهذا الاسم نفسه كل خطوة في الخطة تعتمد على المنتج لحفظ سجلات حقيقية. وإن سهُل إدخالها من جديد فاكتب
«لا شيء: يمكن إدخالها من جديد بسهولة».

| English | Arabic |
|---|---|
| `🔒 personal` | `🔒 شخصي` |
| `🔐 secret` | `🔐 سري` |
| `Waits: the TRD's data storage is still TBD.` | `ينتظر: تخزين البيانات في TRD لم يُحسم بعد.` |

````markdown
# البيانات: <اسم المشروع>
> الإصدار 1 · مسودة

## ما يحفظه
<جملة أو جملتان، ثم الجداول في سطر واحد.>
- **إذا ضاعت هذه النسخة:** <أين توجد نسخة يستطيع أحد قراءتها، وكم من آخر العمل قد يضيع / لا شيء: يمكن إدخالها من جديد بسهولة>

## الجداول

### <اسم الجدول> (<اسمه في الكود>)
الصف الواحد هو <…>.

| العمود | يحمل | مثال | العلامة |
|---|---|---|---|
| <name> | <ما يحمله> | <مثال مختلَق> | <🔒 شخصي / 🔐 سري / –> |

- **من يستطيع رؤيته:** <…>
- **مدة الاحتفاظ به:** <…>
- **مطلوب:** <أسماء الأعمدة بين علامتي backtick، بما فيها المعرّف المولّد>
- **فريد:** <أسماء الأعمدة المنفردة، أو لا شيء عدا المعرّف؛ اشرح القيود المركّبة منفصلة>
- **الحذف:** <من يحذف الصفوف الشخصية وكيف، بما في ذلك انتهاء المدة والصفوف المرتبطة؛ لا ينطبق مع السبب عند عدم الحاجة>

## كيف ترتبط الجداول
- <كل موعد يخص مريضًا واحدًا وطبيبًا واحدًا.>

## الكود الجاهز
<الجداول بلغة قاعدة البيانات التي حسمها TRD، في كتلة كود واحدة،
أو فقط: «ينتظر: تخزين البيانات في TRD لم يُحسم بعد.»>
````
