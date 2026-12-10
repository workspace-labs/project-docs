# IT document

For a client project, write `docs/it.md` after the PRD is approved and before the TRD. It records
what the developer needs from the company's IT, which rules the project must follow and what is still
waiting. Ask the company's IT department. If the company has no IT department, the owner answers the
same applicable questions, with the shorter Login question below. For a personal project, skip this
document unless the person asks for it.

## Contents

Gather first · The questions · Make the form for IT · Where the answers go · The read-back · Print after approval · The document · In Arabic

## Gather first

- Read the approved `docs/prd.md` for the scope, people, devices, saved data, outside services and owner.
- Read a filled `docs/meeting-form.md` if present. Reuse its answer to “Which accounts and admin access will
  the builder need…” including who owns each account and who gives access. Never ask that question twice.
  Ask only for a missing detail, or track access that is agreed but has yet to arrive.
- Keep confirmed answers that apply. Ask only the unanswered lines the project needs. Omit whole groups
  that do not apply and omit individual unused lines from the groups you keep. A small project gets a short list.

## The questions

Start with **Tools allowed**, then go through the groups below in order. Ask up to three unanswered
questions at a time and use plain words. Ask for an answer people can give in one line. The products
named here are examples. The company's answers determine what is allowed.

### Tools allowed

Ask only about the computers and tools the developer needs. Record the waiting time for installing
tools in the single list under **Contact and requests**.

- What tools are already installed on those computers, such as Python, Node.js, Git or VS Code?
- Where is the approved software list?
- Can the developer add tools, and who approves that?
- Will the developer get admin rights on the computer?
- Can the developer reach the needed code hosts, package sites or AI tools from those computers?

### Contact and requests

Ask when someone at the company needs to provide or approve something. Keep **one list of waiting times** here.

- Who is our IT contact?
- Who approves each kind of request?
- How do we send a request, by email, ticket or form?
- Who is named as the business owner in IT's list of systems?
- How long does each needed request take, such as a tool install, server, firewall change, new name and address, or account?

### Browser

Ask only for a system people will open in a browser. Ask about managed staff browsers when staff in the PRD use them.

- Which browser and version will staff use, such as Edge, Chrome or both?
- Do they update automatically, or do some computers stay on an older version?
- Is Chrome allowed if the project needs it?

### Moving files

Ask only when the developer needs to bring files in or give the company files.

- May we use a personal USB drive, or does it have to be a company-approved one?
- How should we bring in code, installers or updates?
- How should we deliver the finished system and later updates?
- Are there file size or type limits, for example for `.exe` or `.zip`?

### Servers

Ask only when the system or its records need a server. Ask about copies, downtime and recovery only where they matter.

- Does IT provide the server?
- Who sets it up, and who keeps it updated?
- Can it run in the cloud, or must it use a company server?
- Must the data stay inside the country?
- Which operating system and ready-made server image may we use?
- What security software must stay on the server, and what might it stop the system from doing?
- Which copies do we need for building, testing and live use?
- Who may use the live copy?
- May real records be copied into a test copy?
- How soon must the system be back after a failure?
- How much saved work may be lost?
- When did someone last restore a backup on purpose to check it worked?
- If the server, network switch, network link or power fails, is there a spare or does the system stop?
- Is only one person able to run or fix this setup?

### Network and firewall

Ask only about the network paths the project will use.

- Which ports may be opened?
- May people reach it over the internet, or only the company network?
- Which offices must be able to reach it?
- Does the network open secure traffic to inspect it?
- Must traffic go through a proxy?
- Does the network close connections when they have been quiet for a while?
- What web name and network address will people use, and who creates each?
- Which outside addresses may the server itself call?

### Database

Ask only if the project uses a database. Ask about restoring copies under **Servers**.

- Which database and version may we use, such as Oracle, SQL Server or PostgreSQL?
- Does IT create the database, or does the developer?
- Who runs the database?
- Does the developer get read-only or full access?
- Can we have a separate test database with made-up records?

### Login

If the app has no staff logins or the company has no IT, ask only **“Will the app have its own accounts?”**
Otherwise ask only the lines that fit the staff sign-in setup.

