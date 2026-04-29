# دليل GitHub Actions و Testing و CI/CD في هذا المشروع

## الهدف

هذا الملف يشرح لك عملياً كيف تتعلّم:

- `Unit Testing`
- `Integration Testing`
- `E2E Testing` كزيادة مفيدة
- `GitHub Actions`
- `CI/CD`

وكل ذلك من نفس مشروع `hands-on-everything-nest-js` بدون شرح نظري منفصل عن الكود.

---

## أولاً: ما معنى CI و CD؟

### ما هو `CI`؟

`CI` = `Continuous Integration`

يعني: كل مرة تعمل `push` أو تفتح `Pull Request`، GitHub يشغّل pipeline تلقائياً ليتأكد أن المشروع ما زال:

- `build` يمر
- `lint` يمر
- `tests` تمر

الهدف من `CI` هو اكتشاف المشاكل مبكراً قبل الدمج.

### ما هو `CD`؟

`CD` له معنيان شائعان:

- `Continuous Delivery`
- `Continuous Deployment`

في هذا المشروع الحالي، الـ `CD` الموجود في الملف هو `Continuous Delivery` بشكل مبسّط:

- بعد نجاح `CI`
- يتم تجهيز `build artifact`
- ويمكنك لاحقاً استخدام هذا الـ artifact للنشر

هذا ليس `deployment` حقيقياً إلى سيرفر أو منصة مثل `Render` أو `Railway` أو `AWS` بعد، لأن المشروع لا يملك target نشر محدداً داخل الطلب الحالي.

---

## ثانياً: أنواع الاختبارات في هذا المشروع

## 1) `Unit Test`

الـ `Unit Test` يختبر جزءاً صغيراً جداً من المنطق بمعزل عن بقية النظام.

في هذا المشروع الأمثلة الواضحة هي:

- `src/auth/auth.service.spec.ts`
- `src/articles/articles.service.spec.ts`
- `src/admin/admin.service.spec.ts`
- `src/users/users.service.spec.ts`

### ماذا يختبر؟

مثلاً في `src/admin/admin.service.spec.ts`:

- هل `listUsers` تبني `filters` و `pagination` بشكل صحيح؟
- هل `toggleUserBlock` يغيّر `isBlocked` ويصفر `refreshToken` ويزيد `sessionVersion`؟
- هل `createAdmin` ينشئ `ADMIN` مع `hashed password`؟

### لماذا هذا `Unit Test`؟

لأنه لا يشغّل HTTP server حقيقي، ولا يمر عبر controller حقيقي، ولا يتصل بقاعدة بيانات حقيقية.

هو يختبر `service logic` فقط باستخدام `mock PrismaService`.

---

## 2) `Integration Test`

الـ `Integration Test` يختبر تعاون أكثر من جزء معاً.

في هذا المشروع أضفنا مثالاً واضحاً هنا:

- `test/admin-users.integration-spec.ts`

### ماذا يختبر هذا المثال؟

هذا الاختبار يمر عبر:

- `HTTP request`
- `AdminController`
- `DTO validation`
- `class-transformer`
- `ValidationPipe`
- `HttpExceptionFilter`

ثم يصل إلى `AdminService` بشكل `mock`.

### ما الذي تتعلّمه من هذا الاختبار؟

هذا المثال يريك الفرق الحقيقي بين `unit` و `integration`:

- في `unit test` كنت تختبر `service` مباشرة
- هنا أنت تختبر تفاعل `controller + validation + request pipeline`

### الأشياء التي يغطيها المثال

#### `GET /api/admin/users`

الاختبار يثبت أن query params مثل:

- `page=2`
- `limit=10`
- `isVerified=true`
- `isBlocked=false`
- `search=  ava stone  `

تتحول قبل وصولها إلى الـ service إلى:

- `page: 2`
- `limit: 10`
- `isVerified: true`
- `isBlocked: false`
- `search: "ava stone"`

#### `POST /api/admin/users/create-admin`

الاختبار يثبت أن body transforms تعمل أيضاً:

- `email` يتحول إلى lowercase
- `firstName` و `lastName` يتم `trim`

ويثبت أيضاً أن الطلب غير الصحيح يفشل قبل أن يصل إلى `service`.

هذا مهم جداً لأنك هنا تتعلم أن `validation` ليست مجرد decorator شكلي، بل جزء من contract الفعلي.

---

## 3) `E2E Test`

