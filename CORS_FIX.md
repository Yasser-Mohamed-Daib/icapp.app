# حل مشكلة CORS مع Google Apps Script

## المشكلة
عند محاولة الاتصال بـ Google Apps Script من Netlify، تظهر رسالة خطأ CORS.

## الحل

### الخطوة 1: تأكد من إعدادات Google Apps Script

1. افتح [Google Apps Script](https://script.google.com)
2. افتح مشروعك
3. اضغط على **Deploy → New Deployment**
4. اختر **Web app** من القائمة
5. في الإعدادات:
   - **Execute as**: اختر "Me"
   - **Who has access**: **يجب أن تكون "Anyone"** (هذا مهم جداً!)
6. اضغط **Deploy**
7. انسخ رابط الويب (Web app URL)

### الخطوة 2: تحديث الكود

تأكد من أن Google Apps Script قد تم نشره بشكل صحيح:
- يجب أن يكون الرابط على شكل: `https://script.google.com/macros/s/.../exec`
- يجب أن تنتهي بـ `/exec` وليس `/dev`

### الخطوة 3: إعادة النشر

إذا استمرت المشكلة:
1. احذف النشر القديم
2. أنشئ نشر جديد مع **"Who has access: Anyone"**
3. انسخ الرابط الجديد

## ملاحظات مهمة

- Google Apps Script يدعم CORS تلقائياً عند النشر بشكل صحيح
- لا حاجة لإضافة CORS headers يدوياً في الكود
- التأكد من أن "Who has access" = "Anyone" هو الحل الأساسي

## اختبار الاتصال

بعد تحديث الإعدادات:
1. افتح الإعدادات في التطبيق
2. أدخل رابط Google Apps Script
3. اضغط "اختبار الاتصال"

إذا نجح الاتصال، ستظهر رسالة نجاح.