- How do staff sign in today, such as with LDAP, Active Directory or Keycloak?
- Must this app use that sign-in, or may it have its own accounts?
- If it uses Keycloak, will IT register the app and give us its settings?
- If it uses LDAP, will IT give us a read-only service account, the server address and a secure connection?
- Which staff groups should get each role in the app?
- Can IT provide a test user for each role?
- Is two-step sign-in required?
- Does the directory create or remove accounts by itself, and how soon do those changes take effect?
- How and when is access closed when someone leaves?
- How long may someone stay signed in without doing anything?

### Certificate and HTTPS

Ask the connection questions only when the system uses a secure connection. Ask the stored-data
question if it saves data, separately from the connection questions.

- Does IT handle HTTPS at its front gate or does the system do it? Does IT require plain HTTP behind its gate?
- Who provides the certificate?
- When does the certificate expire, and who renews it?
- What is the oldest secure connection version the company still allows?
- Is stored data encrypted, including backups, and who may use the encryption keys?

### Working from outside the office

Ask only when the developer needs to work on company systems or computers.

- May the developer work from outside the office?
- If yes, how should they connect, for example through a VPN?
- If no, where will the developer sit?

### Before go-live

Ask only when the company will put the system into use.

- Is a security check required, who does it and how long does it take?
- Who signs the approval to go live?
- Are there fixed days or times for going live?

### After go-live

Ask only about access, support, updates and retirement the company will need.

- Does the developer keep full or limited access to the server and database, or does access end?
- If it ends, how can the developer get access back and how long does that take?
- Does a user's problem go to the helpdesk or straight to the developer?
- When are updates allowed?
- When the system is retired, who removes the system, its records and old backups?
- How long must the records be kept before they are deleted?

### Source code and deploy

Ask about source code only when the company has a say in where it is kept, who can use it or what it
receives. Ask about deployment only if the system will be deployed or updated. Ask the handover pack
question once here and reuse the answer in Handover.

- Does the company need the full source code, and who owns it?
- Does the company have a private Git server, such as its own GitLab?
- Must the code live there from day one, or move there at handover?
- Who gives the developer a Git account, and what may it do?
- May the code leave the company's server?
- Who puts a release live, and is it done through an automated pipeline or by hand?
- If there is a pipeline, who writes it?
- If a release goes wrong, who puts the last good version back?
- Has putting the last good version back been tried?
- What does IT need in **one handover pack** for go-live and with the code, including setup steps, what the system needs to run and how passwords will be handed over safely?

### Docker and containers

Ask only when the system could run in containers. Start with one yes/no question. Ask the rest only
if the answer is yes.

- Is Docker or another container system allowed and used?
- Will this system run straight on the server or in containers, and which system runs them, such as Docker, Kubernetes or OpenShift?
- Must the images come from a private registry, or may they be downloaded from the internet?
- Which starting images are approved?
- Who runs and updates the live containers?

### Secrets

Ask only when the system uses passwords or keys of its own. Record the rules and the roles involved.

- Where must the system's passwords and keys be kept?
- Does IT change them by hand, or are they changed automatically?
- Who tells the developer when they change?

### Watching the system

Ask only about the records and checks that matter once the system is running.

- Where do the records of what the system did go?
- How long are they kept?
- Who is told if the system goes down or those records stop arriving?
- Who watches how much free disk space is left?

### Other project needs

Use this heading only for the lines the PRD calls for. “None” is a valid answer to the question about accessibility rules.

- If it sends email, how can it send from a company address?
- If it sends text messages or takes payments, which provider is allowed and who owns its account?
- If it connects to other company systems, which ones can it reach, can the developer use test copies, and who is the contact?
- If it uses personal data, how long is it kept and who may see it?
- If it uses company-managed computers or phones, which Windows versions and phones must it work on?
- If it needs purchases, who pays for licences and servers, and how long does buying take?
- If the organisation sets accessibility rules for these screens, such as for a public service, which standard must it meet?
- If it is a government project using public cloud, which named government cloud approval does it need?

## Make the form for IT

After selecting the questions and before asking IT for answers, write the questions in a Draft
`docs/it.md` under their exact group headings. Put only the question inside the bold markers.
A Draft allows a question with no answer, written `- **<Question?>**`. Add any answers already
confirmed after their questions so IT can confirm or correct them. Keep guidance from this reference
out of the draft questions. Keep the tracking table header and leave its rows empty until there are
requests to record.

