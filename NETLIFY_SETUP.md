# دليل إعداد Google Apps Script للنشر على Netlify

## المشكلة
عند نشر الموقع على Netlify، تظهر رسالة خطأ عند محاولة إنشاء الأوراق (Google Sheets) مع Google Apps Script.

## الحل الكامل

### الخطوة 1: إعداد Google Apps Script بشكل صحيح

1. **افتح [Google Apps Script](https://script.google.com)**

2. **أنشئ مشروع جديد أو افتح المشروع الموجود**

3. **انسخ الكود من ملف `google-apps-script.js` والصقه في المشروع**

4. **احفظ المشروع** (Ctrl+S أو Cmd+S)

5. **أنشئ أو افتح Google Sheets:**
   - افتح [Google Sheets](https://sheets.google.com)
   - أنشئ جدول جديد (أو استخدم جدول موجود)
   - انسخ معرف الجدول من الرابط (بين `/d/` و `/edit`)
   - مثال: `https://docs.google.com/spreadsheets/d/1234567890abcdef/edit`
   - المعرف هو: `1234567890abcdef`

6. **تحديث المعرف في Google Apps Script:**
   - في ملف `google-apps-script.js`، ابحث عن السطر:
   ```javascript
   const SPREADSHEET_ID = 'YOUR_SPREADSHEET_ID_HERE';
   ```
   - استبدل `YOUR_SPREADSHEET_ID_HERE` بمعرف الجدول الذي نسخته
   - أو اتركه فارغاً وأدخل المعرف من إعدادات التطبيق

### الخطوة 2: نشر Google Apps Script كـ Web App

1. **في Google Apps Script، اضغط على "Deploy" → "New deployment"**

2. **اختر نوع النشر:**
   - اضغط على أيقونة الإعدادات (⚙️) بجانب "Select type"
   - اختر **"Web app"**

3. **إعدادات النشر (مهم جداً!):**
   - **Description**: أدخل وصفاً (مثل: "HSE System API")
   - **Execute as**: اختر **"Me"** (نفذ باسمي)
   - **Who has access**: **يجب اختيار "Anyone"** ⚠️ هذا مهم جداً!
   
   **ملاحظة:** إذا لم تظهر خيار "Anyone"، اضغط على "Change project settings" وقم بتعيين "Project access" إلى "Anyone with Google account" أو "Anyone"

4. **اضغط "Deploy"**

5. **انسخ رابط الويب (Web app URL):**
   - يجب أن يكون على شكل: `https://script.google.com/macros/s/.../exec`
   - **يجب أن ينتهي بـ `/exec` وليس `/dev`**

### الخطوة 3: تفعيل Google Apps Script API

1. **افتح [Google Cloud Console](https://console.cloud.google.com)**

2. **اختر المشروع** (أو أنشئ مشروع جديد)

3. **في القائمة الجانبية، ابحث عن "APIs & Services" → "Library"**

4. **ابحث عن "Google Apps Script API"**

5. **اضغط "Enable"**

6. **ارجع إلى Google Apps Script**
   - اضغط على أيقونة الساعة ⏰ في الشريط الجانبي (Triggers)
   - إذا طُلب منك السماح بالوصول، اضغط "Review permissions" و "Allow"

### الخطوة 4: إدخال الإعدادات في التطبيق

1. **افتح التطبيق على Netlify**

2. **سجل الدخول**

3. **اذهب إلى "الإعدادات" (Settings)**

4. **أدخل الإعدادات:**
   - **تفعيل Google Apps Script**: ✅ حدد المربع
   - **رابط Google Apps Script**: الصق الرابط الذي نسخته من الخطوة 2
     - مثال: `https://script.google.com/macros/s/AKfycby.../exec`
   - **معرف Google Sheets**: الصق معرف الجدول الذي نسخته من الخطوة 1
     - مثال: `1234567890abcdef`

5. **اضغط "حفظ الإعدادات"**

6. **اختبر الاتصال:**
   - اضغط على "اختبار الاتصال"
   - إذا ظهرت رسالة نجاح، فالإعدادات صحيحة

7. **أنشئ الأوراق:**
   - اضغط على "إنشاء جميع الأوراق تلقائياً"
   - انتظر حتى تظهر رسالة النجاح

## استكشاف الأخطاء

### المشكلة: "فشل الاتصال مع Google Apps Script"

**الحلول:**
1. ✅ تأكد من أن "Who has access" = "Anyone"
2. ✅ تأكد من أن URL ينتهي بـ `/exec`
3. ✅ أنشئ نشر جديد (New deployment) بدلاً من استخدام القديم
4. ✅ تأكد من تفعيل Google Apps Script API في Google Cloud Console
5. ✅ تحقق من أن رابط Google Apps Script صحيح في إعدادات التطبيق

### المشكلة: "HTTP error! status: 401" أو "403"

**الحل:**
- تأكد من أن "Who has access" = "Anyone"
- أنشئ نشر جديد مع الإعدادات الصحيحة

### المشكلة: "معرف Google Sheets غير محدد"

**الحل:**
- تأكد من إدخال معرف Google Sheets في إعدادات التطبيق
- أو قم بتحديث `SPREADSHEET_ID` في Google Apps Script

### المشكلة: الأوراق لا تُنشأ

**الحل:**
- تأكد من أن Google Apps Script له صلاحيات الوصول للجدول
- تحقق من Console المتصفح (F12) للأخطاء
- تأكد من أن معرف Google Sheets صحيح

## ملاحظات مهمة

1. **يجب استخدام URL الذي ينتهي بـ `/exec`** وليس `/dev`
   - `/exec` = للإنتاج (Production)
   - `/dev` = للتطوير فقط (لا يعمل من Netlify)

2. **"Who has access: Anyone" ضروري** للسماح للطلبات من Netlify

3. **كل مرة تقوم بتعديل Google Apps Script** يجب إنشاء نشر جديد (New deployment)

4. **يمكنك الحصول على رابط جديد** من: Deploy → Manage deployments → أيقونة القلم ✏️ → Copy URL

5. **لاختبار الاتصال:**
   - يمكنك فتح Console المتصفح (F12)
   - ابحث عن رسائل الخطأ
   - ستجد تفاصيل أكثر عن المشكلة

## مثال على الإعدادات الصحيحة

```
✅ Google Apps Script مفعّل: ✓
✅ رابط Google Apps Script: https://script.google.com/macros/s/AKfycby.../exec
✅ معرف Google Sheets: 1234567890abcdef
```

إذا اتبعت هذه الخطوات بدقة، يجب أن يعمل التكامل مع Google Sheets بشكل صحيح على Netlify.