رغم أنك طلبت أساساً `unit` و `integration`، المشروع فيه مثال `E2E` بسيط ومفيد:

- `test/app.e2e-spec.ts`

### ماذا يفعل؟

يشغّل `AppModule` ويضرب:

- `GET /health`

ثم يتأكد أن الرد:

```json
{ "ok": true }
```

### لماذا هذا `E2E`؟

لأنه يختبر التطبيق كمسار كامل أكثر من كونه اختبار service أو controller فقط.

حالياً هو مثال بسيط، لكنه جيد كبداية قبل أن تبني `E2E` أكبر لاحقاً مثل:

- `signup`
- `signin`
- `refresh token`
- `create article`

---

## ثالثاً: Scripts التي ستستخدمها

تم ضبط السكربتات التالية في `package.json`:

```json
{
  "lint": "eslint \"{src,apps,libs,test}/**/*.ts\" --fix",
  "lint:check": "eslint \"{src,apps,libs,test}/**/*.ts\"",
  "test:unit": "jest --runInBand",
  "test:integration": "jest --config ./test/jest-integration.json --runInBand",
  "test:e2e": "jest --config ./test/jest-e2e.json"
}
```

### لماذا أضفنا `lint:check`؟

لأن `lint` الحالي عندك يعمل `--fix`، وهذا مناسب محلياً، لكنه ليس الخيار الأفضل داخل `CI`.

في `GitHub Actions` نريد فحصاً فقط، لا نريد أن يقوم الـ runner بتعديل الملفات.

---

## رابعاً: كيف تشغّل كل شيء محلياً؟

### 1) شغّل `lint check` بشكل اختياري

```bash
npm run lint:check
```

مهم: في هذا الـ repo بالتحديد يوجد حالياً `pre-existing prettier drift` في ملفات متعددة خارج نطاق هذه المهمة، لذلك `lint:check` مفيد للتعلّم المحلي، لكنه غير مفعّل كخطوة gating داخل الـ workflow الحالي حتى لا يتحول هذا الدليل إلى refactor formatting واسع.

### 2) شغّل `build`

```bash
npm run build
```

### 3) شغّل `unit tests`

```bash
npm run test:unit
```

### 4) شغّل `integration tests`

```bash
npm run test:integration
```

### 5) شغّل `e2e tests`

```bash
npm run test:e2e
```

### الترتيب المقترح قبل أي `push`

```bash
npm run build
npm run test:unit
npm run test:integration
npm run test:e2e
```

---

## خامساً: ملف GitHub Actions الذي أضفناه

المسار:

- `.github/workflows/ci-cd.yml`

### ماذا يفعل هذا الـ workflow؟

عند:

- `push` على `main` أو `master`
- أي `pull_request`
- أو تشغيل يدوي عبر `workflow_dispatch`

سيقوم بما يلي:

1. `checkout`
2. `setup-node`
3. `npm ci`
4. `npx prisma generate`
5. `npm run build`
6. `npm run test:unit`
7. `npm run test:integration`
8. `npm run test:e2e`

ثم في job منفصل اسمه `Delivery Artifact`:

- يعيد بناء المشروع
- ويرفع `dist` وملفات مهمة كـ `artifact`

### لماذا فصلنا `CI` عن `Delivery Artifact`؟

حتى ترى الفرق العملي:

- Job أول: يتحقق من الجودة والصحة
- Job ثانٍ: يجهز ناتجاً يمكن تسليمه أو نشره لاحقاً

هذا فصل مفيد جداً لفهم `CI/CD`.

### لماذا لم نضع `lint:check` داخل الـ workflow؟

لأن هذا الـ repo يملك حالياً مشاكل `Prettier`/formatting موجودة مسبقاً في ملفات كثيرة غير مرتبطة بهذا التمرين.

لو أضفنا `lint` كخطوة failing الآن، سيفشل الـ pipeline لأسباب style debt قديمة بدلاً من أن يعلّمك تدفق `build + tests + artifact`.

بعد أن تنظف formatting على مستوى المستودع، يمكنك إضافة هذه الخطوة بسهولة:

```yaml
- name: Run lint checks
  run: npm run lint:check
```

---

## سادساً: لماذا لم نستخدم قاعدة بيانات حقيقية داخل الـ workflow؟

لأن الأمثلة الحالية في هذا المشروع لا تحتاج `real database` لكي تتعلم الفكرة الأساسية.

ما يحدث الآن:

- `unit tests` تستخدم `mocks`
- `integration test` الجديد يستخدم `mock service`
- `e2e test` الحالي يعمل `override` لـ `PrismaService`

### ما الفائدة من هذا الأسلوب؟

- أسرع
- أسهل للفهم
- أقل flaky
- مناسب جداً كبداية تعلّم

---

## سابعاً: متى تحتاج `Postgres service` داخل GitHub Actions؟

عندما تريد `integration` أو `e2e` حقيقيين مع database فعلية.

مثلاً لاحقاً إذا أردت اختبار:

- `signup` مع حفظ user فعلاً
- `signin` مع قراءة من DB
- `articles` مع records حقيقية

هنا تضيف في `workflow`:

- `services.postgres`
- ثم تشغّل `prisma migrate deploy`
- وربما `prisma db seed`

### الشكل العام لاحقاً

```yaml
services:
  postgres:
    image: postgres:16
    env:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: stellora_test
    ports:
      - 5432:5432
```

ثم:

```yaml
- run: npx prisma migrate deploy
```

لكن هذه مرحلة لاحقة. الآن نحن نتعلم `testing pyramid` و `GitHub Actions` بشكل مرتب أولاً.

---

## ثامناً: كيف تفعّل هذا فعلياً على GitHub خطوة بخطوة؟

## Step 1

أنشئ branch جديداً محلياً:

```bash
git checkout -b chore/add-ci-learning-workflow
```

## Step 2

راجع محلياً:

```bash
npm run build
npm run test:unit
npm run test:integration
npm run test:e2e
```

## Step 3

اعمل commit:

```bash
git add .
git commit -m "Add testing examples and CI/CD workflow"
```

## Step 4

اعمل push:

```bash
git push -u origin chore/add-ci-learning-workflow
```

## Step 5

افتح `Pull Request` على GitHub.

## Step 6

ادخل إلى تبويب `Actions`.

هناك سترى workflow باسم:

- `CI-CD`

## Step 7

افتح job `Lint Build Tests` وراقب كل step:

- هل `npm ci` نجح؟
- هل `build` نجح؟
- هل `unit / integration / e2e` نجحت؟

## Step 8

إذا نجحت، افتح job:

- `Delivery Artifact`

ثم راقب الـ artifact الذي تم رفعه.

هذا هو الجزء الذي يشرح لك `delivery` عملياً.

---

## تاسعاً: كيف تقرأ فشل GitHub Actions؟

إذا فشل `Run unit tests`:

- راجع ملفات `*.spec.ts` داخل `src/`

إذا فشل `Run integration tests`:

- راجع `test/admin-users.integration-spec.ts`
- راجع `DTO validation`
- راجع `controller route`

إذا فشل `Run e2e tests`:

- راجع `test/app.e2e-spec.ts`
- راجع أي env vars مطلوبة من `AppModule`

إذا فشل `Build application`:

- المشكلة غالباً TypeScript أو imports أو DTO/contracts

---

## عاشراً: ماذا تعلّمت من الأمثلة الحالية؟

### من `Unit Test`

تعلمت كيف تختبر business logic فقط.

### من `Integration Test`

تعلمت كيف تختبر:

- `request`
- `controller`
- `DTO`
- `transform`
- `validation`
- `exception filter`

### من `E2E Test`

تعلمت كيف تختبر endpoint حقيقي على application level.

### من `GitHub Actions`

تعلمت كيف تجعل GitHub ينفّذ نفس الخطوات تلقائياً بدل الاعتماد على التشغيل اليدوي فقط.

---

## الحادي عشر: الخطوة التعليمية التالية المقترحة

بعد أن تفهم هذا الملف جيداً، الخطوة التالية الأفضل هي:

1. تحويل `test/app.e2e-spec.ts` من health check بسيط إلى `auth e2e flow`
2. إضافة `Postgres service` داخل `GitHub Actions`
3. تشغيل `prisma migrate deploy` في الـ pipeline
4. إضافة `coverage` report ورفعه كـ artifact

---

## ملخص سريع جداً

- `Unit Test` = اختبار منطق جزء صغير مع `mocks`
- `Integration Test` = اختبار تعاون عدة أجزاء معاً
- `E2E Test` = اختبار endpoint أو flow قريب من التطبيق الحقيقي
- `CI` = تشغيل checks تلقائياً عند `push` و `PR`
- `CD` الحالي هنا = تجهيز `artifact` بعد نجاح `CI`
- `real deployment` يحتاج target نشر و secrets وخطوات إضافية