From the project folder run `node "<this skill's folder>/scripts/doc-page.js" docs/it.md --form`.
It makes `docs/it-form.html` from the questions in the draft, with an empty box for each unanswered
question. Follow [the print instructions](doc-page.md) and give the form to IT. Read back the replies
and record confirmed answers in `docs/it.md`. Follow the protection and approval rules for changes
to an existing approved document.

## Where the answers go

- **TRD.** Record the limits from Tools allowed, Browser, Database, Certificate and HTTPS, Docker and
  containers, and Servers before choosing technology. Use existing headings such as **Work rules**,
  **Where it lives** and **Rules it must follow**. Explain what any refusal rules out. Show the available
  choices within those limits. The person still chooses the technology. If an open answer affects the
  choice, keep it as a `TBD` before making that choice.
- **Plan.** Put the exact browsers and any versions IT names into the applicable test steps so they are
  used before handover.
- **Handover.** Reuse the source code, deployment, after-go-live and retirement answers, including what
  belongs in the handover pack.
- **Security.** Reuse the answers on secrets, watching the system, encryption and the security check in
  the matching lines. Write the storage and access rules for passwords and keys, and keep the values out
  of the documents and the tracking table.

## The read-back

Read back what IT will provide, what rules the project must follow, and what is refused or still open.
Name who supplies each missing answer and when it can be decided. Confirm the answer with IT, or the
owner when there is no IT, before writing the draft. Ask the person authorized to approve the document
to review it and use the normal stamp and approval rules.

> The front desk uses Edge and the site runs on the company's own server. IT opens the server account.
> IT refused computer admin rights and will install any extra tools itself. The text-message provider
> still needs IT's approval. Is that it?

## Print after approval

After approval, make `docs/it.html` from `docs/it.md` and offer a PDF of this version. Follow
[the print instructions](doc-page.md) to make the page and check the PDF before sharing it.

## The document

Use the exact headings below in this order. Keep only the applicable question headings and lines.
Write each question and its confirmed answer as one list item, or use
`- TBD: <what is open>. Decided when <what will decide it>.` for an unknown. For approved decisions,
follow the skill's locks and keep each dated `Changed` line below its question. For an approved `TBD`,
keep its line and add `  - Changed <date>: TBD → <the choice>, because <reason>.` beneath it. Raise the
version and return to Draft for approval when changing approved content. A Draft may leave a question
unanswered as `- **<Question?>**`. Use a confirmed answer or a `TBD` with its decision trigger when
preparing the document for approval.

Put the optional **At a glance** section immediately after the stamp. Start it with
`- Answered by: <name or role>`, then add up to four `- **<Short point>** <one sentence>.` lines.
Use the confirmed answers to summarize the limits that matter most and the count of open items.
Omit the section when there is no confirmed summary. The printed Answered by fact then shows `—`.

Put the **Request tracking** table last. Use one row per request, with the owner in **Who in IT** when
there is no IT department. Use `YYYY-MM-DD` for actual dates and `—` while a date is missing. The only
statuses are `waiting` for something still due, `received` once confirmed in hand and `refused` if IT
has said no. Use `—` in **Received on** for a refusal and record the reason under the matching question.
If an approved row changes, name the row in a dated `Changed` note after the whole table. If there were
no requests, keep the table header and write `No requests.` below it.

```markdown
# IT document: <Project name>
> v1 · Draft

## At a glance
- Answered by: <name or role>
- **<Short point>** <one sentence>.

## Tools allowed
- **<Question?>** <Answer.>

## Contact and requests
- **<Question?>** <Answer.>

## Browser
- **<Question?>** <Answer.>

## Moving files
- **<Question?>** <Answer.>

## Servers
- **<Question?>** <Answer.>

## Network and firewall
- **<Question?>** <Answer.>

## Database
- **<Question?>** <Answer.>

## Login
- **<Question?>** <Answer.>

## Certificate and HTTPS
- **<Question?>** <Answer.>

## Working from outside the office
- **<Question?>** <Answer.>

## Before go-live
- **<Question?>** <Answer.>

## After go-live
- **<Question?>** <Answer.>

## Source code and deploy
- **<Question?>** <Answer.>

## Docker and containers
- **<Question?>** <Answer.>

## Secrets
- **<Question?>** <Answer.>

## Watching the system
- **<Question?>** <Answer.>

## Other project needs
- **<Question?>** <Answer.>

## Request tracking

| What we need | Why | Who in IT | Asked on | Received on | Status |
|---|---|---|---|---|---|
| <Request> | <Reason> | <Name or role> | <Date> | <Date or —> | <Status> |
```

