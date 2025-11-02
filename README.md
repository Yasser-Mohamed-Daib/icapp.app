# نظام السلامة المهنية - أمريكانا HSE

نظام شامل لإدارة الصحة والسلامة المهنية مبني من الصفر بتصميم حديث ومتجاوب.

## ✨ المميزات

- 🎨 **تصميم حديث وجذاب** - واجهة مستخدم عصرية مع Tailwind CSS و Font Awesome
- 📱 **متجاوب بالكامل** - يعمل على جميع الأجهزة والشاشات
- 🔐 **نظام مصادقة آمن** - تسجيل دخول مع حفظ الجلسة
- 📊 **لوحة تحكم شاملة** - مؤشرات أداء وإحصائيات فورية
- 🔄 **ربط Google** - دعم Google Apps Script و Google Sheets
- ⚡ **أداء عالي** - كود محسّن ومنظم

## 🚀 البداية السريعة

### 1. فتح التطبيق

افتح ملف `index.html` في المتصفح مباشرة.

### 2. تسجيل الدخول

**المستخدمين الافتراضيين:**

- **المدير:**
  - البريد: `admin@americana.com`
  - كلمة المرور: `admin123`

- **مسؤول السلامة:**
  - البريد: `safety@americana.com`
  - كلمة المرور: `safety123`

## 📁 هيكل الملفات

```
📦 New folder/
├── 📄 index.html          # الصفحة الرئيسية
├── 🎨 styles.css          # الأنماط والتنسيق
├── ⚙️ app.js              # الوظائف والمنطق
├── 📜 google-apps-script.js  # كود Google Apps Script
└── 📖 README.md           # هذا الملف
```

## 🔧 التكوين

### 1. إعداد Google Apps Script

#### الخطوات:

1. **إنشاء مشروع جديد:**
   - افتح [Google Apps Script](https://script.google.com)
   - انقر على "New Project" (مشروع جديد)

2. **نسخ الكود:**
   - افتح ملف `google-apps-script.js` من المشروع
   - انسخ الكود بالكامل والصقه في محرر Google Apps Script

3. **إعداد SPREADSHEET_ID:**
   - أنشئ جدول Google Sheets جديد
   - من رابط الجدول، انسخ المعرف (الجزء بين `/d/` و `/edit`)
   - مثال: `https://docs.google.com/spreadsheets/d/ABC123.../edit`
   - المعرف هو: `ABC123...`
   - استبدل `YOUR_SPREADSHEET_ID_HERE` في الكود بمعرف الجدول

4. **نشر التطبيق:**
   - انقر على "Deploy" → "New Deployment"
   - اختر "Web App" من نوع التطبيق
   - **Execute as:** اختر "Me"
   - **Who has access:** اختر "Anyone"
   - انقر على "Deploy"
   - **انسخ رابط الويب** الذي يظهر

5. **تفعيل في التطبيق:**
   - افتح التطبيق
   - اذهب إلى قسم الإعدادات (Settings)
   - أدخل رابط Google Apps Script
   - فعّل "Google Apps Script"

### 2. إعداد Google Sheets

#### إنشاء الجدول:

1. أنشئ جدول Google Sheets جديد باسم "HSE System"
2. أنشئ الأوراق التالية:
   - **Users** - للمستخدمين
   - **Incidents** - للحوادث
   - **NearMiss** - للحوادث الوشيكة
   - **PTW** - لتصاريح العمل
   - **Training** - للتدريبات

3. لكل ورقة، أضف الرؤوس (Headers) في الصف الأول
   - مثال لورقة Users: `id`, `name`, `email`, `role`, `department`, `active`, `createdAt`

#### إعداد الصلاحيات:

1. في Google Sheets، انقر على "Share" (مشاركة)
2. أضف حساب Google الذي يستخدمه Google Apps Script
3. أعطه صلاحيات "Editor" (محرر)

### 3. نشر على Netlify

#### طريقة 1: Drag & Drop (الأسهل)

1. افتح [Netlify](https://www.netlify.com)
2. سجل دخول أو أنشئ حساب
3. في لوحة التحكم، انقر على "Add new site" → "Deploy manually"
4. اسحب مجلد المشروع (`New folder`) إلى المنطقة المخصصة
5. انتظر حتى ينتهي النشر

#### طريقة 2: باستخدام Git

1. ارفع المشروع على GitHub/GitLab/Bitbucket
2. في Netlify، انقر على "Add new site" → "Import an existing project"
3. اختر المستودع (Repository)
4. الإعدادات التلقائية:
   - **Build command:** (فارغ - لا حاجة للبناء)
   - **Publish directory:** `.` أو `New folder`
5. انقر على "Deploy site"

#### ملفات التكوين:

- `netlify.toml` - إعدادات Netlify (تم إنشاؤها)
- `_redirects` - توجيهات SPA Routing (تم إنشاؤها)

#### إعدادات مهمة:

- **Branch:** `main` أو `master`
- **Publish directory:** `.` أو `New folder`
- **Build command:** (فارغ)

### 4. تحديث URLs بعد النشر

بعد نشر التطبيق على Netlify:

1. اذهب إلى إعدادات Netlify → "Site settings" → "Domain management"
2. احصل على رابط الموقع (مثل: `https://your-site.netlify.app`)
3. في Google Apps Script، إذا كنت تريد تقييد الوصول:
   - أضف رابط Netlify في CORS settings (اختياري)

### 5. اختبار التكامل

#### اختبار Google Apps Script:

```javascript
// في Console المتصفح
const testUrl = 'YOUR_GOOGLE_APPS_SCRIPT_URL';
fetch(`${testUrl}?action=getData&sheetName=Users`)
  .then(r => r.json())
  .then(console.log);
```

#### اختبار حفظ البيانات:

1. افتح التطبيق
2. سجل دخول
3. اذهب إلى قسم الإعدادات
4. فعّل Google Apps Script وأدخل الرابط
5. أضف بيانات تجريبية
6. تحقق من Google Sheets - يجب أن تظهر البيانات

## 📦 الوحدات

### Authentication (المصادقة)
- تسجيل الدخول والخروج
- حفظ الجلسة
- التحقق من المستخدمين

### Dashboard (لوحة التحكم)
- مؤشرات الأداء (KPIs)
- الأنشطة الأخيرة
- الإحصائيات السريعة

### Data Management (إدارة البيانات)
- حفظ في localStorage
- تحميل البيانات
- دعم Google Sheets

### Google Integration (التكامل مع Google)
- إرسال إلى Google Apps Script
- حفظ في Google Sheets
- قراءة البيانات

## 🎯 الخطوات القادمة

- [ ] إضافة قسم إدارة المستخدمين
- [ ] إضافة قسم الحوادث
- [ ] إضافة قسم الحوادث الوشيكة
- [ ] إضافة قسم تصاريح العمل
- [ ] إضافة قسم التدريب
- [ ] إضافة قسم التقارير
- [ ] إضافة قسم الإعدادات مع Google Integration

## 🛠️ التقنيات المستخدمة

- **HTML5** - الهيكل
- **CSS3** - التصميم مع CSS Variables
- **JavaScript (ES6+)** - الوظائف والمنطق
- **Tailwind CSS** - أداة CSS Utility
- **Font Awesome 6.4** - الأيقونات
- **Google Fonts (Cairo)** - الخطوط العربية

## 📝 ملاحظات

- **البيانات المحلية:** جميع البيانات تُحفظ محلياً في `localStorage`
- **النسخ الاحتياطي:** يمكن تفعيل ربط Google لنسخ احتياطي تلقائي
- **العمل بدون إنترنت:** التطبيق يعمل بدون اتصال بالإنترنت (باستثناء Google Integration)
- **CORS:** Google Apps Script يدعم CORS بشكل صحيح
- **Netlify:** يدعم SPA Routing تلقائياً مع ملف `_redirects`

## ⚠️ استكشاف الأخطاء

### مشكلة: لا يمكن الاتصال بـ Google Apps Script

**الحلول:**
1. تأكد من أن Google Apps Script منشور كـ "Web App"
2. تأكد من أن "Who has access" مضبوط على "Anyone"
3. تحقق من رابط Google Apps Script في إعدادات التطبيق
4. افتح Console المتصفح وتحقق من الأخطاء

### مشكلة: البيانات لا تظهر في Google Sheets

**الحلول:**
1. تأكد من أن SPREADSHEET_ID صحيح في Google Apps Script
2. تأكد من أن Google Apps Script له صلاحيات الوصول للجدول
3. تحقق من أسماء الأوراق (Sheets) - يجب أن تطابق: Users, Incidents, NearMiss, PTW, Training
4. تأكد من وجود الأوراق في الجدول

### مشكلة: Netlify لا يعرض الصفحة بشكل صحيح

**الحلول:**
1. تأكد من وجود ملف `_redirects` في مجلد النشر
2. تحقق من `netlify.toml` - يجب أن يكون في المجلد الجذر
3. تأكد من أن `index.html` في المجلد الصحيح
4. افحص Console Netlify للأخطاء

### مشكلة: CORS Error

**الحلول:**
1. تأكد من أن Google Apps Script يضيف CORS headers (تم إضافتها في الكود)
2. إذا استمرت المشكلة، تحقق من أن Google Apps Script منشور بشكل صحيح
3. جرب استخدام `mode: 'no-cors'` كحل مؤقت (غير موصى به للإنتاج)

## 👨‍💻 التطوير

### إضافة قسم جديد

1. أضف HTML في `index.html`:
```html
<div id="new-section" class="section"></div>
```

2. أضف رابط في القائمة:
```html
<a href="#" onclick="showSection('new')" class="nav-item" data-section="new">
    <i class="fas fa-icon"></i>
    <span>القسم الجديد</span>
</a>
```

3. أنشئ وحدة في `app.js`:
```javascript
const NewModule = {
    load() {
        // كود تحميل القسم
    }
};
```

4. أضف في `UI.loadSectionData()`:
```javascript
case 'new':
    NewModule.load();
    break;
```

## 📞 الدعم

للمساعدة والدعم، يرجى التواصل مع فريق التطوير.

---

**صُنع بـ ❤️ لأمريكانا HSE**
