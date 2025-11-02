// نظام متعدد اللغات
const Translations = {
    ar: {
        // عام
        'app.title': 'نظام السلامة المهنية - أمريكانا',
        'common.save': 'حفظ',
        'common.cancel': 'إلغاء',
        'common.delete': 'حذف',
        'common.edit': 'تعديل',
        'common.view': 'عرض',
        'common.search': 'بحث',
        'common.add': 'إضافة',
        'common.close': 'إغلاق',
        'common.loading': 'جاري التحميل...',
        'common.success': 'تم بنجاح',
        'common.error': 'حدث خطأ',
        
        // تسجيل الدخول
        'login.title': 'تسجيل الدخول',
        'login.email': 'البريد الإلكتروني',
        'login.password': 'كلمة المرور',
        'login.remember': 'تذكرني',
        'login.forgot': 'نسيت كلمة المرور؟',
        'login.button': 'تسجيل الدخول',
        
        // القائمة
        'nav.dashboard': 'لوحة التحكم',
        'nav.users': 'المستخدمين',
        'nav.incidents': 'الحوادث',
        'nav.nearmiss': 'الحوادث الوشيكة',
        'nav.ptw': 'تصاريح العمل',
        'nav.training': 'التدريب',
        'nav.reports': 'التقارير',
        'nav.clinic': 'العيادة الطبية',
        'nav.fire': 'فحص معدات الحريق',
        'nav.ppe': 'مهمات الوقاية',
        'nav.violations': 'المخالفات',
        'nav.contractors': 'المقاولين',
        'nav.settings': 'الإعدادات',
        'nav.logout': 'تسجيل الخروج',
        'nav.employees': 'قاعدة بيانات الموظفين',
        'nav.behavior': 'مراقبة التصرفات',
        'nav.chemical': 'المواد الكيميائية',
        'nav.observations': 'الملاحظات اليومية',
        'nav.iso': 'نظام ISO',
        'nav.emergency': 'تنبيهات الطوارئ',
        
        // PTW
        'ptw.title': 'تصريح عمل',
        'ptw.workType': 'نوع العمل',
        'ptw.location': 'الموقع',
        'ptw.startDate': 'تاريخ البدء',
        'ptw.endDate': 'تاريخ الانتهاء',
        'ptw.responsible': 'المسؤول',
        'ptw.status': 'الحالة',
        'ptw.exportPDF': 'تصدير PDF'
    },
    
    en: {
        // General
        'app.title': 'HSE Management System - Americana',
        'common.save': 'Save',
        'common.cancel': 'Cancel',
        'common.delete': 'Delete',
        'common.edit': 'Edit',
        'common.view': 'View',
        'common.search': 'Search',
        'common.add': 'Add',
        'common.close': 'Close',
        'common.loading': 'Loading...',
        'common.success': 'Success',
        'common.error': 'Error occurred',
        
        // Login
        'login.title': 'Login',
        'login.email': 'Email',
        'login.password': 'Password',
        'login.remember': 'Remember me',
        'login.forgot': 'Forgot password?',
        'login.button': 'Login',
        
        // Navigation
        'nav.dashboard': 'Dashboard',
        'nav.users': 'Users',
        'nav.incidents': 'Incidents',
        'nav.nearmiss': 'Near Miss',
        'nav.ptw': 'Permit to Work',
        'nav.training': 'Training',
        'nav.reports': 'Reports',
        'nav.clinic': 'Clinic',
        'nav.fire': 'Fire Equipment',
        'nav.ppe': 'PPE',
        'nav.violations': 'Violations',
        'nav.contractors': 'Contractors',
        'nav.settings': 'Settings',
        'nav.logout': 'Logout',
        'nav.employees': 'Employee Database',
        'nav.behavior': 'Behavior Monitoring',
        'nav.chemical': 'Chemical Safety',
        'nav.observations': 'Daily Observations',
        'nav.iso': 'ISO System',
        'nav.emergency': 'Emergency Alerts',
        
        // PTW
        'ptw.title': 'Permit to Work',
        'ptw.workType': 'Work Type',
        'ptw.location': 'Location',
        'ptw.startDate': 'Start Date',
        'ptw.endDate': 'End Date',
        'ptw.responsible': 'Responsible',
        'ptw.status': 'Status',
        'ptw.exportPDF': 'Export PDF'
    }
};

const i18n = {
    currentLanguage: 'ar',
    
    setLanguage(lang) {
        if (Translations[lang]) {
            this.currentLanguage = lang;
            document.documentElement.lang = lang;
            document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
            localStorage.setItem('appLanguage', lang);
            this.updateUI();
        }
    },
    
    t(key, defaultValue = '') {
        return Translations[this.currentLanguage]?.[key] || Translations['en']?.[key] || defaultValue || key;
    },
    
    updateUI() {
        // تحديث جميع عناصر الواجهة
        document.querySelectorAll('[data-i18n]').forEach(el => {
            const key = el.getAttribute('data-i18n');
            el.textContent = this.t(key);
        });
        
        // تحديث placeholder
        document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
            const key = el.getAttribute('data-i18n-placeholder');
            el.placeholder = this.t(key);
        });
    },
    
    updateAllUI() {
        this.updateUI();
        
        // تحديث النصوص المشتركة في الواجهة
        const translations = this.currentLanguage === 'ar' ? Translations.ar : Translations.en;
        
        // تحديث القائمة
        const navItems = document.querySelectorAll('.nav-item span');
        if (navItems.length > 0) {
            navItems.forEach((el) => {
                if (el.hasAttribute('data-i18n')) {
                    const key = el.getAttribute('data-i18n');
                    el.textContent = this.t(key);
                }
            });
        }
        
        // تحديث العناوين الرئيسية
        const sectionTitles = document.querySelectorAll('.section-title');
        sectionTitles.forEach(el => {
            const key = el.getAttribute('data-i18n-title');
            if (key) {
                el.textContent = this.t(key);
            }
        });
        
        // تحديث النصوص الديناميكية
        const currentLangText = document.getElementById('current-lang-text');
        if (currentLangText) {
            currentLangText.textContent = this.currentLanguage === 'ar' ? 'العربية' : 'English';
        }
    },
    
    init() {
        const savedLang = localStorage.getItem('appLanguage') || 'ar';
        this.setLanguage(savedLang);
    }
};