## In Arabic

اكتب الأسئلة والأجوبة بالعربية، واتبع ترتيب الأسئلة نفسه. ابدأ بالأدوات المسموح بها ثم جهة الاتصال والطلبات.
تجنّب وصل واو العطف باسم إنجليزي. أعد صياغة العبارة، مثل «Node.js مع Git».
استخدم ما أجابت عنه وثيقة المتطلبات المعتمدة ونموذج الاجتماع المعبّأ. لا تكرر سؤال «ما الحسابات وصلاحيات الإدارة التي
سيحتاج إليها منفّذ المشروع؟». اسأل تقنية المعلومات عمّا يخص المشروع فقط. إذا لم توجد إدارة لتقنية المعلومات، يجيب المالك.
إذا لم يكن للموظفين تسجيل دخول أو لم توجد إدارة لتقنية المعلومات، فالسؤال الوحيد في قسم تسجيل الدخول هو
«هل سيكون للتطبيق حساباته الخاصة؟».

بعد اختيار الأسئلة، اكتبها في مسودة `docs/it.md` قبل طلب الإجابات من تقنية المعلومات.
يجوز للمسودة أن تتضمن سؤالًا بلا إجابة بصيغة `- **<السؤال؟>**`. ضع نص السؤال وحده بين علامتَي الخط العريض.
اكتب بعد السؤال أي إجابة مؤكدة ليتمكن مسؤول تقنية المعلومات من تأكيدها أو تصحيحها.
أنشئ `docs/it-form.html` بالأمر المذكور في **Make the form for IT**، وقدّم النموذج إلى تقنية المعلومات.
راجع الإجابات مع من قدّمها ثم سجّل الإجابات المؤكدة في `docs/it.md`.

يأتي قسم **نظرة سريعة**، إن استُخدم، بعد سطر الإصدار مباشرةً. ابدأ بالسطر الثابت
`- أجاب عنه: <الاسم أو الوظيفة>`، ثم اكتب حتى أربع نقاط بصيغة `- **<نقطة مختصرة>** <جملة واحدة>.`.
لخّص أهم القيود وعدد المسائل المفتوحة من الإجابات المؤكدة. عند غياب القسم تظهر علامة `—` في خانة «أجاب عنه».

أبقِ العناوين العربية كما هي، واحذف ما لا ينطبق منها. استخدم الكلمات الثابتة الآتية.

| English | العربية |
|---|---|
| `> v1 · Draft` | `> الإصدار 1 · مسودة` |
| `> v2 · Approved <date> by <approver>` | `> الإصدار 2 · معتمد <التاريخ> من <المعتمِد>` |
| `- TBD: <what is open>. Decided when <…>.` | `- لم يُحسم بعد: <ما لم يُحسم>. يُحسم عندما <…>.` |
| `  - Changed <date>: <old> → <new>, because <reason>.` | `  - تغيّر في <التاريخ>: من <السابق> إلى <الجديد>، لأن <السبب>.` |
| `waiting` | `قيد الانتظار` |
| `received` | `تم الاستلام` |
| `refused` | `مرفوض` |
| `No requests.` | `لا توجد طلبات.` |

```markdown
# وثيقة تقنية المعلومات: <اسم المشروع>
> الإصدار 1 · مسودة

## نظرة سريعة
- أجاب عنه: <الاسم أو الوظيفة>
- **<نقطة مختصرة>** <جملة واحدة>.

## الأدوات المسموح بها
- **<السؤال؟>** <الإجابة.>

## جهة الاتصال والطلبات
- **<السؤال؟>** <الإجابة.>

## المتصفح
- **<السؤال؟>** <الإجابة.>

## نقل الملفات
- **<السؤال؟>** <الإجابة.>

## الخوادم
- **<السؤال؟>** <الإجابة.>

## الشبكة وجدار الحماية
- **<السؤال؟>** <الإجابة.>

## قاعدة البيانات
- **<السؤال؟>** <الإجابة.>

## تسجيل الدخول
- **<السؤال؟>** <الإجابة.>

## الشهادة والاتصال الآمن
- **<السؤال؟>** <الإجابة.>

## العمل من خارج المكتب
- **<السؤال؟>** <الإجابة.>

## قبل الإطلاق
- **<السؤال؟>** <الإجابة.>

## بعد الإطلاق
- **<السؤال؟>** <الإجابة.>

## الكود ونشر النظام
- **<السؤال؟>** <الإجابة.>

## دوكر والحاويات
- **<السؤال؟>** <الإجابة.>

## كلمات المرور والمفاتيح
- **<السؤال؟>** <الإجابة.>

## مراقبة النظام
- **<السؤال؟>** <الإجابة.>

## احتياجات أخرى للمشروع
- **<السؤال؟>** <الإجابة.>

## متابعة الطلبات

| ما نحتاجه | السبب | المسؤول في تقنية المعلومات | تاريخ الطلب | تاريخ الاستلام | الحالة |
|---|---|---|---|---|---|
| <الطلب> | <السبب> | <الاسم أو الوظيفة> | <التاريخ> | <التاريخ أو —> | <الحالة> |
```

### الأسئلة بالعربية

اختر من الأسئلة التالية ما يحتاجه المشروع. اتبع شروط الاختيار المذكورة تحت كل مجموعة في **The questions**.

#### الأدوات المسموح بها

- ما الأدوات المثبّتة على الحواسيب التي سيستخدمها المطوّر، مثل Python أو Node.js أو Git أو VS Code؟
- أين توجد قائمة البرامج المعتمدة؟
- هل يستطيع المطوّر تثبيت أدوات إضافية، ومن يوافق على ذلك؟
- هل يحصل المطوّر على صلاحيات إدارة الحاسوب؟
- هل يستطيع المطوّر الوصول من هذه الحواسيب إلى مواقع استضافة الكود ومستودعات الحزم وأدوات الذكاء الاصطناعي التي يحتاج إليها؟

#### جهة الاتصال والطلبات

- من جهة الاتصال لدينا في تقنية المعلومات؟
- من يوافق على كل نوع من الطلبات؟
- كيف نرسل الطلب، بالبريد الإلكتروني أم بتذكرة دعم أم عبر نموذج؟
- من هو المسؤول عن النظام في سجلّ تقنية المعلومات؟
- كم يستغرق تنفيذ كل طلب نحتاج إليه، مثل تثبيت أداة أو توفير خادم أو تعديل جدار الحماية أو إنشاء اسم وعنوان جديدين أو فتح حساب؟

#### المتصفح

- ما المتصفح والإصدار اللذان سيستخدمهما الموظفون، مثل Edge أو Chrome أو كليهما؟
- هل تتحدّث المتصفحات تلقائيًا أم تبقى بعض الحواسيب على إصدار أقدم؟
- هل يُسمح باستخدام Chrome إذا احتاج إليه المشروع؟

#### نقل الملفات

- هل يمكن استخدام وحدة تخزين USB شخصية أم يجب استخدام وحدة تعتمدها الشركة؟
- كيف ندخل الكود أو ملفات التثبيت أو التحديثات إلى الشركة؟
- كيف نسلّم النظام بعد اكتماله والتحديثات اللاحقة؟
- هل توجد قيود على حجم الملفات أو نوعها، مثل ملفات .exe أو .zip؟

#### الخوادم

- هل توفّر تقنية المعلومات الخادم؟
- من يُعدّ الخادم، ومن يتولّى تحديثه؟
- هل يمكن تشغيل النظام في السحابة أم يجب تشغيله على خادم الشركة؟
- هل يجب أن تبقى البيانات داخل البلد؟
- ما نظام التشغيل وصورة الخادم الجاهزة اللذان يُسمح باستخدامهما؟
- ما برامج الحماية التي يجب أن تبقى على الخادم، وما وظائف النظام التي قد تمنعها؟
- ما النسخ التي نحتاج إليها للتطوير والاختبار والاستخدام الفعلي؟
- من يُسمح له باستخدام نسخة التشغيل الفعلي؟
- هل يجوز نسخ السجلات الحقيقية إلى نسخة الاختبار؟
- ما أقصى مدة مقبولة لإعادة تشغيل النظام بعد تعطّله؟
- ما مقدار العمل المحفوظ الذي يمكن قبول فقده؟
- متى جرى آخر اختبار لاستعادة نسخة احتياطية للتأكد من نجاح الاستعادة؟
- إذا تعطل الخادم أو مبدّل الشبكة أو وصلة الشبكة أو انقطعت الكهرباء، فهل يتوفر بديل أم يتوقف النظام؟
- هل يعتمد تشغيل هذا النظام أو إصلاحه على شخص واحد؟

#### الشبكة وجدار الحماية

- ما المنافذ التي يُسمح بفتحها؟
- هل يمكن الوصول إلى النظام عبر الإنترنت أم من شبكة الشركة فقط؟
- من أي المكاتب يجب أن يكون الوصول إلى النظام ممكنًا؟
- هل تفكّ الشبكة تشفير الاتصالات الآمنة لفحصها؟
- هل يجب أن تمر الاتصالات عبر خادم وسيط؟
- هل تقطع الشبكة الاتصالات إذا بقيت دون نشاط مدةً معينة؟
- ما اسم الموقع وعنوان الشبكة اللذان سيستخدمهما الناس، ومن ينشئ كلًا منهما؟
- ما العناوين الخارجية التي يُسمح للخادم نفسه بالاتصال بها؟

#### قاعدة البيانات

- ما قاعدة البيانات والإصدار اللذان يُسمح باستخدامهما، مثل Oracle أو SQL Server أو PostgreSQL؟
- من ينشئ قاعدة البيانات، تقنية المعلومات أم المطوّر؟
- من يدير قاعدة البيانات؟
- هل يحصل المطوّر على صلاحية القراءة فقط أم على صلاحيات كاملة؟
- هل يمكن توفير قاعدة بيانات منفصلة للاختبار بسجلات وهمية؟

#### تسجيل الدخول

- كيف يسجّل الموظفون دخولهم حاليًا، مثل استخدام LDAP أو Active Directory أو Keycloak؟
- هل يجب أن يستخدم التطبيق طريقة الدخول نفسها أم يمكن أن يكون له حساباته الخاصة؟
- إذا استخدم التطبيق Keycloak، فهل تسجّله تقنية المعلومات وتزوّدنا بإعدادات الاتصال؟
- إذا استخدم التطبيق LDAP، فهل توفّر تقنية المعلومات حساب خدمة للقراءة فقط وعنوان الخادم واتصالًا آمنًا؟
- ما مجموعات الموظفين التي ينبغي أن تحصل على كل دور في التطبيق؟
- هل تستطيع تقنية المعلومات توفير حساب اختبار لكل دور؟
- هل يلزم تسجيل الدخول بخطوتين؟
- هل ينشئ دليل الحسابات الحسابات أو يحذفها تلقائيًا، وكم يستغرق تطبيق هذه التغييرات؟
- كيف يُلغى الوصول عند مغادرة أحد الموظفين، ومتى؟
- ما المدة المسموح بها لبقاء المستخدم مسجّل الدخول من دون نشاط؟

#### الشهادة والاتصال الآمن

- هل تدير تقنية المعلومات اتصال HTTPS عند بوابتها أم يديره النظام نفسه؟ وهل تشترط تقنية المعلومات استخدام HTTP غير المشفّر خلف البوابة؟
- من يوفّر الشهادة؟
- متى تنتهي صلاحية الشهادة، ومن يجدّدها؟
- ما أقدم إصدار من بروتوكول الاتصال الآمن تسمح به الشركة؟
- هل تُشفّر البيانات المحفوظة، بما فيها النسخ الاحتياطية، ومن يُسمح له باستخدام مفاتيح التشفير؟

#### العمل من خارج المكتب

- هل يُسمح للمطوّر بالعمل من خارج المكتب؟
- إذا سُمح له بذلك، فكيف يتّصل بأنظمة الشركة، مثل الاتصال عبر شبكة VPN؟
- إذا لم يُسمح له بذلك، فأين سيعمل داخل المكتب؟

#### قبل الإطلاق

- هل يلزم فحص أمني، ومن يجريه، وكم يستغرق؟
- من يوقّع الموافقة على الإطلاق؟
- هل توجد أيام أو أوقات محددة للإطلاق؟

#### بعد الإطلاق

- هل يحتفظ المطوّر بصلاحية وصول كاملة أو محدودة إلى الخادم وقاعدة البيانات أم ينتهي وصوله؟
- إذا انتهى وصول المطوّر، فكيف يستعيده وكم يستغرق ذلك؟
- هل يبلّغ المستخدم عن مشكلته إلى مكتب الدعم أم إلى المطوّر مباشرة؟
- متى يُسمح بإجراء التحديثات؟
- عند إيقاف النظام نهائيًا، من يزيل النظام وسجلاته ونسخه الاحتياطية القديمة؟
- كم يجب الاحتفاظ بالسجلات قبل حذفها؟

#### الكود ونشر النظام

- هل تحتاج الشركة إلى الكود المصدري الكامل، ومن يملكه؟
- هل لدى الشركة خادم Git خاص، مثل خادم GitLab تديره الشركة؟
- هل يجب حفظ الكود فيه من اليوم الأول أم يُنقل إليه عند التسليم؟
- من يمنح المطوّر حساب Git، وما الصلاحيات التي يتيحها هذا الحساب؟
- هل يُسمح بنقل الكود إلى خارج خادم الشركة؟
- من ينشر الإصدار للاستخدام الفعلي، وهل يتم النشر آليًا أم يدويًا؟
- إذا كان النشر آليًا، فمن يكتب خطواته الآلية؟
- إذا حدث خلل بعد نشر إصدار، فمن يعيد آخر إصدار سليم؟
- هل سبق اختبار إعادة آخر إصدار سليم؟
- ما الذي تحتاج إليه تقنية المعلومات في حزمة تسليم واحدة عند الإطلاق ومع الكود، بما يشمل خطوات الإعداد ومتطلبات التشغيل وطريقة تسليم كلمات المرور بأمان؟

#### دوكر والحاويات

- هل يُسمح باستخدام Docker أو نظام آخر للحاويات، وهل تستخدمه الشركة؟
- هل يعمل النظام على الخادم مباشرة أم داخل حاويات، وما النظام الذي يشغّلها، مثل Docker أو Kubernetes أو OpenShift؟
- هل يجب جلب صور الحاويات من سجلّ خاص أم يجوز تنزيلها من الإنترنت؟
- ما صور الحاويات الأساسية المعتمدة؟
- من يدير حاويات التشغيل الفعلي ويحدّثها؟

#### كلمات المرور والمفاتيح

- أين يجب حفظ كلمات مرور النظام ومفاتيحه؟
- هل تغيّرها تقنية المعلومات يدويًا أم تتغيّر تلقائيًا؟
- من يُبلغ المطوّر عند تغييرها؟

#### مراقبة النظام

- أين تُرسل سجلات نشاط النظام؟
- كم يُحتفظ بهذه السجلات؟
- من يُبلّغ إذا تعطل النظام أو توقّف وصول السجلات؟
- من يراقب المساحة المتبقية على القرص؟

#### احتياجات أخرى للمشروع

- إذا كان النظام يرسل بريدًا إلكترونيًا، فكيف يرسل من عنوان تابع للشركة؟
- إذا كان النظام يرسل رسائل نصية أو يقبل المدفوعات، فأي مزوّد يُسمح باستخدامه ومن يملك الحساب لديه؟
- إذا كان النظام يتصل بأنظمة أخرى في الشركة، فما الأنظمة المتاحة له، وهل يستطيع المطوّر استخدام نسخ اختبار منها، ومن جهة الاتصال؟
- إذا كان النظام يستخدم بيانات شخصية، فكم تُحفظ ومن يُسمح له بالاطلاع عليها؟
- إذا كان النظام يعمل على حواسيب أو هواتف تديرها الشركة، فما إصدارات Windows وطرازات الهواتف التي يجب دعمها؟
- إذا احتاج المشروع إلى مشتريات، فمن يدفع ثمن التراخيص والخوادم، وكم تستغرق عملية الشراء؟
- إذا كانت الجهة تفرض قواعد لإمكانية الوصول في هذه الواجهات، كما في بعض الخدمات العامة، فما معيار إمكانية الوصول الذي يجب الالتزام به؟
- إذا كان المشروع حكوميًا ويستخدم سحابة عامة، فما اسم الاعتماد الحكومي المطلوب لاستخدامها؟
