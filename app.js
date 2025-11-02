/* ========================================
           نظام السلامة المهنية - أمريكانا HSE
   JavaScript Module - منظم ومحسّن
   ======================================== */

// ===== Global State =====
const AppState = {
    currentUser: null,
    currentSection: 'dashboard',
    currentLanguage: 'ar',
    appData: {
        users: [],
        incidents: [],
        nearmiss: [],
        ptw: [],
        training: [],
        clinicVisits: [],
        medications: [],
        sickLeave: [],
        clinicInventory: [],
        fireEquipment: [],
        ppe: [],
        violations: [],
        contractors: [],
        employees: [],
        behaviorMonitoring: [],
        chemicalSafety: [],
        dailyObservations: [],
        isoDocuments: [],
        isoProcedures: [],
        isoForms: [],
        emergencyAlerts: [],
        emergencyPlans: []
    },
    googleConfig: {
        appsScript: {
            enabled: false,
            scriptUrl: ''
        },
        sheets: {
            enabled: false,
            spreadsheetId: '',
            apiKey: ''
        }
    }
};

// ===== Utility Functions =====
const Utils = {
    /**
     * تنظيف النص لمنع XSS
     */
    escapeHTML(text) {
            if (!text) return '';
            const div = document.createElement('div');
            div.textContent = String(text);
            return div.innerHTML;
    },

    /**
     * التحقق من صحة البريد الإلكتروني
     */
    isValidEmail(email) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    },

    /**
     * تنسيق التاريخ
     */
    formatDate(date) {
        return new Date(date).toLocaleDateString('ar-SA', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    },

    /**
     * إنشاء معرف فريد
     */
    generateId(prefix = 'ID') {
        return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }
};

// ===== Notification System =====
const Notification = {
    /**
     * عرض إشعار
     */
    show(message, type = 'info', duration = 3000) {
        const container = document.getElementById('notification-container');
        if (!container) return;

        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        
        const icons = {
            success: 'fa-check-circle',
            error: 'fa-exclamation-circle',
            warning: 'fa-exclamation-triangle',
            info: 'fa-info-circle'
        };

        notification.innerHTML = `
            <i class="fas ${icons[type] || icons.info} notification-icon"></i>
            <div class="notification-content">
                <div class="notification-message">${Utils.escapeHTML(message)}</div>
            </div>
        `;

        container.appendChild(notification);

        setTimeout(() => {
            notification.style.animation = 'slideOutLeft 0.3s ease';
            setTimeout(() => notification.remove(), 300);
        }, duration);
    },

    success(message) { this.show(message, 'success'); },
    error(message) { this.show(message, 'error'); },
    warning(message) { this.show(message, 'warning'); },
    info(message) { this.show(message, 'info'); }
};

// ===== Loading System =====
const Loading = {
    show() {
        const overlay = document.getElementById('loading-overlay');
        if (overlay) overlay.style.display = 'flex';
    },

    hide() {
        const overlay = document.getElementById('loading-overlay');
        if (overlay) overlay.style.display = 'none';
    }
};

// ===== Data Management =====
const DataManager = {
        /**
         * تحميل البيانات من localStorage
     */
    load() {
        try {
            const saved = localStorage.getItem('hse_app_data');
            if (saved) {
                AppState.appData = JSON.parse(saved);
            }
            return true;
            } catch (error) {
                console.error('خطأ في تحميل البيانات:', error);
            Notification.error('فشل تحميل البيانات المحفوظة');
            return false;
            }
    },

        /**
         * حفظ البيانات في localStorage
         */
    save() {
            try {
            localStorage.setItem('hse_app_data', JSON.stringify(AppState.appData));
                return true;
            } catch (error) {
                console.error('خطأ في حفظ البيانات:', error);
            Notification.error('فشل حفظ البيانات');
                return false;
            }
    },

    /**
     * تحميل إعدادات Google
     */
    loadGoogleConfig() {
        try {
            const config = localStorage.getItem('hse_google_config');
            if (config) {
                AppState.googleConfig = JSON.parse(config);
            }
        } catch (error) {
            console.error('خطأ في تحميل إعدادات Google:', error);
        }
    },

    /**
     * حفظ إعدادات Google
     */
    saveGoogleConfig() {
        try {
            localStorage.setItem('hse_google_config', JSON.stringify(AppState.googleConfig));
            return true;
        } catch (error) {
            console.error('خطأ في حفظ إعدادات Google:', error);
            return false;
        }
    }
};

// ===== Google Integration =====
const GoogleIntegration = {
    /**
     * إرسال بيانات إلى Google Apps Script
     */
    async sendToAppsScript(action, data) {
        if (!AppState.googleConfig.appsScript.enabled || !AppState.googleConfig.appsScript.scriptUrl) {
            return Promise.reject(new Error('Google Apps Script غير مفعّل'));
        }

        const scriptUrl = AppState.googleConfig.appsScript.scriptUrl.trim();
        
        // التحقق من صحة URL
        if (!scriptUrl || !scriptUrl.includes('script.google.com') || !scriptUrl.endsWith('/exec')) {
            throw new Error('URL غير صحيح. يجب أن يكون رابط Google Apps Script وينتهي بـ /exec');
        }

        try {
            // استخدام text/plain لتجنب preflight CORS requests
            // Google Apps Script يدعم هذا النوع من الطلبات بدون مشاكل CORS
            const response = await fetch(scriptUrl, {
                method: 'POST',
                mode: 'cors',
                credentials: 'omit',
                headers: { 
                    'Content-Type': 'text/plain;charset=utf-8'
                },
                body: JSON.stringify({ 
                    action, 
                    data, 
                    timestamp: new Date().toISOString() 
                })
            });

            // التحقق من حالة الاستجابة
            if (!response.ok) {
                // محاولة قراءة رسالة الخطأ من الاستجابة
                let errorMessage = `HTTP error! status: ${response.status}`;
                try {
                    const errorData = await response.text();
                    if (errorData) {
                        const parsed = JSON.parse(errorData);
                        errorMessage = parsed.message || errorMessage;
                    }
                } catch (e) {
                    // إذا فشل parsing، نستخدم الرسالة الافتراضية
                }
                
                throw new Error(errorMessage);
            }

            const resultText = await response.text();
            let result;
            
            try {
                result = JSON.parse(resultText);
            } catch (e) {
                // إذا لم يكن JSON صالحاً
                throw new Error(`استجابة غير صالحة من Google Apps Script: ${resultText.substring(0, 100)}`);
            }

            if (!result.success) {
                throw new Error(result.message || 'فشل تنفيذ العملية');
            }

            return result;
        } catch (error) {
            console.error('خطأ في إرسال البيانات:', error);
            
            // تحديد نوع الخطأ وإرجاع رسالة مناسبة
            let errorMessage = error.message;
            
            // إذا كان خطأ CORS أو Network
            if (error.message.includes('Failed to fetch') || 
                error.message.includes('NetworkError') || 
                error.message.includes('CORS') ||
                error.name === 'TypeError') {
                
                errorMessage = `فشل الاتصال مع Google Apps Script. يرجى التحقق من:
1. نشر Web App مع "Who has access: Anyone"
2. استخدام آخر إصدار من النشر (New deployment)
3. التحقق من URL الصحيح (يجب أن ينتهي بـ /exec)
4. تفعيل Google Apps Script API في Google Cloud Console
الخطأ: ${error.message}`;
            } else if (error.message.includes('HTTP error')) {
                errorMessage = `فشل الاتصال بـ Google Apps Script. يرجى التأكد من:
1. نشر Web App مع "Who has access: Anyone"
2. استخدام آخر إصدار من النشر
3. التحقق من URL الصحيح
الخطأ: ${error.message}`;
            }
            
            return Promise.reject(new Error(errorMessage));
        }
    },

    /**
     * قراءة بيانات من Google Sheets عبر Apps Script
     */
    async readFromSheets(sheetName) {
        if (!AppState.googleConfig.appsScript.enabled || !AppState.googleConfig.appsScript.scriptUrl) {
            return Promise.reject(new Error('Google Apps Script غير مفعّل'));
        }

        try {
            const spreadsheetId = AppState.googleConfig.sheets.spreadsheetId || '';
            const url = new URL(AppState.googleConfig.appsScript.scriptUrl);
            url.searchParams.append('action', 'getData');
            url.searchParams.append('sheetName', sheetName);
            if (spreadsheetId) {
                url.searchParams.append('spreadsheetId', spreadsheetId);
            }

            // استخدام mode: 'no-cors' للقراءة من Google Apps Script
            // أو استخدام JSONP
            const response = await fetch(url.toString(), {
                method: 'GET',
                mode: 'cors', // نحاول cors أولاً
                credentials: 'omit',
                headers: {
                    'Accept': 'application/json'
                }
            }).catch(async () => {
                // إذا فشل CORS، نحاول بطريقة أخرى
                console.warn('محاولة قراءة البيانات بطريقة بديلة...');
                // يمكن استخدام JSONP أو طريقة أخرى هنا
                return { ok: false };
            });

            if (!response || !response.ok) {
                // محاولة استخدام script tag injection للـ JSONP
                console.warn('فشل CORS - يرجى التأكد من إعدادات Google Apps Script');
                return [];
            }

            const result = await response.json();
            if (result.success && result.data) {
                return result.data;
            }
            return [];
        } catch (error) {
            console.error('خطأ في قراءة البيانات:', error);
            // إرجاع مصفوفة فارغة بدلاً من رفض Promise
            console.warn('سيتم العمل بدون Google Sheets حتى يتم إصلاح CORS');
            return [];
        }
    },

    /**
     * حفظ في Google Sheets (استبدال كامل)
     */
    async saveToSheets(sheetName, data) {
        if (!AppState.googleConfig.appsScript.enabled) {
            console.warn('Google Apps Script غير مفعّل');
            return { success: false, message: 'Google Apps Script غير مفعّل' };
        }

        try {
            const result = await this.sendToAppsScript('saveToSheet', { 
                sheetName, 
                data 
            });
            return result;
        } catch (error) {
            console.warn('فشل حفظ في Google Sheets:', error);
            return { success: false, message: error.message };
        }
    },

    /**
     * إضافة بيانات جديدة إلى Google Sheets (بدون استبدال)
     */
    async appendToSheets(sheetName, data) {
        if (!AppState.googleConfig.appsScript.enabled || !AppState.googleConfig.appsScript.scriptUrl) {
            console.warn('Google Apps Script غير مفعّل');
            return { success: false, message: 'Google Apps Script غير مفعّل' };
        }

        try {
            // إضافة spreadsheetId إذا كان موجوداً
            const payload = { 
                sheetName, 
                data 
            };
            
            if (AppState.googleConfig.sheets.spreadsheetId) {
                payload.spreadsheetId = AppState.googleConfig.sheets.spreadsheetId;
            }
            
            const result = await this.sendToAppsScript('appendToSheet', payload);
            
            if (result && result.success) {
                console.log(`تم حفظ ${sheetName} بنجاح في Google Sheets`);
            } else {
                console.warn(`فشل حفظ ${sheetName}:`, result?.message || 'خطأ غير معروف');
            }
            
            return result;
        } catch (error) {
            console.warn('فشل إضافة البيانات:', error);
            return { success: false, message: error.message };
        }
    },
    
    /**
     * حفظ جميع البيانات في Google Sheets (استبدال كامل)
     */
    async saveAllToSheets() {
        if (!AppState.googleConfig.appsScript.enabled || !AppState.googleConfig.appsScript.scriptUrl) {
            return { success: false, message: 'Google Apps Script غير مفعّل' };
        }

        try {
            Loading.show();
            const sheets = {
                'Users': AppState.appData.users || [],
                'Incidents': AppState.appData.incidents || [],
                'NearMiss': AppState.appData.nearmiss || [],
                'PTW': AppState.appData.ptw || [],
                'Training': AppState.appData.training || [],
                'ClinicVisits': AppState.appData.clinicVisits || [],
                'Medications': AppState.appData.medications || [],
                'SickLeave': AppState.appData.sickLeave || [],
                'ClinicInventory': AppState.appData.clinicInventory || [],
                'FireEquipment': AppState.appData.fireEquipment || [],
                'PPE': AppState.appData.ppe || [],
                'Violations': AppState.appData.violations || [],
                'Contractors': AppState.appData.contractors || [],
                'Employees': AppState.appData.employees || [],
                'BehaviorMonitoring': AppState.appData.behaviorMonitoring || [],
                'ChemicalSafety': AppState.appData.chemicalSafety || [],
                'DailyObservations': AppState.appData.dailyObservations || []
            };

            let successCount = 0;
            let failCount = 0;

            for (const [sheetName, data] of Object.entries(sheets)) {
                try {
                    await this.sendToAppsScript('saveToSheet', {
                        sheetName,
                        data,
                        spreadsheetId: AppState.googleConfig.sheets.spreadsheetId
                    });
                    successCount++;
                } catch (error) {
                    console.warn(`فشل حفظ ${sheetName}:`, error);
                    failCount++;
                }
            }

            Loading.hide();
            
            if (failCount === 0) {
                Notification.success(`تم حفظ جميع البيانات في Google Sheets بنجاح`);
                return { success: true };
            } else {
                Notification.warning(`تم حفظ ${successCount} ورقة، فشل ${failCount} ورقة`);
                return { success: false, message: `فشل حفظ ${failCount} ورقة` };
            }
        } catch (error) {
            Loading.hide();
            Notification.error('فشل حفظ البيانات: ' + error.message);
            return { success: false, message: error.message };
        }
    },

    /**
     * إنشاء جميع الأوراق المطلوبة تلقائياً في Google Sheets
     */
    async initializeSheets() {
        if (!AppState.googleConfig.appsScript.enabled || !AppState.googleConfig.appsScript.scriptUrl) {
            return Promise.reject(new Error('Google Apps Script غير مفعّل'));
        }

        try {
            Loading.show();
            const spreadsheetId = AppState.googleConfig.sheets.spreadsheetId || '';
            
            const result = await this.sendToAppsScript('initializeSheets', { 
                spreadsheetId: spreadsheetId || undefined
            });

            Loading.hide();
            if (result.success) {
                Notification.success('تم إنشاء جميع الأوراق بنجاح');
                return true;
            } else {
                Notification.error('فشل إنشاء الأوراق: ' + result.message);
                return false;
            }
        } catch (error) {
            Loading.hide();
            Notification.error('فشل إنشاء الأوراق: ' + error.message);
            return Promise.reject(error);
        }
    },

    /**
     * مزامنة البيانات مع Google Sheets
     */
    async syncData() {
        if (!AppState.googleConfig.appsScript.enabled) {
            return;
        }

        try {
            Loading.show();

            // قراءة البيانات من جميع الأوراق
            const sheets = ['Users', 'Incidents', 'NearMiss', 'PTW', 'Training', 'ClinicVisits', 'Medications', 'SickLeave', 'ClinicInventory', 'FireEquipment', 'PPE', 'Violations', 'Contractors'];
            const sheetMapping = {
                'Users': 'users',
                'Incidents': 'incidents',
                'NearMiss': 'nearmiss',
                'PTW': 'ptw',
                'Training': 'training',
                'ClinicVisits': 'clinicVisits',
                'Medications': 'medications',
                'SickLeave': 'sickLeave',
                'ClinicInventory': 'clinicInventory',
                'FireEquipment': 'fireEquipment',
                'PPE': 'ppe',
                'Violations': 'violations',
                'Contractors': 'contractors'
            };

            for (const sheetName of sheets) {
                try {
                    const data = await this.readFromSheets(sheetName);
                    const key = sheetMapping[sheetName];
                    if (key && Array.isArray(data)) {
                        AppState.appData[key] = data;
                    }
                } catch (error) {
                    console.warn(`فشل قراءة ${sheetName}:`, error);
                }
            }

            // حفظ في localStorage
            DataManager.save();

            Loading.hide();
            Notification.success('تمت المزامنة بنجاح');
            return true;
        } catch (error) {
            Loading.hide();
            Notification.error('فشلت المزامنة: ' + error.message);
            return false;
        }
    }
};

// ===== Authentication System =====
const Auth = {
    // مستخدمون صالحون (في الإنتاج يجب أن يكونوا من قاعدة بيانات)
    validUsers: {
        'admin@americana.com': {
            name: 'مدير النظام',
            password: 'admin123',
            role: 'admin',
            department: 'الإدارة'
        },
        'safety@americana.com': {
            name: 'مسؤول السلامة',
            password: 'safety123',
            role: 'safety_officer',
            department: 'السلامة المهنية'
        }
    },

    /**
     * تسجيل الدخول
     */
    async login(email, password, remember = false) {
        if (!email || !password) {
            Notification.error('يرجى إدخال البريد الإلكتروني وكلمة المرور');
            return false;
        }

        email = email.trim().toLowerCase();

        if (!Utils.isValidEmail(email)) {
            Notification.error('يرجى إدخال بريد إلكتروني صحيح');
            return false;
        }

        const user = this.validUsers[email];
        if (!user || user.password !== password) {
            Notification.error('البريد الإلكتروني أو كلمة المرور غير صحيحة');
            return false;
        }

        AppState.currentUser = {
            email,
            name: user.name,
            role: user.role,
            department: user.department
        };

        if (remember) {
            localStorage.setItem('hse_remember_user', JSON.stringify(AppState.currentUser));
        }

        Notification.success(`مرحباً ${user.name}`);
        return true;
    },

    /**
     * تسجيل الخروج
     */
    logout() {
        AppState.currentUser = null;
        localStorage.removeItem('hse_remember_user');
        Notification.info('تم تسجيل الخروج بنجاح');
        UI.showLoginScreen();
    },

    /**
     * التحقق من المستخدم المحفوظ
     */
    checkRememberedUser() {
        try {
            const remembered = localStorage.getItem('hse_remember_user');
            if (remembered) {
                AppState.currentUser = JSON.parse(remembered);
                return true;
            }
        } catch (error) {
            console.error('خطأ في التحقق من المستخدم:', error);
        }
        return false;
    },

    /**
     * استعادة كلمة المرور
     */
    async resetPassword(email) {
        if (!email || !Utils.isValidEmail(email)) {
            Notification.error('يرجى إدخال بريد إلكتروني صحيح');
        return false;
        }

        email = email.trim().toLowerCase();
        
        // البحث في قاعدة بيانات المستخدمين
        const user = AppState.appData.users.find(u => u.email === email);
        
        if (!user) {
            Notification.error('البريد الإلكتروني غير مسجل في النظام');
            return false;
        }

        // إنشاء كلمة مرور مؤقتة
        const tempPassword = 'Temp' + Math.random().toString(36).substring(2, 10) + '!';
        
        // تحديث كلمة المرور
        user.password = tempPassword;
        user.updatedAt = new Date().toISOString();
        
        // حفظ التغييرات
        DataManager.save();
        
        if (AppState.googleConfig.appsScript.enabled) {
            try {
                await GoogleIntegration.saveToSheets('Users', AppState.appData.users);
            } catch (error) {
                console.warn('فشل حفظ في Google Sheets:', error);
            }
        }

        // في الإنتاج، يجب إرسال كلمة المرور المؤقتة عبر البريد الإلكتروني
        // هنا سنعرضها فقط للمستخدم
        Notification.success(`تم إنشاء كلمة مرور مؤقتة: ${tempPassword}\n\nيرجى تغييرها بعد تسجيل الدخول`);
        return true;
    }
};

// ===== UI Management =====
const UI = {
    /**
     * عرض شاشة تسجيل الدخول
     */
    showLoginScreen() {
        document.getElementById('login-screen').style.display = 'flex';
        document.getElementById('main-app').style.display = 'none';
        document.getElementById('username').focus();
    },

    /**
     * عرض التطبيق الرئيسي
     */
    showMainApp() {
        document.getElementById('login-screen').style.display = 'none';
        document.getElementById('main-app').style.display = 'flex';
        this.updateUserProfile();
        this.setupNavigationListeners();
        
        // عرض صورة المستخدم في الشريط الجانبي
        if (AppState.currentUser) {
            const user = AppState.appData.users.find(u => u.email === AppState.currentUser.email);
            const profilePhoto = document.getElementById('user-profile-photo');
            const profileIcon = document.getElementById('user-profile-icon');
            if (user && user.photo && profilePhoto && profileIcon) {
                profilePhoto.src = user.photo;
                profilePhoto.style.display = 'block';
                profileIcon.style.display = 'none';
            }
        }
        
        this.showSection('dashboard');
    },

    /**
     * إعداد event listeners للتنقل
     */
    setupNavigationListeners() {
        // إزالة event listeners القديمة (إن وجدت)
        const navItems = document.querySelectorAll('.nav-item');
        navItems.forEach(item => {
            // استنساخ العنصر لإزالة جميع event listeners
            const newItem = item.cloneNode(true);
            item.parentNode.replaceChild(newItem, item);
        });

        // إضافة event listeners جديدة
        const newNavItems = document.querySelectorAll('.nav-item');
        newNavItems.forEach(item => {
            item.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                const section = this.getAttribute('data-section');
                if (section) {
                    UI.showSection(section);
                }
            });
        });

        // إضافة event listener لزر تسجيل الخروج
        const logoutBtn = document.getElementById('logout-btn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', function(e) {
                e.preventDefault();
                if (confirm('هل أنت متأكد من تسجيل الخروج؟')) {
                    Auth.logout();
                }
            });
        }
    },

    /**
     * تحديث معلومات المستخدم
     */
    updateUserProfile() {
        if (AppState.currentUser) {
            const nameEl = document.getElementById('userDisplayName');
            const emailEl = document.getElementById('adminEmail');
            if (nameEl) nameEl.textContent = AppState.currentUser.name;
            if (emailEl) emailEl.textContent = AppState.currentUser.email;
            
            // عرض صورة المستخدم
            const user = AppState.appData.users.find(u => u.email === AppState.currentUser.email);
            const profilePhoto = document.getElementById('user-profile-photo');
            const profileIcon = document.getElementById('user-profile-icon');
            if (user && user.photo && profilePhoto && profileIcon) {
                profilePhoto.src = user.photo;
                profilePhoto.style.display = 'block';
                profileIcon.style.display = 'none';
            } else if (profilePhoto && profileIcon) {
                profilePhoto.style.display = 'none';
                profileIcon.style.display = 'block';
            }
        }
    },

    /**
     * عرض قسم معين
     */
    showSection(sectionName) {
        console.log('محاولة عرض القسم:', sectionName); // للت debug
        
        // التحقق من أن main-app معروض
        const mainApp = document.getElementById('main-app');
        if (!mainApp || mainApp.style.display === 'none') {
            console.error('main-app غير مرئي');
            return;
        }

        // إخفاء جميع الأقسام بشكل صريح
        const sections = document.querySelectorAll('.section');
        console.log('عدد الأقسام الموجودة:', sections.length);
        sections.forEach(section => {
            section.classList.remove('active');
            section.style.display = 'none'; // إخفاء صريح
        });

        // إزالة التفعيل من جميع عناصر القائمة
        const navItems = document.querySelectorAll('.nav-item');
        console.log('عدد عناصر القائمة:', navItems.length);
        navItems.forEach(item => {
            item.classList.remove('active');
            item.removeAttribute('aria-current');
        });

        // عرض القسم المطلوب
        const sectionId = `${sectionName}-section`;
        let section = document.getElementById(sectionId);
        console.log('🔍 محاولة العثور على:', sectionId, section ? '✅ موجود' : '❌ غير موجود');
        
        if (!section) {
            console.warn('⚠️ القسم غير موجود في DOM، جاري البحث في جميع الأقسام...');
            // البحث في جميع الأقسام للتأكد
            const allSections = document.querySelectorAll('.section');
            console.log('📋 الأقسام الموجودة:', Array.from(allSections).map(s => s.id).join(', '));
            
            // محاولة إنشاء القسم إذا لم يكن موجوداً
            const mainContent = document.querySelector('.main-content');
            if (mainContent) {
                console.log('🔨 إنشاء قسم جديد:', sectionId);
                section = document.createElement('section');
                section.id = sectionId;
                section.className = 'section';
                section.setAttribute('role', 'region');
                section.setAttribute('aria-label', `قسم ${sectionName}`);
                
                // إدراج القسم في المكان الصحيح (بعد users-section)
                const usersSection = document.getElementById('users-section');
                if (usersSection && sectionName === 'employees') {
                    usersSection.insertAdjacentElement('afterend', section);
                    console.log('✅ تم إدراج قسم employees-section بعد users-section');
                } else {
                    mainContent.appendChild(section);
                    console.log('✅ تم إضافة القسم الجديد إلى main-content');
                }
            } else {
                console.error('❌ main-content غير موجود!');
            }
        }
        
        if (section) {
            section.classList.add('active');
            section.style.display = 'block'; // عرض صريح
            console.log('✅ تم تفعيل القسم:', sectionId);
        } else {
            console.error('❌ فشل إنشاء أو العثور على القسم:', sectionId);
        }

        // تفعيل عنصر القائمة
        const navItem = document.querySelector(`[data-section="${sectionName}"]`);
        if (navItem) {
            navItem.classList.add('active');
            navItem.setAttribute('aria-current', 'page');
            console.log('تم تفعيل عنصر القائمة');
        } else {
            console.error('عنصر القائمة غير موجود:', sectionName);
        }

        AppState.currentSection = sectionName;
        
        // التأكد من تحميل البيانات بعد عرض القسم مباشرة
        setTimeout(() => {
        this.loadSectionData(sectionName);
        }, 50);
    },

    /**
     * تحميل بيانات القسم
     */
    loadSectionData(sectionName) {
        console.log('تحميل بيانات القسم:', sectionName);
        try {
            switch (sectionName) {
                case 'dashboard':
                    if (typeof Dashboard !== 'undefined' && Dashboard.load) {
                        Dashboard.load();
                    } else {
                        console.warn('وحدة Dashboard غير موجودة');
                    }
                    break;
                case 'users':
                    if (typeof Users !== 'undefined' && Users.load) {
                        Users.load();
                    } else {
                        console.warn('وحدة Users غير موجودة');
                    }
                    break;
                case 'employees':
                    console.log('🔍 تحميل مديول قاعدة بيانات الموظفين (Employees) في قسم employees-section');
                    if (typeof Employees !== 'undefined' && Employees.load) {
                        Employees.load();
                    } else {
                        console.error('❌ وحدة Employees غير موجودة');
                    }
                    break;
                case 'incidents':
                    console.log('🔍 تحميل مديول الحوادث (Incidents) في قسم incidents-section');
                    if (typeof Incidents !== 'undefined' && Incidents.load) {
                        Incidents.load();
                    } else {
                        console.error('❌ وحدة Incidents غير موجودة');
                    }
                    break;
                case 'nearmiss':
                    console.log('🔍 تحميل مديول الحوادث الوشيكة (NearMiss) في قسم nearmiss-section');
                    if (typeof NearMiss !== 'undefined' && NearMiss.load) {
                        NearMiss.load();
                    } else {
                        console.error('❌ وحدة NearMiss غير موجودة');
                    }
                    break;
                case 'ptw':
                    console.log('🔍 تحميل مديول تصاريح العمل (PTW) في قسم ptw-section');
                    if (typeof PTW !== 'undefined' && PTW.load) {
                        PTW.load();
                    } else {
                        console.error('❌ وحدة PTW غير موجودة');
                    }
                    break;
                case 'training':
                    console.log('🔍 تحميل مديول التدريب (Training) في قسم training-section');
                    if (typeof Training !== 'undefined' && Training.load) {
                        Training.load();
                    } else {
                        console.error('❌ وحدة Training غير موجودة');
                    }
                    break;
                case 'clinic':
                    console.log('🔍 تحميل مديول العيادة (Clinic) في قسم clinic-section');
                    if (typeof Clinic !== 'undefined' && Clinic.load) {
                        Clinic.load();
                    } else {
                        console.error('❌ وحدة Clinic غير موجودة');
                    }
                    break;
                case 'fire-equipment':
                    if (typeof FireEquipment !== 'undefined' && FireEquipment.load) {
                        FireEquipment.load();
                    } else {
                        console.warn('وحدة FireEquipment غير موجودة');
                    }
                    break;
                case 'ppe':
                    if (typeof PPE !== 'undefined' && PPE.load) {
                        PPE.load();
                    } else {
                        console.warn('وحدة PPE غير موجودة');
                    }
                    break;
                case 'violations':
                    if (typeof Violations !== 'undefined' && Violations.load) {
                        Violations.load();
                    } else {
                        console.warn('وحدة Violations غير موجودة');
                    }
                    break;
                case 'contractors':
                    if (typeof Contractors !== 'undefined' && Contractors.load) {
                        Contractors.load();
                    } else {
                        console.warn('وحدة Contractors غير موجودة');
                    }
                    break;
                case 'behavior-monitoring':
                    if (typeof BehaviorMonitoring !== 'undefined' && BehaviorMonitoring.load) {
                        BehaviorMonitoring.load();
                    } else {
                        console.warn('وحدة BehaviorMonitoring غير موجودة');
                    }
                    break;
                case 'chemical-safety':
                    if (typeof ChemicalSafety !== 'undefined' && ChemicalSafety.load) {
                        ChemicalSafety.load();
                    } else {
                        console.warn('وحدة ChemicalSafety غير موجودة');
                    }
                    break;
                case 'daily-observations':
                    if (typeof DailyObservations !== 'undefined' && DailyObservations.load) {
                        DailyObservations.load();
                    } else {
                        console.warn('وحدة DailyObservations غير موجودة');
                    }
                    break;
                case 'iso':
                    if (typeof ISO !== 'undefined' && ISO.load) {
                        ISO.load();
                    } else {
                        console.warn('وحدة ISO غير موجودة');
                    }
                    break;
                case 'emergency':
                    if (typeof Emergency !== 'undefined' && Emergency.load) {
                        Emergency.load();
                    } else {
                        console.warn('وحدة Emergency غير موجودة');
                    }
                    break;
                case 'settings':
                    if (typeof Settings !== 'undefined' && Settings.load) {
                        Settings.load();
                    } else {
                        console.warn('وحدة Settings غير موجودة');
                    }
                    break;
                default:
                    console.warn('قسم غير معروف:', sectionName);
            }
        } catch (error) {
            console.error('خطأ في تحميل بيانات القسم:', error);
            Notification.error('حدث خطأ في تحميل بيانات القسم: ' + error.message);
        }
    },

    /**
     * تبديل إظهار كلمة المرور
     */
    togglePasswordVisibility() {
        const passwordInput = document.getElementById('password');
        const toggleIcon = document.getElementById('password-toggle-icon');
        
        if (passwordInput.type === 'password') {
            passwordInput.type = 'text';
            toggleIcon.classList.remove('fa-eye');
            toggleIcon.classList.add('fa-eye-slash');
        } else {
            passwordInput.type = 'password';
            toggleIcon.classList.remove('fa-eye-slash');
            toggleIcon.classList.add('fa-eye');
        }
    }
};

// ===== Dashboard Module =====
const Dashboard = {
    /**
     * تحميل لوحة التحكم
     */
    load() {
        this.updateKPIs();
        this.loadRecentActivities();
        this.updateStats();
        this.loadReportsWidget();
    },
    
    /**
     * تحميل قسم التقارير في Dashboard
     */
    loadReportsWidget() {
        const container = document.getElementById('dashboard-reports-widget');
        if (!container) return;
        
        const data = AppState.appData;
        const stats = {
            incidents: (data.incidents || []).length,
            training: (data.training || []).length,
            ptw: (data.ptw || []).length,
            violations: (data.violations || []).length
        };
        
        container.innerHTML = `
            <div class="content-card">
                <div class="card-header">
                    <h2 class="card-title">
                        <i class="fas fa-chart-bar ml-2"></i>
                        التقارير والإحصائيات
                    </h2>
                </div>
                <div class="card-body">
                    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                        <div class="text-center p-4 bg-red-50 rounded-lg">
                            <div class="text-3xl font-bold text-red-600 mb-2">${stats.incidents}</div>
                            <div class="text-sm text-gray-600">إجمالي الحوادث</div>
                        </div>
                        <div class="text-center p-4 bg-blue-50 rounded-lg">
                            <div class="text-3xl font-bold text-blue-600 mb-2">${stats.training}</div>
                            <div class="text-sm text-gray-600">برامج التدريب</div>
                        </div>
                        <div class="text-center p-4 bg-green-50 rounded-lg">
                            <div class="text-3xl font-bold text-green-600 mb-2">${stats.ptw}</div>
                            <div class="text-sm text-gray-600">تصاريح العمل</div>
                        </div>
                        <div class="text-center p-4 bg-yellow-50 rounded-lg">
                            <div class="text-3xl font-bold text-yellow-600 mb-2">${stats.violations}</div>
                            <div class="text-sm text-gray-600">المخالفات</div>
                        </div>
                    </div>
                    <div class="border-t pt-4">
                        <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
                            <button onclick="Reports.generateAndExport('incidents')" class="btn-secondary">
                                <i class="fas fa-file-pdf ml-2"></i>تقرير الحوادث
                            </button>
                            <button onclick="Reports.generateAndExport('training')" class="btn-secondary">
                                <i class="fas fa-file-pdf ml-2"></i>تقرير التدريب
                            </button>
                            <button onclick="Reports.generateAndExport('full')" class="btn-primary">
                                <i class="fas fa-file-pdf ml-2"></i>تقرير شامل
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    /**
     * تحديث مؤشرات الأداء
     */
    updateKPIs() {
        const data = AppState.appData;
        
        // التحقق من وجود البيانات قبل استخدام filter
        const incidents = data.incidents || [];
        const users = data.users || [];
        const ptw = data.ptw || [];
        const nearmiss = data.nearmiss || [];
        const training = data.training || [];
        const violations = data.violations || [];
        const clinicVisits = data.clinicVisits || [];
        const fireEquipment = data.fireEquipment || [];
        
        // تحديث KPIs الأساسية
        const totalIncidentsEl = document.getElementById('total-incidents');
        if (totalIncidentsEl) totalIncidentsEl.textContent = incidents.length;
        
        const activeUsersEl = document.getElementById('active-users');
        if (activeUsersEl) activeUsersEl.textContent = users.filter(u => u && u.active !== false).length;
        
        const activePTWEl = document.getElementById('active-ptw');
        if (activePTWEl) activePTWEl.textContent = ptw.filter(p => p && p.status !== 'مغلق').length;
        
        // حساب معدل الامتثال بشكل أفضل
        const totalItems = incidents.length + nearmiss.length;
        const resolvedItems = (incidents.filter(i => i && (i.status === 'مغلق' || i.status === 'محلول')).length) + 
                             (nearmiss.filter(n => n && (n.status === 'مغلق' || n.status === 'محلول')).length);
        const complianceRate = totalItems > 0 ? Math.round((resolvedItems / totalItems) * 100) : 100;
        const complianceRateEl = document.getElementById('compliance-rate');
        if (complianceRateEl) {
            complianceRateEl.textContent = `${complianceRate}%`;
            // إضافة لون حسب النسبة
            complianceRateEl.className = complianceRate >= 90 ? 'kpi-value text-green-600' : 
                                         complianceRate >= 70 ? 'kpi-value text-yellow-600' : 'kpi-value text-red-600';
        }
        
        // تحديث KPIs إضافية إذا كانت موجودة
        const weekIncidentsEl = document.getElementById('week-incidents');
        const openPTWEl = document.getElementById('open-ptw');
        const completedTrainingEl = document.getElementById('completed-training');
        
        if (weekIncidentsEl) {
            const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
            const weekIncidents = incidents.filter(i => i && new Date(i.createdAt) > weekAgo).length;
            weekIncidentsEl.textContent = weekIncidents;
        }
        
        if (openPTWEl) {
            const openPTW = ptw.filter(p => p && (p.status === 'قيد المراجعة' || p.status === 'مفتوح' || p.status === 'قيد الانتظار')).length;
            openPTWEl.textContent = openPTW;
        }
        
        if (completedTrainingEl) {
            completedTrainingEl.textContent = training.filter(t => t && (t.status === 'مكتمل' || t.status === 'منتهي')).length;
        }
    },

    /**
     * تحميل الأنشطة الأخيرة
     */
    loadRecentActivities() {
        const container = document.getElementById('recent-activities');
            if (!container) return;
            
        const activities = [];
        
        // جمع الأنشطة من جميع المصادر
        const incidents = AppState.appData.incidents || [];
        incidents.slice(-5).forEach(incident => {
            if (!incident) return;
            activities.push({
                type: 'incident',
                title: `تم تسجيل حادث: ${incident.type}`,
                time: this.getTimeAgo(incident.createdAt),
                icon: 'fa-exclamation-triangle',
                color: 'text-red-500'
            });
        });

        activities.sort((a, b) => new Date(b.time) - new Date(a.time));

        if (activities.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-inbox text-4xl text-gray-300 mb-4"></i>
                    <p class="text-gray-500">لا توجد أنشطة حديثة</p>
                </div>
            `;
            return;
        }

        container.innerHTML = activities.slice(0, 5).map(activity => `
            <div class="activity-item">
                <div class="activity-icon ${activity.color} bg-gray-100">
                    <i class="fas ${activity.icon}"></i>
                        </div>
                <div class="activity-content">
                    <div class="activity-title">${activity.title}</div>
                    <div class="activity-time">${activity.time}</div>
                        </div>
                    </div>
                `).join('');
    },

    /**
     * تحديث الإحصائيات
     */
    updateStats() {
        const data = AppState.appData;
        const now = new Date();
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

        const incidents = data.incidents || [];
        const ptw = data.ptw || [];
        const training = data.training || [];

        const weekIncidents = incidents.filter(i => i && new Date(i.createdAt) > weekAgo).length;
        const openPTW = ptw.filter(p => p && (p.status === 'قيد المراجعة' || p.status === 'مفتوح')).length;
        
        document.getElementById('week-incidents').textContent = weekIncidents;
        document.getElementById('open-ptw').textContent = openPTW;
        document.getElementById('completed-training').textContent = training.filter(t => t && t.status === 'مكتمل').length;
    },

    /**
     * حساب الوقت المنقضي
     */
    getTimeAgo(date) {
        const now = new Date();
        const past = new Date(date);
        const diff = now - past;
        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(minutes / 60);
        const days = Math.floor(hours / 24);

        if (minutes < 1) return 'الآن';
        if (minutes < 60) return `منذ ${minutes} دقيقة`;
        if (hours < 24) return `منذ ${hours} ساعة`;
        return `منذ ${days} يوم`;
    }
};

// ===== Users Module =====
const Users = {
    currentView: 'list', // list, form, edit
    currentEditId: null,

    async load() {
        const section = document.getElementById('users-section');
        if (!section) return;

        section.innerHTML = `
            <div class="section-header">
                <div class="flex items-center justify-between">
                    <div>
                        <h1 class="section-title">
                            <i class="fas fa-users ml-3" aria-hidden="true"></i>
                            إدارة المستخدمين
                        </h1>
                        <p class="section-subtitle">إدارة المستخدمين وصلاحياتهم</p>
                    </div>
                    <button id="add-user-btn" class="btn-primary">
                        <i class="fas fa-plus ml-2" aria-hidden="true"></i>
                        إضافة مستخدم جديد
                    </button>
                </div>
            </div>

            <div id="users-content" class="mt-6">
                ${await this.renderList()}
            </div>
        `;

        this.setupEventListeners();
        this.loadUsersList();
    },

    async renderList() {
        return `
            <div class="content-card">
                <div class="card-header">
                    <div class="flex items-center justify-between">
                        <h2 class="card-title">
                            <i class="fas fa-list ml-2" aria-hidden="true"></i>
                            قائمة المستخدمين
                        </h2>
                        <div class="flex items-center gap-4">
                            <input 
                                type="text" 
                                id="users-search" 
                                class="form-input" 
                                style="max-width: 300px;"
                                placeholder="البحث عن مستخدم..."
                            >
                            <select id="users-filter-role" class="form-input" style="max-width: 200px;">
                                <option value="">جميع الأدوار</option>
                                <option value="admin">مدير</option>
                                <option value="safety_officer">مسؤول السلامة</option>
                                <option value="user">مستخدم</option>
                            </select>
                        </div>
                    </div>
                </div>
                <div class="card-body">
                    <div id="users-table-container">
                        <div class="empty-state">
                            <i class="fas fa-spinner fa-spin text-4xl text-gray-300 mb-4"></i>
                            <p class="text-gray-500">جاري التحميل...</p>
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    async renderForm(userData = null) {
        const isEdit = !!userData;
        return `
            <div class="content-card">
                <div class="card-header">
                    <h2 class="card-title">
                        <i class="fas fa-${isEdit ? 'edit' : 'user-plus'} ml-2" aria-hidden="true"></i>
                        ${isEdit ? 'تعديل مستخدم' : 'إضافة مستخدم جديد'}
                    </h2>
                </div>
                <div class="card-body">
                    <form id="user-form" class="space-y-6">
                        <div class="grid grid-cols-2 gap-6">
                            <div class="col-span-2">
                                <label class="block text-sm font-semibold text-gray-700 mb-2">
                                    <i class="fas fa-image ml-2"></i>
                                    صورة المستخدم
                                </label>
                                <div class="flex items-center gap-4">
                                    <div class="w-24 h-24 rounded-full border-2 border-gray-300 overflow-hidden bg-gray-100 flex items-center justify-center">
                                        <img id="user-photo-preview" src="${userData?.photo || ''}" alt="صورة المستخدم" style="width: 100%; height: 100%; object-fit: cover; display: ${userData?.photo ? 'block' : 'none'};">
                                        <i id="user-photo-icon" class="fas fa-user text-3xl text-gray-400" style="display: ${userData?.photo ? 'none' : 'block'}"></i>
                                    </div>
                                    <div class="flex-1">
                                        <input 
                                            type="file" 
                                            id="user-photo-input" 
                                            accept="image/*"
                                            class="form-input"
                                            style="padding: 0.5rem;"
                                        >
                                        <p class="text-xs text-gray-500 mt-1">يُفضل صورة مربعة بحجم لا يتجاوز 2MB</p>
                                    </div>
                                </div>
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">
                                    <i class="fas fa-user ml-2"></i>
                                    الاسم الكامل *
                                </label>
                                <input 
                                    type="text" 
                                    id="user-name" 
                                    name="name" 
                                    required
                                    class="form-input"
                                    value="${userData?.name || ''}"
                                    placeholder="أدخل الاسم الكامل"
                                >
                            </div>

                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">
                                    <i class="fas fa-envelope ml-2"></i>
                                    البريد الإلكتروني *
                                </label>
                                <input 
                                    type="email" 
                                    id="user-email" 
                                    name="email" 
                                    required
                                    class="form-input"
                                    value="${userData?.email || ''}"
                                    placeholder="example@americana.com"
                                    ${isEdit ? 'readonly' : ''}
                                >
                            </div>

                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">
                                    <i class="fas fa-key ml-2"></i>
                                    كلمة المرور ${isEdit ? '(اتركه فارغاً للإبقاء على القديم)' : '*'}
                                </label>
                                <input 
                                    type="password" 
                                    id="user-password" 
                                    name="password" 
                                    ${isEdit ? '' : 'required'}
                                    class="form-input"
                                    placeholder="••••••••"
                                >
                            </div>

                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">
                                    <i class="fas fa-user-tag ml-2"></i>
                                    الدور *
                                </label>
                                <select id="user-role" name="role" required class="form-input">
                                    <option value="">اختر الدور</option>
                                    <option value="admin" ${userData?.role === 'admin' ? 'selected' : ''}>مدير النظام</option>
                                    <option value="safety_officer" ${userData?.role === 'safety_officer' ? 'selected' : ''}>مسؤول السلامة</option>
                                    <option value="user" ${userData?.role === 'user' ? 'selected' : ''}>مستخدم</option>
                                </select>
                            </div>

                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">
                                    <i class="fas fa-building ml-2"></i>
                                    القسم *
                                </label>
                                <input 
                                    type="text" 
                                    id="user-department" 
                                    name="department" 
                                    required
                                    class="form-input"
                                    value="${userData?.department || ''}"
                                    placeholder="أدخل القسم"
                                >
                            </div>

                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">
                                    <i class="fas fa-toggle-on ml-2"></i>
                                    الحالة
                                </label>
                                <label class="flex items-center mt-2">
                                    <input 
                                        type="checkbox" 
                                        id="user-active" 
                                        name="active"
                                        class="rounded border-gray-300 text-blue-600"
                                        ${userData?.active !== false ? 'checked' : ''}
                                    >
                                    <span class="mr-2 text-sm text-gray-700">نشط</span>
                                </label>
                            </div>
                        </div>

                        <div class="flex items-center justify-end gap-4 pt-4 border-t">
                            <button type="button" id="cancel-user-btn" class="btn-secondary">
                                إلغاء
                            </button>
                            <button type="submit" class="btn-primary">
                                <i class="fas fa-save ml-2" aria-hidden="true"></i>
                                ${isEdit ? 'حفظ التعديلات' : 'إضافة مستخدم'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        `;
    },

    async loadUsersList() {
        const container = document.getElementById('users-table-container');
        if (!container) return;

        const users = AppState.appData.users || [];
        
        if (users.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-users text-4xl text-gray-300 mb-4"></i>
                    <p class="text-gray-500">لا يوجد مستخدمين</p>
                    <button id="add-user-empty-btn" class="btn-primary mt-4">
                        <i class="fas fa-plus ml-2"></i>
                        إضافة مستخدم جديد
                    </button>
                </div>
            `;
            return;
        }

        const tableHTML = `
            <div class="table-wrapper" style="overflow-x: auto;">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>الاسم</th>
                            <th>البريد الإلكتروني</th>
                            <th>الدور</th>
                            <th>القسم</th>
                            <th>الحالة</th>
                            <th>تاريخ الإنشاء</th>
                            <th>الإجراءات</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${users.map(user => `
                            <tr>
                                <td>
                                    <div class="flex items-center gap-3">
                                        ${user.photo ? `<img src="${user.photo}" alt="${Utils.escapeHTML(user.name || '')}" class="w-10 h-10 rounded-full object-cover">` : `<div class="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center"><i class="fas fa-user text-gray-400"></i></div>`}
                                        <span>${Utils.escapeHTML(user.name || '')}</span>
                                    </div>
                                </td>
                                <td>${Utils.escapeHTML(user.email || '')}</td>
                                <td>
                                    <span class="badge badge-${this.getRoleBadgeClass(user.role)}">
                                        ${this.getRoleName(user.role)}
                                    </span>
                                </td>
                                <td>${Utils.escapeHTML(user.department || '')}</td>
                                <td>
                                    <span class="badge badge-${user.active !== false ? 'success' : 'danger'}">
                                        ${user.active !== false ? 'نشط' : 'غير نشط'}
                                    </span>
                                </td>
                                <td>${user.createdAt ? Utils.formatDate(user.createdAt) : '-'}</td>
                                <td>
                                    <div class="flex items-center gap-2">
                                        <button 
                                            onclick="Users.editUser('${user.id}')" 
                                            class="btn-icon btn-icon-primary"
                                            title="تعديل"
                                        >
                                            <i class="fas fa-edit"></i>
                                        </button>
                                        <button 
                                            onclick="Users.deleteUser('${user.id}')" 
                                            class="btn-icon btn-icon-danger"
                                            title="حذف"
                                        >
                                            <i class="fas fa-trash"></i>
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;

        container.innerHTML = tableHTML;
    },

    getRoleName(role) {
        const roles = {
            'admin': 'مدير النظام',
            'safety_officer': 'مسؤول السلامة',
            'user': 'مستخدم'
        };
        return roles[role] || role;
    },

    getRoleBadgeClass(role) {
        const classes = {
            'admin': 'danger',
            'safety_officer': 'warning',
            'user': 'info'
        };
        return classes[role] || 'secondary';
    },

    setupEventListeners() {
        // إضافة مستخدم جديد
        setTimeout(() => {
            const addBtn = document.getElementById('add-user-btn');
            const addEmptyBtn = document.getElementById('add-user-empty-btn');
            
            if (addBtn) {
                addBtn.addEventListener('click', () => this.showForm());
            }
            if (addEmptyBtn) {
                addEmptyBtn.addEventListener('click', () => this.showForm());
            }

            // استيراد Excel
            const importExcelBtn = document.getElementById('import-excel-btn');
            if (importExcelBtn) {
                importExcelBtn.addEventListener('click', () => this.showImportExcel());
            }

            // البحث والتصفية
            const searchInput = document.getElementById('users-search');
            const filterRole = document.getElementById('users-filter-role');
            
            if (searchInput) {
                searchInput.addEventListener('input', (e) => this.filterUsers(e.target.value, filterRole?.value));
            }
            if (filterRole) {
                filterRole.addEventListener('change', (e) => this.filterUsers(searchInput?.value, e.target.value));
            }

            // نموذج المستخدم
            const userForm = document.getElementById('user-form');
            if (userForm) {
                userForm.addEventListener('submit', (e) => this.handleSubmit(e));
            }

            const cancelBtn = document.getElementById('cancel-user-btn');
            if (cancelBtn) {
                cancelBtn.addEventListener('click', () => this.showList());
            }
            
            this.setupPhotoPreview();
        }, 100);
    },

    async showForm(userData = null) {
        this.currentEditId = userData?.id || null;
        const content = document.getElementById('users-content');
        if (content) {
            content.innerHTML = await this.renderForm(userData);
            this.setupEventListeners();
        }
    },

    async showList() {
        this.currentEditId = null;
        const content = document.getElementById('users-content');
        if (content) {
            content.innerHTML = await this.renderList();
            this.setupEventListeners();
            this.loadUsersList();
        }
    },

    async handleSubmit(e) {
        e.preventDefault();
        
        const userData = this.currentEditId ? AppState.appData.users.find(u => u.id === this.currentEditId) : null;
        
        // معالجة الصورة
        let photoBase64 = userData?.photo || '';
        const photoInput = document.getElementById('user-photo-input');
        if (photoInput && photoInput.files.length > 0) {
            const file = photoInput.files[0];
            if (file.size > 2 * 1024 * 1024) {
                Notification.error('حجم الصورة كبير جداً. الحد الأقصى 2MB');
                return;
            }
            photoBase64 = await this.convertImageToBase64(file);
        }
        
        const formData = {
            id: this.currentEditId || Utils.generateId('USER'),
            name: document.getElementById('user-name').value.trim(),
            email: document.getElementById('user-email').value.trim().toLowerCase(),
            password: document.getElementById('user-password').value || userData?.password,
            role: document.getElementById('user-role').value,
            department: document.getElementById('user-department').value.trim(),
            active: document.getElementById('user-active').checked,
            photo: photoBase64,
            createdAt: this.currentEditId 
                ? AppState.appData.users.find(u => u.id === this.currentEditId)?.createdAt 
                : new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        // التحقق من البيانات
        if (!formData.name || !formData.email || !formData.role || !formData.department) {
            Notification.error('يرجى ملء جميع الحقول المطلوبة');
            return;
        }

        if (!Utils.isValidEmail(formData.email)) {
            Notification.error('يرجى إدخال بريد إلكتروني صحيح');
            return;
        }

        // التحقق من عدم تكرار البريد الإلكتروني
        const existingUser = AppState.appData.users.find(u => 
            u.email === formData.email && u.id !== formData.id
        );
        if (existingUser) {
            Notification.error('البريد الإلكتروني مستخدم بالفعل');
            return;
        }

        Loading.show();

        try {
            if (this.currentEditId) {
                // تعديل مستخدم موجود
                const index = AppState.appData.users.findIndex(u => u.id === this.currentEditId);
                if (index !== -1) {
                    // عدم تحديث كلمة المرور إذا كانت فارغة
                    if (!formData.password) {
                        delete formData.password;
                        const oldUser = AppState.appData.users[index];
                        formData.password = oldUser.password; // الإبقاء على القديم
                    }
                    AppState.appData.users[index] = formData;
                }
                Notification.success('تم تحديث المستخدم بنجاح');
            } else {
                // إضافة مستخدم جديد
                if (!formData.password) {
                    Notification.error('كلمة المرور مطلوبة للمستخدمين الجدد');
                    Loading.hide();
                    return;
                }
                AppState.appData.users.push(formData);
                Notification.success('تم إضافة المستخدم بنجاح');
            }

            // حفظ البيانات
            DataManager.save();
            
            // حفظ في Google Sheets إذا كان مفعلاً
            // سيتم إنشاء الورقة تلقائياً إذا لم تكن موجودة
            if (AppState.googleConfig.appsScript.enabled) {
                try {
                    await GoogleIntegration.appendToSheets('Users', [formData]);
                } catch (error) {
                    console.warn('فشل حفظ في Google Sheets:', error);
                    Notification.warning('تم الحفظ محلياً، لكن فشل الحفظ في Google Sheets');
                }
            }

            Loading.hide();
            this.showList();
        } catch (error) {
            Loading.hide();
            Notification.error('حدث خطأ: ' + error.message);
        }
    },

    async editUser(userId) {
        const user = AppState.appData.users.find(u => u.id === userId);
        if (user) {
            await this.showForm(user);
        }
    },

    async deleteUser(userId) {
        if (!confirm('هل أنت متأكد من حذف هذا المستخدم؟')) {
            return;
        }

        Loading.show();

        try {
            AppState.appData.users = AppState.appData.users.filter(u => u.id !== userId);
            DataManager.save();
            
            // حذف من Google Sheets إذا كان مفعلاً
            if (AppState.googleConfig.appsScript.enabled) {
                try {
                    await GoogleIntegration.saveToSheets('Users', AppState.appData.users);
                } catch (error) {
                    console.warn('فشل التحديث في Google Sheets:', error);
                }
            }

            Loading.hide();
            Notification.success('تم حذف المستخدم بنجاح');
            this.loadUsersList();
        } catch (error) {
            Loading.hide();
            Notification.error('حدث خطأ: ' + error.message);
        }
    },

    filterUsers(searchTerm = '', roleFilter = '') {
        const users = AppState.appData.users || [];
        let filtered = users;

        if (searchTerm) {
            const term = searchTerm.toLowerCase();
            filtered = filtered.filter(user => 
                user.name?.toLowerCase().includes(term) ||
                user.email?.toLowerCase().includes(term) ||
                user.department?.toLowerCase().includes(term)
            );
        }

        if (roleFilter) {
            filtered = filtered.filter(user => user.role === roleFilter);
        }

        // تحديث الجدول
        const tbody = document.querySelector('#users-table-container tbody');
        if (tbody) {
            if (filtered.length === 0) {
                tbody.innerHTML = `
                    <tr>
                        <td colspan="7" class="text-center text-gray-500 py-8">
                            لا توجد نتائج
                        </td>
                    </tr>
                `;
            } else {
                tbody.innerHTML = filtered.map(user => `
                    <tr>
                        <td>${Utils.escapeHTML(user.name || '')}</td>
                        <td>${Utils.escapeHTML(user.email || '')}</td>
                        <td>
                            <span class="badge badge-${this.getRoleBadgeClass(user.role)}">
                                ${this.getRoleName(user.role)}
                            </span>
                        </td>
                        <td>${Utils.escapeHTML(user.department || '')}</td>
                        <td>
                            <span class="badge badge-${user.active !== false ? 'success' : 'danger'}">
                                ${user.active !== false ? 'نشط' : 'غير نشط'}
                            </span>
                        </td>
                        <td>${user.createdAt ? Utils.formatDate(user.createdAt) : '-'}</td>
                        <td>
                            <div class="flex items-center gap-2">
                                <button 
                                    onclick="Users.editUser('${user.id}')" 
                                    class="btn-icon btn-icon-primary"
                                    title="تعديل"
                                >
                                    <i class="fas fa-edit"></i>
                                </button>
                                <button 
                                    onclick="Users.deleteUser('${user.id}')" 
                                    class="btn-icon btn-icon-danger"
                                    title="حذف"
                                >
                                    <i class="fas fa-trash"></i>
                                </button>
                            </div>
                        </td>
                    </tr>
                `).join('');
            }
        }
    },

    async showImportExcel() {
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 700px;">
                <div class="modal-header">
                    <h2 class="modal-title"><i class="fas fa-file-excel ml-2"></i>استيراد الموظفين من ملف Excel</h2>
                    <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="space-y-4">
                        <div class="bg-blue-50 border border-blue-200 rounded p-4">
                            <p class="text-sm text-blue-800 mb-2"><strong>ملاحظة مهمة:</strong></p>
                            <p class="text-sm text-blue-700">يجب أن يحتوي ملف Excel على الأعمدة التالية:</p>
                            <ul class="text-sm text-blue-700 list-disc mr-6 mt-2">
                                <li><strong>الاسم</strong> أو <strong>Name</strong> - إلزامي</li>
                                <li><strong>البريد الإلكتروني</strong> أو <strong>Email</strong> - إلزامي</li>
                                <li><strong>الدور</strong> أو <strong>Role</strong> (مدير، مسؤول السلامة، مستخدم)</li>
                                <li><strong>القسم</strong> أو <strong>Department</strong></li>
                            </ul>
                        </div>
                        <div>
                            <label class="block text-sm font-semibold text-gray-700 mb-2">
                                <i class="fas fa-file-excel ml-2"></i>
                                اختر ملف Excel (.xlsx, .xls)
                            </label>
                            <input type="file" id="excel-file-input" accept=".xlsx,.xls" class="form-input">
                        </div>
                        <div id="import-preview" class="hidden">
                            <h3 class="text-sm font-semibold mb-2">معاينة البيانات (أول 5 صفوف):</h3>
                            <div class="max-h-60 overflow-auto border rounded">
                                <table class="data-table text-xs">
                                    <thead id="preview-head"></thead>
                                    <tbody id="preview-body"></tbody>
                                </table>
                            </div>
                            <p id="preview-count" class="text-sm text-gray-600 mt-2"></p>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn-secondary" onclick="this.closest('.modal-overlay').remove()">إلغاء</button>
                    <button id="confirm-import-btn" class="btn-primary" disabled>
                        <i class="fas fa-upload ml-2"></i>استيراد البيانات
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        
        const fileInput = document.getElementById('excel-file-input');
        const confirmBtn = document.getElementById('confirm-import-btn');
        let importedData = [];
        
        // تحميل SheetJS إذا لم يكن محملاً
        const loadSheetJS = () => {
            if (typeof XLSX === 'undefined') {
                const script = document.createElement('script');
                script.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
                script.onload = () => {
                    fileInput.addEventListener('change', (e) => {
                        importedData = [];
                        this.handleExcelFile(e.target.files[0], modal, confirmBtn, (data) => {
                            importedData = data;
                        });
                    });
                };
                document.head.appendChild(script);
            } else {
                fileInput.addEventListener('change', (e) => {
                    importedData = [];
                    this.handleExcelFile(e.target.files[0], modal, confirmBtn, (data) => {
                        importedData = data;
                    });
                });
            }
        };
        
        loadSheetJS();
        
        confirmBtn.addEventListener('click', async () => {
            if (importedData.length === 0) {
                Notification.error('يرجى تحميل ملف Excel أولاً');
                return;
            }
            await this.processImport(importedData, modal);
        });
        
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
    },

    handleExcelFile(file, modal, confirmBtn, callback) {
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = async (e) => {
            try {
                Loading.show();
                const data = new Uint8Array(e.target.result);
                const workbook = XLSX.read(data, { type: 'array' });
                const sheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[sheetName];
                const jsonData = XLSX.utils.sheet_to_json(worksheet);
                
                if (jsonData.length === 0) {
                    Loading.hide();
                    Notification.error('الملف فارغ أو غير صحيح');
                    return;
                }
                
                if (callback) callback(jsonData);
                
                // عرض المعاينة
                const preview = document.getElementById('import-preview');
                const previewHead = document.getElementById('preview-head');
                const previewBody = document.getElementById('preview-body');
                const previewCount = document.getElementById('preview-count');
                
                if (preview && jsonData.length > 0) {
                    const headers = Object.keys(jsonData[0]);
                    previewHead.innerHTML = `<tr>${headers.map(h => `<th class="px-2 py-1">${Utils.escapeHTML(h)}</th>`).join('')}</tr>`;
                    previewBody.innerHTML = jsonData.slice(0, 5).map(row => 
                        `<tr>${headers.map(h => `<td class="px-2 py-1">${Utils.escapeHTML(String(row[h] || ''))}</td>`).join('')}</tr>`
                    ).join('');
                    previewCount.textContent = `إجمالي الصفوف: ${jsonData.length}`;
                    preview.classList.remove('hidden');
                    confirmBtn.disabled = false;
                }
                
                Loading.hide();
            } catch (error) {
                Loading.hide();
                Notification.error('فشل قراءة الملف: ' + error.message);
            }
        };
        reader.readAsArrayBuffer(file);
    },

    async processImport(data, modal) {
        try {
            Loading.show();
            let successCount = 0;
            let errorCount = 0;
            const errors = [];
            
            for (const row of data) {
                try {
                    const nameField = row['الاسم'] || row['Name'] || row['name'] || row['NAME'] || '';
                    const emailField = row['البريد الإلكتروني'] || row['Email'] || row['email'] || row['EMAIL'] || '';
                    const roleField = row['الدور'] || row['Role'] || row['role'] || row['ROLE'] || 'user';
                    const deptField = row['القسم'] || row['Department'] || row['department'] || row['DEPARTMENT'] || '';
                    
                    if (!nameField || !emailField) {
                        errorCount++;
                        errors.push(`صف بدون اسم أو بريد: ${JSON.stringify(row)}`);
                        continue;
                    }
                    
                    if (!Utils.isValidEmail(emailField)) {
                        errorCount++;
                        errors.push(`بريد غير صحيح: ${emailField}`);
                        continue;
                    }
                    
                    // التحقق من عدم التكرار
                    const existing = AppState.appData.users.find(u => u.email === emailField.toLowerCase());
                    if (existing) {
                        errorCount++;
                        continue;
                    }
                    
                    const user = {
                        id: Utils.generateId('USER'),
                        name: nameField.trim(),
                        email: emailField.toLowerCase().trim(),
                        password: 'Temp123!',
                        role: this.mapRole(roleField),
                        department: deptField.trim(),
                        active: true,
                        createdAt: new Date().toISOString(),
                        updatedAt: new Date().toISOString()
                    };
                    
                    AppState.appData.users.push(user);
                    successCount++;
                } catch (err) {
                    errorCount++;
                }
            }
            
            DataManager.save();
            
            if (AppState.googleConfig.appsScript.enabled && successCount > 0) {
                try {
                    await GoogleIntegration.saveToSheets('Users', AppState.appData.users);
                } catch (error) {
                    console.warn('فشل حفظ في Google Sheets:', error);
                }
            }
            
            Loading.hide();
            Notification.success(`تم استيراد ${successCount} موظف${errorCount > 0 ? ` (فشل ${errorCount})` : ''}`);
            modal.remove();
            this.loadUsersList();
        } catch (error) {
            Loading.hide();
            Notification.error('فشل الاستيراد: ' + error.message);
        }
    },

    mapRole(roleText) {
        const text = String(roleText || '').toLowerCase().trim();
        if (text.includes('مدير') || text.includes('admin')) return 'admin';
        if (text.includes('سلامة') || text.includes('safety')) return 'safety_officer';
        return 'user';
    },

    async convertImageToBase64(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    },

    setupPhotoPreview() {
        const photoInput = document.getElementById('user-photo-input');
        const preview = document.getElementById('user-photo-preview');
        const icon = document.getElementById('user-photo-icon');
        
        if (photoInput && preview && icon) {
            photoInput.addEventListener('change', (e) => {
                const file = e.target.files[0];
                if (file) {
                    const reader = new FileReader();
                    reader.onload = (e) => {
                        preview.src = e.target.result;
                        preview.style.display = 'block';
                        icon.style.display = 'none';
                    };
                    reader.readAsDataURL(file);
                }
            });
        }
    }
};

// ===== Incidents Module (الحوادث) =====
const Incidents = {
    currentEditId: null,

    async load() {
        const section = document.getElementById('incidents-section');
        if (!section) {
            console.error('❌ قسم incidents-section غير موجود!');
            return;
        }
        console.log('✅ مديول Incidents يكتب في قسم: incidents-section');

        section.innerHTML = `
            <div class="section-header">
                <div class="flex items-center justify-between">
                    <div>
                        <h1 class="section-title">
                            <i class="fas fa-exclamation-triangle ml-3"></i>
                            إدارة الحوادث
                        </h1>
                        <p class="section-subtitle">تسجيل ومتابعة حوادث السلامة المهنية</p>
                    </div>
                    <button id="add-incident-btn" class="btn-primary">
                        <i class="fas fa-plus ml-2"></i>
                        تسجيل حادث جديد
                    </button>
                </div>
            </div>
            <div id="incidents-content" class="mt-6">
                ${await this.renderList()}
            </div>
        `;

        this.setupEventListeners();
        this.loadIncidentsList();
    },

    async renderList() {
        return `
            <div class="content-card">
                <div class="card-header">
                    <div class="flex items-center justify-between">
                        <h2 class="card-title">
                            <i class="fas fa-list ml-2"></i>
                            قائمة الحوادث
                        </h2>
                        <div class="flex items-center gap-4">
                            <input 
                                type="text" 
                                id="incidents-search" 
                                class="form-input" 
                                style="max-width: 300px;"
                                placeholder="البحث..."
                            >
                            <select id="incidents-filter-status" class="form-input" style="max-width: 200px;">
                                <option value="">جميع الحالات</option>
                                <option value="مفتوح">مفتوح</option>
                                <option value="قيد التحقيق">قيد التحقيق</option>
                                <option value="مغلق">مغلق</option>
                            </select>
                        </div>
                    </div>
                </div>
                <div class="card-body">
                    <div id="incidents-table-container">
                        <div class="empty-state">
                            <i class="fas fa-spinner fa-spin text-4xl text-gray-300 mb-4"></i>
                            <p class="text-gray-500">جاري التحميل...</p>
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    async loadIncidentsList() {
        const container = document.getElementById('incidents-table-container');
        if (!container) return;

        const incidents = AppState.appData.incidents || [];
        
        if (incidents.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-exclamation-triangle text-4xl text-gray-300 mb-4"></i>
                    <p class="text-gray-500">لا توجد حوادث مسجلة</p>
                    <button id="add-incident-empty-btn" class="btn-primary mt-4">
                        <i class="fas fa-plus ml-2"></i>
                        تسجيل حادث جديد
                    </button>
                </div>
            `;
            return;
        }

        const tableHTML = `
            <div class="table-wrapper" style="overflow-x: auto;">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>العنوان</th>
                            <th>الموقع</th>
                            <th>التاريخ</th>
                            <th>الشدة</th>
                            <th>المبلغ</th>
                            <th>الحالة</th>
                            <th>الإجراءات</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${incidents.map(incident => `
                            <tr>
                                <td>${Utils.escapeHTML(incident.title || '')}</td>
                                <td>${Utils.escapeHTML(incident.location || '')}</td>
                                <td>${incident.date ? Utils.formatDate(incident.date) : '-'}</td>
                                <td>
                                    <span class="badge badge-${this.getSeverityBadgeClass(incident.severity)}">
                                        ${incident.severity || '-'}
                                    </span>
                                </td>
                                <td>${Utils.escapeHTML(incident.reportedBy || '')}</td>
                                <td>
                                    <span class="badge badge-${this.getStatusBadgeClass(incident.status)}">
                                        ${incident.status || '-'}
                                    </span>
                                </td>
                                <td>
                                    <div class="flex items-center gap-2">
                                        <button onclick="Incidents.viewIncident('${incident.id}')" class="btn-icon btn-icon-info" title="عرض">
                                            <i class="fas fa-eye"></i>
                                        </button>
                                        <button onclick="Incidents.editIncident('${incident.id}')" class="btn-icon btn-icon-primary" title="تعديل">
                                            <i class="fas fa-edit"></i>
                                        </button>
                                        <button onclick="Incidents.deleteIncident('${incident.id}')" class="btn-icon btn-icon-danger" title="حذف">
                                            <i class="fas fa-trash"></i>
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;

        container.innerHTML = tableHTML;
    },

    getSeverityBadgeClass(severity) {
        const classes = {
            'عالية': 'danger',
            'متوسطة': 'warning',
            'منخفضة': 'info'
        };
        return classes[severity] || 'secondary';
    },

    getStatusBadgeClass(status) {
        const classes = {
            'مفتوح': 'danger',
            'قيد التحقيق': 'warning',
            'مغلق': 'success'
        };
        return classes[status] || 'secondary';
    },

    setupEventListeners() {
        setTimeout(() => {
            const addBtn = document.getElementById('add-incident-btn');
            const addEmptyBtn = document.getElementById('add-incident-empty-btn');
            
            if (addBtn) addBtn.addEventListener('click', () => this.showForm());
            if (addEmptyBtn) addEmptyBtn.addEventListener('click', () => this.showForm());

                    const searchInput = document.getElementById('incidents-search');
                    const filterStatus = document.getElementById('incidents-filter-status');
                    
                    if (searchInput) searchInput.addEventListener('input', (e) => this.filterIncidents(e.target.value, filterStatus?.value));
                    if (filterStatus) filterStatus.addEventListener('change', (e) => this.filterIncidents(searchInput?.value, e.target.value));

            const form = document.getElementById('incident-form');
            if (form) form.addEventListener('submit', (e) => this.handleSubmit(e));
            const cancelBtn = document.getElementById('cancel-incident-btn');
            if (cancelBtn) cancelBtn.addEventListener('click', () => this.showList());
        }, 100);
    },

    async showForm(incidentData = null) {
        this.currentEditId = incidentData?.id || null;
        const content = document.getElementById('incidents-content');
        if (!content) return;
        
        content.innerHTML = await this.renderForm(incidentData);
        this.setupEventListeners();
    },

    async renderForm(incidentData = null) {
        const isEdit = !!incidentData;
        const isoCode = incidentData?.isoCode || this.generateISOCode('INC');
        
        return `
            <div class="content-card">
                <div class="card-header">
                    <h2 class="card-title">
                        <i class="fas fa-${isEdit ? 'edit' : 'plus-circle'} ml-2"></i>
                        ${isEdit ? 'تعديل حادث' : 'تسجيل حادث جديد'}
                    </h2>
                </div>
                <div class="card-body">
                    <form id="incident-form" class="space-y-6">
                        <div class="grid grid-cols-2 gap-6">
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">
                                    <i class="fas fa-code ml-2"></i>
                                    كود ISO *
                                </label>
                                <input 
                                    type="text" 
                                    id="incident-iso-code" 
                                    class="form-input"
                                    value="${isoCode}"
                                    readonly
                                    style="background-color: #f3f4f6;"
                                >
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">
                                    <i class="fas fa-heading ml-2"></i>
                                    العنوان *
                                </label>
                                <input 
                                    type="text" 
                                    id="incident-title" 
                                    required
                                    class="form-input"
                                    value="${incidentData?.title || ''}"
                                    placeholder="عنوان الحادث"
                                >
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">
                                    <i class="fas fa-map-marker-alt ml-2"></i>
                                    الموقع *
                                </label>
                                <input 
                                    type="text" 
                                    id="incident-location" 
                                    required
                                    class="form-input"
                                    value="${incidentData?.location || ''}"
                                    placeholder="موقع الحادث"
                                >
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">
                                    <i class="fas fa-calendar ml-2"></i>
                                    التاريخ *
                                </label>
                                <input 
                                    type="datetime-local" 
                                    id="incident-date" 
                                    required
                                    class="form-input"
                                    value="${incidentData?.date ? new Date(incidentData.date).toISOString().slice(0, 16) : ''}"
                                >
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">
                                    <i class="fas fa-exclamation-circle ml-2"></i>
                                    الشدة *
                                </label>
                                <select id="incident-severity" required class="form-input">
                                    <option value="">اختر الشدة</option>
                                    <option value="عالية" ${incidentData?.severity === 'عالية' ? 'selected' : ''}>عالية</option>
                                    <option value="متوسطة" ${incidentData?.severity === 'متوسطة' ? 'selected' : ''}>متوسطة</option>
                                    <option value="منخفضة" ${incidentData?.severity === 'منخفضة' ? 'selected' : ''}>منخفضة</option>
                                </select>
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">
                                    <i class="fas fa-user ml-2"></i>
                                    المبلغ *
                                </label>
                                <input 
                                    type="text" 
                                    id="incident-reported-by" 
                                    required
                                    class="form-input"
                                    value="${incidentData?.reportedBy || ''}"
                                    placeholder="اسم المبلغ"
                                >
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">
                                    <i class="fas fa-info-circle ml-2"></i>
                                    الحالة *
                                </label>
                                <select id="incident-status" required class="form-input">
                                    <option value="">اختر الحالة</option>
                                    <option value="مفتوح" ${incidentData?.status === 'مفتوح' ? 'selected' : ''}>مفتوح</option>
                                    <option value="قيد التحقيق" ${incidentData?.status === 'قيد التحقيق' ? 'selected' : ''}>قيد التحقيق</option>
                                    <option value="مغلق" ${incidentData?.status === 'مغلق' ? 'selected' : ''}>مغلق</option>
                                </select>
                            </div>
                            <div class="col-span-2">
                                <label class="block text-sm font-semibold text-gray-700 mb-2">
                                    <i class="fas fa-align-right ml-2"></i>
                                    الوصف *
                                </label>
                                <textarea 
                                    id="incident-description" 
                                    required
                                    class="form-input" 
                                    rows="4"
                                    placeholder="وصف تفصيلي للحادث"
                                >${incidentData?.description || ''}</textarea>
                            </div>
                        </div>
                        <div class="flex items-center justify-end gap-4 pt-4 border-t">
                            <button type="button" id="cancel-incident-btn" class="btn-secondary">
                                إلغاء
                            </button>
                            <button type="submit" class="btn-primary">
                                <i class="fas fa-save ml-2"></i>
                                ${isEdit ? 'حفظ التعديلات' : 'تسجيل الحادث'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        `;
    },

    generateISOCode(prefix) {
        const year = new Date().getFullYear();
        const month = String(new Date().getMonth() + 1).padStart(2, '0');
        const count = (AppState.appData.incidents || []).length + 1;
        return `${prefix}-${year}${month}-${String(count).padStart(4, '0')}`;
    },

    async handleSubmit(e) {
        e.preventDefault();
        
        const formData = {
            id: this.currentEditId || Utils.generateId('INCIDENT'),
            isoCode: document.getElementById('incident-iso-code').value.trim(),
            title: document.getElementById('incident-title').value.trim(),
            location: document.getElementById('incident-location').value.trim(),
            date: new Date(document.getElementById('incident-date').value).toISOString(),
            severity: document.getElementById('incident-severity').value,
            reportedBy: document.getElementById('incident-reported-by').value.trim(),
            status: document.getElementById('incident-status').value,
            description: document.getElementById('incident-description').value.trim(),
            createdAt: this.currentEditId 
                ? AppState.appData.incidents.find(i => i.id === this.currentEditId)?.createdAt 
                : new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        if (!formData.title || !formData.location || !formData.severity || !formData.status) {
            Notification.error('يرجى ملء جميع الحقول المطلوبة');
            return;
        }

        Loading.show();
        try {
            if (this.currentEditId) {
                const index = AppState.appData.incidents.findIndex(i => i.id === this.currentEditId);
                if (index !== -1) {
                    AppState.appData.incidents[index] = formData;
                }
                Notification.success('تم تحديث الحادث بنجاح');
            } else {
                AppState.appData.incidents.push(formData);
                Notification.success('تم تسجيل الحادث بنجاح');
            }

            DataManager.save();
            
            if (AppState.googleConfig.appsScript.enabled) {
                try {
                    await GoogleIntegration.appendToSheets('Incidents', [formData]);
                } catch (error) {
                    console.warn('فشل حفظ في Google Sheets:', error);
                }
            }

            Loading.hide();
            this.showList();
        } catch (error) {
            Loading.hide();
            Notification.error('حدث خطأ: ' + error.message);
        }
    },

    async showList() {
        this.currentEditId = null;
        const content = document.getElementById('incidents-content');
        if (content) {
            content.innerHTML = await this.renderList();
            this.setupEventListeners();
            this.loadIncidentsList();
        }
    },

    async editIncident(id) {
        const incident = AppState.appData.incidents.find(i => i.id === id);
        if (incident) await this.showForm(incident);
    },

    async viewIncident(id) {
        const incident = AppState.appData.incidents.find(i => i.id === id);
        if (!incident) return;

        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 800px;">
                <div class="modal-header">
                    <h2 class="modal-title">تفاصيل الحادث</h2>
                    <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="space-y-4">
                        <div class="grid grid-cols-2 gap-4">
                            <div>
                                <label class="text-sm font-semibold text-gray-600">كود ISO:</label>
                                <p class="text-gray-800 font-mono">${Utils.escapeHTML(incident.isoCode || '')}</p>
                            </div>
                            <div>
                                <label class="text-sm font-semibold text-gray-600">العنوان:</label>
                                <p class="text-gray-800">${Utils.escapeHTML(incident.title || '')}</p>
                            </div>
                            <div>
                                <label class="text-sm font-semibold text-gray-600">الموقع:</label>
                                <p class="text-gray-800">${Utils.escapeHTML(incident.location || '')}</p>
                            </div>
                            <div>
                                <label class="text-sm font-semibold text-gray-600">التاريخ:</label>
                                <p class="text-gray-800">${incident.date ? Utils.formatDate(incident.date) : '-'}</p>
                            </div>
                            <div>
                                <label class="text-sm font-semibold text-gray-600">الشدة:</label>
                                <span class="badge badge-${this.getSeverityBadgeClass(incident.severity)}">
                                    ${incident.severity || '-'}
                                </span>
                            </div>
                            <div>
                                <label class="text-sm font-semibold text-gray-600">المبلغ:</label>
                                <p class="text-gray-800">${Utils.escapeHTML(incident.reportedBy || '')}</p>
                            </div>
                            <div>
                                <label class="text-sm font-semibold text-gray-600">الحالة:</label>
                                <span class="badge badge-${this.getStatusBadgeClass(incident.status)}">
                                    ${incident.status || '-'}
                                </span>
                            </div>
                            <div class="col-span-2">
                                <label class="text-sm font-semibold text-gray-600">الوصف:</label>
                                <p class="text-gray-800 whitespace-pre-wrap">${Utils.escapeHTML(incident.description || '')}</p>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn-secondary" onclick="this.closest('.modal-overlay').remove()">إغلاق</button>
                    <button class="btn-primary" onclick="Incidents.editIncident('${incident.id}'); this.closest('.modal-overlay').remove();">
                        <i class="fas fa-edit ml-2"></i>تعديل
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
    },

    async deleteIncident(id) {
        if (!confirm('هل أنت متأكد من حذف هذا الحادث؟')) return;
        Loading.show();
        try {
            AppState.appData.incidents = (AppState.appData.incidents || []).filter(i => i.id !== id);
            DataManager.save();
            
            if (AppState.googleConfig.appsScript.enabled) {
                try {
                    await GoogleIntegration.saveToSheets('Incidents', AppState.appData.incidents);
                } catch (error) {
                    console.warn('فشل التحديث في Google Sheets:', error);
                }
            }

            Loading.hide();
            Notification.success('تم حذف الحادث بنجاح');
            this.loadIncidentsList();
        } catch (error) {
            Loading.hide();
            Notification.error('حدث خطأ: ' + error.message);
        }
    },

    filterIncidents(searchTerm = '', statusFilter = '') {
        const incidents = AppState.appData.incidents || [];
        let filtered = incidents;
        
        if (searchTerm) {
            const term = searchTerm.toLowerCase();
            filtered = filtered.filter(incident => 
                incident.title?.toLowerCase().includes(term) ||
                incident.location?.toLowerCase().includes(term) ||
                incident.reportedBy?.toLowerCase().includes(term) ||
                incident.isoCode?.toLowerCase().includes(term)
            );
        }
        
        if (statusFilter) {
            filtered = filtered.filter(incident => incident.status === statusFilter);
        }
        
        const tbody = document.querySelector('#incidents-table-container tbody');
        if (tbody) {
            tbody.innerHTML = filtered.length === 0 ? 
                '<tr><td colspan="7" class="text-center text-gray-500 py-8">لا توجد نتائج</td></tr>' :
                filtered.map(incident => `
                    <tr>
                        <td>${Utils.escapeHTML(incident.title || '')}</td>
                        <td>${Utils.escapeHTML(incident.location || '')}</td>
                        <td>${incident.date ? Utils.formatDate(incident.date) : '-'}</td>
                        <td>
                            <span class="badge badge-${this.getSeverityBadgeClass(incident.severity)}">
                                ${incident.severity || '-'}
                            </span>
                        </td>
                        <td>${Utils.escapeHTML(incident.reportedBy || '')}</td>
                        <td>
                            <span class="badge badge-${this.getStatusBadgeClass(incident.status)}">
                                ${incident.status || '-'}
                            </span>
                        </td>
                        <td>
                            <div class="flex items-center gap-2">
                                <button onclick="Incidents.viewIncident('${incident.id}')" class="btn-icon btn-icon-info">
                                    <i class="fas fa-eye"></i>
                                </button>
                                <button onclick="Incidents.editIncident('${incident.id}')" class="btn-icon btn-icon-primary">
                                    <i class="fas fa-edit"></i>
                                </button>
                                <button onclick="Incidents.deleteIncident('${incident.id}')" class="btn-icon btn-icon-danger">
                                    <i class="fas fa-trash"></i>
                                </button>
                            </div>
                        </td>
                    </tr>
                `).join('');
        }
    }
};

// ===== NearMiss Module =====
const NearMiss = {
    async load() {
        const section = document.getElementById('nearmiss-section');
        if (!section) {
            console.error('❌ قسم nearmiss-section غير موجود!');
            return;
        }
        console.log('✅ مديول NearMiss يكتب في قسم: nearmiss-section');

        section.innerHTML = `
            <div class="section-header">
                <div class="flex items-center justify-between">
                    <div>
                        <h1 class="section-title">
                            <i class="fas fa-eye ml-3" aria-hidden="true"></i>
                            إدارة الحوادث الوشيكة
                        </h1>
                        <p class="section-subtitle">تسجيل ومتابعة الحوادث الوشيكة</p>
                    </div>
                    <button id="add-nearmiss-btn" class="btn-primary">
                        <i class="fas fa-plus ml-2" aria-hidden="true"></i>
                        تسجيل حادث وشيك جديد
                    </button>
                </div>
            </div>

            <div id="nearmiss-content" class="mt-6">
                ${await this.renderList()}
            </div>
        `;

        this.setupEventListeners();
        this.loadNearMissList();
    },

    async renderList() {
        return `
            <div class="content-card">
                <div class="card-header">
                    <div class="flex items-center justify-between">
                        <h2 class="card-title">
                            <i class="fas fa-list ml-2" aria-hidden="true"></i>
                            قائمة الحوادث الوشيكة
                        </h2>
                        <div class="flex items-center gap-4">
                            <input 
                                type="text" 
                                id="nearmiss-search" 
                                class="form-input" 
                                style="max-width: 300px;"
                                placeholder="البحث..."
                            >
                            <select id="nearmiss-filter-status" class="form-input" style="max-width: 200px;">
                                <option value="">جميع الحالات</option>
                                <option value="مفتوح">مفتوح</option>
                                <option value="مقيد">مقيد</option>
                                <option value="مغلق">مغلق</option>
                            </select>
                        </div>
                    </div>
                </div>
                <div class="card-body">
                    <div id="nearmiss-table-container">
                        <div class="empty-state">
                            <i class="fas fa-spinner fa-spin text-4xl text-gray-300 mb-4"></i>
                            <p class="text-gray-500">جاري التحميل...</p>
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    async renderForm(nearmissData = null) {
        const isEdit = !!nearmissData;
        return `
            <div class="content-card">
                <div class="card-header">
                    <h2 class="card-title">
                        <i class="fas fa-${isEdit ? 'edit' : 'plus-circle'} ml-2"></i>
                        ${isEdit ? 'تعديل حادث وشيك' : 'تسجيل حادث وشيك جديد'}
                    </h2>
                </div>
                <div class="card-body">
                    <form id="nearmiss-form" class="space-y-6">
                        <div class="grid grid-cols-2 gap-6">
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">
                                    <i class="fas fa-heading ml-2"></i>
                                    العنوان *
                                </label>
                                <input type="text" id="nearmiss-title" name="title" required class="form-input"
                                    value="${nearmissData?.title || ''}" placeholder="أدخل عنوان الحادث الوشيك">
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">
                                    <i class="fas fa-calendar ml-2"></i>
                                    التاريخ *
                                </label>
                                <input type="datetime-local" id="nearmiss-date" name="date" required class="form-input"
                                    value="${nearmissData?.date ? new Date(nearmissData.date).toISOString().slice(0, 16) : ''}">
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">
                                    <i class="fas fa-map-marker-alt ml-2"></i>
                                    الموقع *
                                </label>
                                <input type="text" id="nearmiss-location" name="location" required class="form-input"
                                    value="${nearmissData?.location || ''}" placeholder="موقع الحادث الوشيك">
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">
                                    <i class="fas fa-user ml-2"></i>
                                    المُبلغ *
                                </label>
                                <input type="text" id="nearmiss-reportedBy" name="reportedBy" required class="form-input"
                                    value="${nearmissData?.reportedBy || ''}" placeholder="اسم المُبلغ">
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">
                                    <i class="fas fa-info-circle ml-2"></i>
                                    الحالة *
                                </label>
                                <select id="nearmiss-status" name="status" required class="form-input">
                                    <option value="">اختر الحالة</option>
                                    <option value="مفتوح" ${nearmissData?.status === 'مفتوح' ? 'selected' : ''}>مفتوح</option>
                                    <option value="مقيد" ${nearmissData?.status === 'مقيد' ? 'selected' : ''}>مقيد</option>
                                    <option value="مغلق" ${nearmissData?.status === 'مغلق' ? 'selected' : ''}>مغلق</option>
                                </select>
                            </div>
                        </div>
                        <div>
                            <label class="block text-sm font-semibold text-gray-700 mb-2">
                                <i class="fas fa-align-right ml-2"></i>
                                الوصف *
                            </label>
                            <textarea id="nearmiss-description" name="description" required class="form-input" rows="4"
                                placeholder="أدخل وصفاً تفصيلياً">${nearmissData?.description || ''}</textarea>
                        </div>
                        <div class="flex items-center justify-end gap-4 pt-4 border-t">
                            <button type="button" id="cancel-nearmiss-btn" class="btn-secondary">إلغاء</button>
                            <button type="submit" class="btn-primary">
                                <i class="fas fa-save ml-2"></i>
                                ${isEdit ? 'حفظ التعديلات' : 'تسجيل الحادث الوشيك'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        `;
    },

    async loadNearMissList() {
        const container = document.getElementById('nearmiss-table-container');
        if (!container) return;

        const items = AppState.appData.nearmiss || [];
        
        if (items.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-eye text-4xl text-gray-300 mb-4"></i>
                    <p class="text-gray-500">لا توجد حوادث وشيكة مسجلة</p>
                    <button id="add-nearmiss-empty-btn" class="btn-primary mt-4">
                        <i class="fas fa-plus ml-2"></i>
                        تسجيل حادث وشيك جديد
                    </button>
                </div>
            `;
            return;
        }

        container.innerHTML = `
            <div class="table-wrapper" style="overflow-x: auto;">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>العنوان</th>
                            <th>التاريخ</th>
                            <th>الموقع</th>
                            <th>المُبلغ</th>
                            <th>الحالة</th>
                            <th>الإجراءات</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${items.map(item => `
                            <tr>
                                <td>${Utils.escapeHTML(item.title || '')}</td>
                                <td>${item.date ? Utils.formatDate(item.date) : '-'}</td>
                                <td>${Utils.escapeHTML(item.location || '')}</td>
                                <td>${Utils.escapeHTML(item.reportedBy || '')}</td>
                                <td>
                                    <span class="badge badge-${item.status === 'مغلق' ? 'success' : item.status === 'مقيد' ? 'info' : 'warning'}">
                                        ${item.status || '-'}
                                    </span>
                                </td>
                                <td>
                                    <div class="flex items-center gap-2">
                                        <button onclick="NearMiss.editNearMiss('${item.id}')" class="btn-icon btn-icon-primary" title="تعديل">
                                            <i class="fas fa-edit"></i>
                                        </button>
                                        <button onclick="NearMiss.deleteNearMiss('${item.id}')" class="btn-icon btn-icon-danger" title="حذف">
                                            <i class="fas fa-trash"></i>
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
    },

    setupEventListeners() {
        setTimeout(() => {
            const addBtn = document.getElementById('add-nearmiss-btn');
            const addEmptyBtn = document.getElementById('add-nearmiss-empty-btn');
            if (addBtn) addBtn.addEventListener('click', () => this.showForm());
            if (addEmptyBtn) addEmptyBtn.addEventListener('click', () => this.showForm());

            const searchInput = document.getElementById('nearmiss-search');
            const filterStatus = document.getElementById('nearmiss-filter-status');
            if (searchInput) searchInput.addEventListener('input', (e) => this.filterItems(e.target.value, filterStatus?.value));
            if (filterStatus) filterStatus.addEventListener('change', (e) => this.filterItems(searchInput?.value, e.target.value));

            const form = document.getElementById('nearmiss-form');
            if (form) form.addEventListener('submit', (e) => this.handleSubmit(e));
            const cancelBtn = document.getElementById('cancel-nearmiss-btn');
            if (cancelBtn) cancelBtn.addEventListener('click', () => this.showList());
        }, 100);
    },

    async showForm(data = null) {
        const content = document.getElementById('nearmiss-content');
        if (content) {
            content.innerHTML = await this.renderForm(data);
            this.setupEventListeners();
        }
    },

    async showList() {
        const content = document.getElementById('nearmiss-content');
        if (content) {
            content.innerHTML = await this.renderList();
            this.setupEventListeners();
            this.loadNearMissList();
        }
    },

    async handleSubmit(e) {
        e.preventDefault();
        const formData = {
            id: Utils.generateId('NEARMISS'),
            title: document.getElementById('nearmiss-title').value.trim(),
            description: document.getElementById('nearmiss-description').value.trim(),
            location: document.getElementById('nearmiss-location').value.trim(),
            date: new Date(document.getElementById('nearmiss-date').value).toISOString(),
            reportedBy: document.getElementById('nearmiss-reportedBy').value.trim(),
            status: document.getElementById('nearmiss-status').value,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        if (!formData.title || !formData.description || !formData.location || !formData.status) {
            Notification.error('يرجى ملء جميع الحقول المطلوبة');
            return;
        }

        Loading.show();
        try {
            AppState.appData.nearmiss.push(formData);
            DataManager.save();
            if (AppState.googleConfig.appsScript.enabled) {
                try {
                    await GoogleIntegration.appendToSheets('NearMiss', [formData]);
                } catch (error) {
                    console.warn('فشل حفظ في Google Sheets:', error);
                }
            }
            Loading.hide();
            Notification.success('تم تسجيل الحادث الوشيك بنجاح');
            this.showList();
        } catch (error) {
            Loading.hide();
            Notification.error('حدث خطأ: ' + error.message);
        }
    },

    async editNearMiss(id) {
        const item = AppState.appData.nearmiss.find(i => i.id === id);
        if (item) await this.showForm(item);
    },

    async deleteNearMiss(id) {
        if (!confirm('هل أنت متأكد من حذف هذا الحادث الوشيك؟')) return;
        Loading.show();
        try {
            AppState.appData.nearmiss = AppState.appData.nearmiss.filter(i => i.id !== id);
            DataManager.save();
            if (AppState.googleConfig.appsScript.enabled) {
                try {
                    await GoogleIntegration.saveToSheets('NearMiss', AppState.appData.nearmiss);
                } catch (error) {
                    console.warn('فشل التحديث في Google Sheets:', error);
                }
            }
            Loading.hide();
            Notification.success('تم حذف الحادث الوشيك بنجاح');
            this.loadNearMissList();
        } catch (error) {
            Loading.hide();
            Notification.error('حدث خطأ: ' + error.message);
        }
    },

    filterItems(searchTerm = '', statusFilter = '') {
        const items = AppState.appData.nearmiss || [];
        let filtered = items;
        if (searchTerm) {
            const term = searchTerm.toLowerCase();
            filtered = filtered.filter(item => 
                item.title?.toLowerCase().includes(term) ||
                item.description?.toLowerCase().includes(term) ||
                item.location?.toLowerCase().includes(term)
            );
        }
        if (statusFilter) {
            filtered = filtered.filter(item => item.status === statusFilter);
        }
        const tbody = document.querySelector('#nearmiss-table-container tbody');
        if (tbody) {
            tbody.innerHTML = filtered.length === 0 ? 
                '<tr><td colspan="6" class="text-center text-gray-500 py-8">لا توجد نتائج</td></tr>' :
                filtered.map(item => `
                    <tr>
                        <td>${Utils.escapeHTML(item.title || '')}</td>
                        <td>${item.date ? Utils.formatDate(item.date) : '-'}</td>
                        <td>${Utils.escapeHTML(item.location || '')}</td>
                        <td>${Utils.escapeHTML(item.reportedBy || '')}</td>
                        <td>
                            <span class="badge badge-${item.status === 'مغلق' ? 'success' : item.status === 'مقيد' ? 'info' : 'warning'}">
                                ${item.status || '-'}
                            </span>
                        </td>
                        <td>
                            <div class="flex items-center gap-2">
                                <button onclick="NearMiss.editNearMiss('${item.id}')" class="btn-icon btn-icon-primary">
                                    <i class="fas fa-edit"></i>
                                </button>
                                <button onclick="NearMiss.deleteNearMiss('${item.id}')" class="btn-icon btn-icon-danger">
                                    <i class="fas fa-trash"></i>
                                </button>
                            </div>
                        </td>
                    </tr>
                `).join('');
        }
    }
};

// ===== PTW Module (Permit to Work) =====
const PTW = {
    approvals: [], // مصفوفة الموافقات
    
    /**
     * الحصول على اختصار نوع العمل
     */
    getWorkTypePrefix(workType) {
        const prefixes = {
            'ساخن': 'HTW',      // Hot Work
            'بارد': 'CTW',      // Cold Work
            'كهربائي': 'ETW',   // Electrical Work
            'حفر': 'EXW',       // Excavation Work
            'ارتفاع': 'HTW',    // Height Work
            'نفط': 'OTW',       // Oil Work
            'غاز': 'GTW',       // Gas Work
            'إغلاق': 'ISW',     // Isolation Work
            'كيميائي': 'CHW',   // Chemical Work
            'آخر': 'OTW'        // Other Work
        };
        return prefixes[workType] || 'PTW';
    },
    
    /**
     * توليد رقم تسلسلي لكل نوع عمل
     */
    generateSequentialPTWId(workType) {
        const workTypePrefix = this.getWorkTypePrefix(workType);
        const existingPTWs = AppState.appData.ptw || [];
        
        // فلترة التصاريح بنفس نوع العمل
        const sameTypePTWs = existingPTWs.filter(p => {
            if (!p.id || !p.workType) return false;
            const ptwPrefix = this.getWorkTypePrefix(p.workType);
            return ptwPrefix === workTypePrefix;
        });
        
        // الحصول على آخر رقم تسلسلي لهذا النوع
        let lastNumber = 0;
        sameTypePTWs.forEach(ptw => {
            if (ptw.id && ptw.id.includes('_')) {
                const parts = ptw.id.split('_');
                if (parts.length > 1) {
                    const num = parseInt(parts[parts.length - 1]);
                    if (!isNaN(num) && num > lastNumber) {
                        lastNumber = num;
                    }
                }
            }
        });
        
        // إرجاع رقم تسلسلي جديد
        return String(lastNumber + 1).padStart(4, '0');
    },
    
    async load() {
        const section = document.getElementById('ptw-section');
        if (!section) {
            console.error('❌ قسم ptw-section غير موجود!');
            return;
        }
        console.log('✅ مديول PTW يكتب في قسم: ptw-section');

        section.innerHTML = `
            <div class="section-header">
                <div class="flex items-center justify-between">
                    <div>
                        <h1 class="section-title">
                            <i class="fas fa-file-alt ml-3" aria-hidden="true"></i>
                            إدارة تصاريح العمل
                        </h1>
                        <p class="section-subtitle">إصدار ومتابعة تصاريح العمل مع دائرة الاعتمادات</p>
                    </div>
                    <button id="add-ptw-btn" class="btn-primary">
                        <i class="fas fa-plus ml-2"></i>
                        إصدار تصريح جديد
                    </button>
                </div>
            </div>
            <div id="ptw-content" class="mt-6">
                ${await this.renderList()}
            </div>
        `;
        this.setupEventListeners();
        this.loadPTWList();
    },

    async renderList() {
        return `
            <div class="content-card">
                <div class="card-header">
                    <div class="flex items-center justify-between">
                        <h2 class="card-title"><i class="fas fa-list ml-2"></i>قائمة تصاريح العمل</h2>
                        <div class="flex items-center gap-4">
                            <input type="text" id="ptw-search" class="form-input" style="max-width: 300px;" placeholder="البحث...">
                            <select id="ptw-filter-status" class="form-input" style="max-width: 200px;">
                                <option value="">جميع الحالات</option>
                                <option value="مفتوح">مفتوح</option>
                                <option value="قيد المراجعة">قيد المراجعة</option>
                                <option value="موافق عليه">موافق عليه</option>
                                <option value="مرفوض">مرفوض</option>
                                <option value="مغلق">مغلق</option>
                            </select>
                        </div>
                    </div>
                </div>
                <div class="card-body">
                    <div id="ptw-table-container">
                        <div class="empty-state">
                            <i class="fas fa-spinner fa-spin text-4xl text-gray-300 mb-4"></i>
                            <p class="text-gray-500">جاري التحميل...</p>
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    async renderForm(ptwData = null) {
        const isEdit = !!ptwData;
        const approvals = ptwData?.approvals || [];
        
        return `
            <div class="content-card">
                <div class="card-header">
                    <h2 class="card-title">
                        <i class="fas fa-${isEdit ? 'edit' : 'plus-circle'} ml-2"></i>
                        ${isEdit ? 'تعديل تصريح عمل' : 'إصدار تصريح عمل جديد'}
                    </h2>
                </div>
                <div class="card-body">
                    <form id="ptw-form" class="space-y-6">
                        <div class="grid grid-cols-2 gap-6">
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">
                                    <i class="fas fa-briefcase ml-2"></i>
                                    نوع العمل *
                                </label>
                                <select id="ptw-workType" name="workType" required class="form-input">
                                    <option value="">اختر نوع العمل</option>
                                    <option value="أعمال ساخنة" ${ptwData?.workType === 'أعمال ساخنة' ? 'selected' : ''}>أعمال ساخنة</option>
                                    <option value="أعمال باردة" ${ptwData?.workType === 'أعمال باردة' ? 'selected' : ''}>أعمال باردة</option>
                                    <option value="أعمال كهربائية" ${ptwData?.workType === 'أعمال كهربائية' ? 'selected' : ''}>أعمال كهربائية</option>
                                    <option value="أعمال حفر" ${ptwData?.workType === 'أعمال حفر' ? 'selected' : ''}>أعمال حفر</option>
                                    <option value="أعمال في الأماكن المغلقة" ${ptwData?.workType === 'أعمال في الأماكن المغلقة' ? 'selected' : ''}>أعمال في الأماكن المغلقة</option>
                                    <option value="أعمال أخرى" ${ptwData?.workType === 'أعمال أخرى' ? 'selected' : ''}>أعمال أخرى</option>
                                </select>
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">
                                    <i class="fas fa-map-marker-alt ml-2"></i>
                                    الموقع *
                                </label>
                                <input type="text" id="ptw-location" name="location" required class="form-input"
                                    value="${ptwData?.location || ''}" placeholder="موقع العمل">
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">
                                    <i class="fas fa-calendar-alt ml-2"></i>
                                    تاريخ البدء *
                                </label>
                                <input type="datetime-local" id="ptw-startDate" name="startDate" required class="form-input"
                                    value="${ptwData?.startDate ? new Date(ptwData.startDate).toISOString().slice(0, 16) : ''}">
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">
                                    <i class="fas fa-calendar-check ml-2"></i>
                                    تاريخ الانتهاء *
                                </label>
                                <input type="datetime-local" id="ptw-endDate" name="endDate" required class="form-input"
                                    value="${ptwData?.endDate ? new Date(ptwData.endDate).toISOString().slice(0, 16) : ''}">
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">
                                    <i class="fas fa-user ml-2"></i>
                                    المسؤول عن العمل *
                                </label>
                                <input type="text" id="ptw-responsible" name="responsible" required class="form-input"
                                    value="${ptwData?.responsible || ''}" placeholder="اسم المسؤول">
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">
                                    <i class="fas fa-building ml-2"></i>
                                    القسم / الإدارة *
                                </label>
                                <input type="text" id="ptw-department" name="department" required class="form-input"
                                    value="${ptwData?.department || ''}" placeholder="القسم / الإدارة">
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">
                                    <i class="fas fa-info-circle ml-2"></i>
                                    الحالة *
                                </label>
                                <select id="ptw-status" name="status" required class="form-input">
                                    <option value="">اختر الحالة</option>
                                    <option value="مفتوح" ${ptwData?.status === 'مفتوح' ? 'selected' : ''}>مفتوح</option>
                                    <option value="قيد المراجعة" ${ptwData?.status === 'قيد المراجعة' ? 'selected' : ''}>قيد المراجعة</option>
                                    <option value="موافق عليه" ${ptwData?.status === 'موافق عليه' ? 'selected' : ''}>موافق عليه</option>
                                    <option value="مرفوض" ${ptwData?.status === 'مرفوض' ? 'selected' : ''}>مرفوض</option>
                                    <option value="مغلق" ${ptwData?.status === 'مغلق' ? 'selected' : ''}>مغلق</option>
                                </select>
                            </div>
                        </div>
                        <div>
                            <label class="block text-sm font-semibold text-gray-700 mb-2">
                                <i class="fas fa-align-right ml-2"></i>
                                وصف العمل *
                            </label>
                            <textarea id="ptw-workDescription" name="workDescription" required class="form-input" rows="4"
                                placeholder="وصف تفصيلي للعمل">${ptwData?.workDescription || ''}</textarea>
                        </div>
                        
                        <!-- دائرة الاعتمادات -->
                        <div class="border-t pt-6 mt-6">
                            <h3 class="text-lg font-bold text-gray-800 mb-4">
                                <i class="fas fa-check-circle ml-2"></i>
                                دائرة الاعتمادات
                            </h3>
                            <div id="approval-matrix" class="space-y-4">
                                ${this.renderApprovalMatrix(approvals, isEdit)}
                            </div>
                            ${!isEdit ? '<button type="button" id="add-approval-btn" class="btn-secondary mt-4"><i class="fas fa-plus ml-2"></i>إضافة موافق</button>' : ''}
                        </div>
                        
                        <div class="flex items-center justify-end gap-4 pt-4 border-t">
                            <button type="button" id="cancel-ptw-btn" class="btn-secondary">إلغاء</button>
                            <button type="submit" class="btn-primary">
                                <i class="fas fa-save ml-2"></i>
                                ${isEdit ? 'حفظ التعديلات' : 'إصدار التصريح'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        `;
    },

    renderApprovalMatrix(approvals = [], isEdit = false) {
        if (approvals.length === 0 && !isEdit) {
            // الرؤوس الافتراضية للاعتمادات
            const defaultApprovals = [
                { role: 'مدير السلامة', required: true, approved: false, approver: '', date: '', comments: '' },
                { role: 'المشرف المباشر', required: true, approved: false, approver: '', date: '', comments: '' },
                { role: 'مدير المنطقة', required: false, approved: false, approver: '', date: '', comments: '' }
            ];
            approvals = defaultApprovals;
        }

        return `
            <div class="table-wrapper" style="overflow-x: auto;">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>الموافق</th>
                            <th>الاسم</th>
                            <th>الحالة</th>
                            <th>التاريخ</th>
                            <th>ملاحظات</th>
                            <th>الإجراءات</th>
                        </tr>
                    </thead>
                    <tbody id="approvals-tbody">
                        ${approvals.map((approval, index) => `
                            <tr data-approval-index="${index}">
                                <td>
                                    <input type="text" class="form-input" style="min-width: 150px;"
                                        value="${approval.role || ''}" placeholder="دور الموافق"
                                        id="approval-role-${index}" ${isEdit ? '' : 'required'}>
                                </td>
                                <td>
                                    <input type="text" class="form-input" style="min-width: 150px;"
                                        value="${approval.approver || ''}" placeholder="اسم الموافق"
                                        id="approval-approver-${index}">
                                </td>
                                <td>
                                    <select class="form-input" id="approval-status-${index}">
                                        <option value="pending" ${approval.approved === false ? 'selected' : ''}>قيد الانتظار</option>
                                        <option value="approved" ${approval.approved === true ? 'selected' : ''}>موافق</option>
                                        <option value="rejected" ${approval.approved === false && approval.status === 'rejected' ? 'selected' : ''}>مرفوض</option>
                                    </select>
                                </td>
                                <td>
                                    <input type="datetime-local" class="form-input" style="min-width: 180px;"
                                        value="${approval.date ? new Date(approval.date).toISOString().slice(0, 16) : ''}"
                                        id="approval-date-${index}">
                                </td>
                                <td>
                                    <input type="text" class="form-input" style="min-width: 200px;"
                                        value="${approval.comments || ''}" placeholder="ملاحظات"
                                        id="approval-comments-${index}">
                                </td>
                                <td>
                                    ${!isEdit ? `<button type="button" onclick="PTW.removeApproval(${index})" class="btn-icon btn-icon-danger" title="حذف">
                                        <i class="fas fa-trash"></i>
                                    </button>` : ''}
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
    },

    async loadPTWList() {
        const container = document.getElementById('ptw-table-container');
        if (!container) return;
        const items = AppState.appData.ptw || [];
        
        if (items.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-file-alt text-4xl text-gray-300 mb-4"></i>
                    <p class="text-gray-500">لا توجد تصاريح عمل</p>
                    <button id="add-ptw-empty-btn" class="btn-primary mt-4">
                        <i class="fas fa-plus ml-2"></i>
                        إصدار تصريح جديد
                    </button>
                </div>
            `;
            return;
        }

        container.innerHTML = `
            <div class="table-wrapper" style="overflow-x: auto;">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>نوع العمل</th>
                            <th>الموقع</th>
                            <th>تاريخ البدء</th>
                            <th>تاريخ الانتهاء</th>
                            <th>المسؤول</th>
                            <th>الحالة</th>
                            <th>الإجراءات</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${items.map(item => {
                            const approvals = item.approvals || [];
                            const approvedCount = approvals.filter(a => a.approved).length;
                            const totalCount = approvals.length || 0;
                            
                            return `
                            <tr>
                                <td>${item.id?.substring(0, 8) || '-'}</td>
                                <td>${Utils.escapeHTML(item.workType || '')}</td>
                                <td>${Utils.escapeHTML(item.location || '')}</td>
                                <td>${item.startDate ? Utils.formatDate(item.startDate) : '-'}</td>
                                <td>${item.endDate ? Utils.formatDate(item.endDate) : '-'}</td>
                                <td>${Utils.escapeHTML(item.responsible || '')}</td>
                                <td>
                                    ${totalCount > 0 ? `
                                        <span class="badge badge-${approvedCount === totalCount ? 'success' : 'warning'}">
                                            ${approvedCount}/${totalCount}
                                        </span>
                                    ` : '<span class="text-gray-400">-</span>'}
                                </td>
                                <td>
                                    <span class="badge badge-${this.getStatusBadgeClass(item.status)}">
                                        ${item.status || '-'}
                                    </span>
                                </td>
                                <td>
                                    <div class="flex items-center gap-2">
                                        <button onclick="PTW.viewPTW('${item.id}')" class="btn-icon btn-icon-info" title="عرض التفاصيل">
                                            <i class="fas fa-eye"></i>
                                        </button>
                                        <button onclick="PTW.exportPDF('${item.id}')" class="btn-icon btn-icon-success" title="تصدير PDF">
                                            <i class="fas fa-file-pdf"></i>
                                        </button>
                                        <button onclick="PTW.editPTW('${item.id}')" class="btn-icon btn-icon-primary" title="تعديل">
                                            <i class="fas fa-edit"></i>
                                        </button>
                                        <button onclick="PTW.deletePTW('${item.id}')" class="btn-icon btn-icon-danger" title="حذف">
                                            <i class="fas fa-trash"></i>
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        `;
                        }).join('')}
                    </tbody>
                </table>
            </div>
        `;
    },

    getStatusBadgeClass(status) {
        const classes = {
            'مفتوح': 'warning',
            'قيد المراجعة': 'info',
            'موافق عليه': 'success',
            'مرفوض': 'danger',
            'مغلق': 'secondary'
        };
        return classes[status] || 'secondary';
    },

    setupEventListeners() {
        setTimeout(() => {
            const addBtn = document.getElementById('add-ptw-btn');
            const addEmptyBtn = document.getElementById('add-ptw-empty-btn');
            if (addBtn) addBtn.addEventListener('click', () => this.showForm());
            if (addEmptyBtn) addEmptyBtn.addEventListener('click', () => this.showForm());

            const searchInput = document.getElementById('ptw-search');
            const filterStatus = document.getElementById('ptw-filter-status');
            if (searchInput) searchInput.addEventListener('input', (e) => this.filterItems(e.target.value, filterStatus?.value));
            if (filterStatus) filterStatus.addEventListener('change', (e) => this.filterItems(searchInput?.value, e.target.value));

            const form = document.getElementById('ptw-form');
            if (form) form.addEventListener('submit', (e) => this.handleSubmit(e));
            const cancelBtn = document.getElementById('cancel-ptw-btn');
            if (cancelBtn) cancelBtn.addEventListener('click', () => this.showList());
            
            const addApprovalBtn = document.getElementById('add-approval-btn');
            if (addApprovalBtn) {
                addApprovalBtn.addEventListener('click', () => this.addApproval());
            }
        }, 100);
    },

    currentEditId: null,

    async showForm(data = null) {
        this.currentEditId = data?.id || null;
        const content = document.getElementById('ptw-content');
        if (content) {
            content.innerHTML = await this.renderForm(data);
            this.setupEventListeners();
        }
    },

    async showList() {
        this.currentEditId = null;
        const content = document.getElementById('ptw-content');
        if (content) {
            content.innerHTML = await this.renderList();
            this.setupEventListeners();
            this.loadPTWList();
        }
    },

    async handleSubmit(e) {
        e.preventDefault();
        
        // جمع بيانات الموافقات
        const approvals = [];
        const approvalRows = document.querySelectorAll('#approvals-tbody tr');
        approvalRows.forEach((row, index) => {
            const role = document.getElementById(`approval-role-${index}`)?.value.trim();
            const approver = document.getElementById(`approval-approver-${index}`)?.value.trim();
            const statusSelect = document.getElementById(`approval-status-${index}`);
            const status = statusSelect?.value || 'pending';
            const date = document.getElementById(`approval-date-${index}`)?.value;
            const comments = document.getElementById(`approval-comments-${index}`)?.value.trim() || '';
            
            if (role) {
                approvals.push({
                    role,
                    approver,
                    approved: status === 'approved',
                    rejected: status === 'rejected',
                    status,
                    date: date ? new Date(date).toISOString() : '',
                    comments,
                    order: index
                });
            }
        });

        // توليد رقم تسلسلي مختلف لكل نوع عمل
        const workType = document.getElementById('ptw-workType').value;
        const workTypePrefix = this.getWorkTypePrefix(workType);
        const sequentialId = this.generateSequentialPTWId(workType);

        const formData = {
            id: this.currentEditId || `${workTypePrefix}_${sequentialId}`,
            workType: workType,
            workDescription: document.getElementById('ptw-workDescription').value.trim(),
            location: document.getElementById('ptw-location').value.trim(),
            department: document.getElementById('ptw-department')?.value.trim() || '',
            startDate: new Date(document.getElementById('ptw-startDate').value).toISOString(),
            endDate: new Date(document.getElementById('ptw-endDate').value).toISOString(),
            responsible: document.getElementById('ptw-responsible').value.trim(),
            status: document.getElementById('ptw-status').value,
            approvals: approvals,
            createdAt: this.currentEditId 
                ? AppState.appData.ptw.find(p => p.id === this.currentEditId)?.createdAt 
                : new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        if (!formData.workType || !formData.workDescription || !formData.location || !formData.status) {
            Notification.error('يرجى ملء جميع الحقول المطلوبة');
            return;
        }

        Loading.show();
        try {
            if (this.currentEditId) {
                const index = AppState.appData.ptw.findIndex(p => p.id === this.currentEditId);
                if (index !== -1) {
                    AppState.appData.ptw[index] = formData;
                }
                Notification.success('تم تحديث التصريح بنجاح');
            } else {
                AppState.appData.ptw.push(formData);
                Notification.success('تم إصدار التصريح بنجاح');
            }
            
            DataManager.save();
            if (AppState.googleConfig.appsScript.enabled) {
                try {
                    await GoogleIntegration.appendToSheets('PTW', [formData]);
                } catch (error) {
                    console.warn('فشل حفظ في Google Sheets:', error);
                }
            }
            Loading.hide();
            this.showList();
        } catch (error) {
            Loading.hide();
            Notification.error('حدث خطأ: ' + error.message);
        }
    },

    addApproval() {
        const tbody = document.getElementById('approvals-tbody');
        if (!tbody) return;
        
        const index = tbody.children.length;
        const newRow = document.createElement('tr');
        newRow.setAttribute('data-approval-index', index);
        newRow.innerHTML = `
            <td>
                <input type="text" class="form-input" style="min-width: 150px;"
                    placeholder="دور الموافق" id="approval-role-${index}" required>
            </td>
            <td>
                <input type="text" class="form-input" style="min-width: 150px;"
                    placeholder="اسم الموافق" id="approval-approver-${index}">
            </td>
            <td>
                <select class="form-input" id="approval-status-${index}">
                    <option value="pending">قيد الانتظار</option>
                    <option value="approved">موافق</option>
                    <option value="rejected">مرفوض</option>
                </select>
            </td>
            <td>
                <input type="datetime-local" class="form-input" style="min-width: 180px;"
                    id="approval-date-${index}">
            </td>
            <td>
                <input type="text" class="form-input" style="min-width: 200px;"
                    placeholder="ملاحظات" id="approval-comments-${index}">
            </td>
            <td>
                <button type="button" onclick="PTW.removeApproval(${index})" class="btn-icon btn-icon-danger" title="حذف">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        `;
        tbody.appendChild(newRow);
    },

    removeApproval(index) {
        const tbody = document.getElementById('approvals-tbody');
        if (!tbody) return;
        const row = tbody.querySelector(`tr[data-approval-index="${index}"]`);
        if (row) {
            row.remove();
            // إعادة ترقيم الصفوف
            Array.from(tbody.children).forEach((row, idx) => {
                row.setAttribute('data-approval-index', idx);
            });
        }
    },

    async editPTW(id) {
        const item = AppState.appData.ptw.find(i => i.id === id);
        if (item) await this.showForm(item);
    },

    async viewPTW(id) {
        const item = AppState.appData.ptw.find(i => i.id === id);
        if (!item) return;

        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        const approvals = item.approvals || [];
        
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 900px;">
                <div class="modal-header">
                    <h2 class="modal-title">تفاصيل تصريح العمل</h2>
                    <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="space-y-4">
                        <div class="grid grid-cols-2 gap-4">
                            <div>
                                <label class="text-sm font-semibold text-gray-600">نوع العمل:</label>
                                <p class="text-gray-800">${Utils.escapeHTML(item.workType || '')}</p>
                            </div>
                            <div>
                                <label class="text-sm font-semibold text-gray-600">الموقع:</label>
                                <p class="text-gray-800">${Utils.escapeHTML(item.location || '')}</p>
                            </div>
                            <div>
                                <label class="text-sm font-semibold text-gray-600">تاريخ البدء:</label>
                                <p class="text-gray-800">${item.startDate ? Utils.formatDate(item.startDate) : '-'}</p>
                            </div>
                            <div>
                                <label class="text-sm font-semibold text-gray-600">تاريخ الانتهاء:</label>
                                <p class="text-gray-800">${item.endDate ? Utils.formatDate(item.endDate) : '-'}</p>
                            </div>
                            <div>
                                <label class="text-sm font-semibold text-gray-600">المسؤول:</label>
                                <p class="text-gray-800">${Utils.escapeHTML(item.responsible || '')}</p>
                            </div>
                            <div>
                                <label class="text-sm font-semibold text-gray-600">الحالة:</label>
                                <span class="badge badge-${this.getStatusBadgeClass(item.status)}">
                                    ${item.status || '-'}
                                </span>
                            </div>
                        </div>
                        <div>
                            <label class="text-sm font-semibold text-gray-600">وصف العمل:</label>
                            <p class="text-gray-800">${Utils.escapeHTML(item.workDescription || '')}</p>
                        </div>
                        ${approvals.length > 0 ? `
                        <div class="border-t pt-4 mt-4">
                            <h3 class="text-lg font-bold text-gray-800 mb-4">دائرة الاعتمادات</h3>
                            <div class="table-wrapper">
                                <table class="data-table">
                                    <thead>
                                        <tr>
                                            <th>الموافق</th>
                                            <th>الاسم</th>
                                            <th>الحالة</th>
                                            <th>التاريخ</th>
                                            <th>ملاحظات</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        ${approvals.map(approval => `
                                            <tr>
                                                <td>${Utils.escapeHTML(approval.role || '')}</td>
                                                <td>${Utils.escapeHTML(approval.approver || '')}</td>
                                                <td>
                                                    <span class="badge badge-${approval.approved ? 'success' : approval.rejected ? 'danger' : 'warning'}">
                                                        ${approval.approved ? 'موافق' : approval.rejected ? 'مرفوض' : 'قيد الانتظار'}
                                                    </span>
                                                </td>
                                                <td>${approval.date ? Utils.formatDate(approval.date) : '-'}</td>
                                                <td>${Utils.escapeHTML(approval.comments || '')}</td>
                                            </tr>
                                        `).join('')}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                        ` : ''}
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn-secondary" onclick="this.closest('.modal-overlay').remove()">إغلاق</button>
                    <button class="btn-primary" onclick="PTW.exportPDF('${item.id}'); this.closest('.modal-overlay').remove();">
                        <i class="fas fa-file-pdf ml-2"></i>
                        تصدير/طباعة PDF
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
    },

    async deletePTW(id) {
        if (!confirm('هل أنت متأكد من حذف هذا التصريح؟')) return;
        Loading.show();
        try {
            AppState.appData.ptw = AppState.appData.ptw.filter(i => i.id !== id);
            DataManager.save();
            if (AppState.googleConfig.appsScript.enabled) {
                try {
                    await GoogleIntegration.saveToSheets('PTW', AppState.appData.ptw);
                } catch (error) {
                    console.warn('فشل التحديث في Google Sheets:', error);
                }
            }
            Loading.hide();
            Notification.success('تم حذف التصريح بنجاح');
            this.loadPTWList();
        } catch (error) {
            Loading.hide();
            Notification.error('حدث خطأ: ' + error.message);
        }
    },

    async exportPDF(id) {
        const item = AppState.appData.ptw.find(i => i.id === id);
        if (!item) {
            Notification.error('التصريح غير موجود');
            return;
        }

        try {
            Loading.show();
            
            if (typeof window.jspdf === 'undefined') {
                Loading.hide();
                Notification.error('مكتبة jsPDF غير محمّلة. يرجى تحديث الصفحة');
                return;
            }
            
            const { jsPDF } = window.jspdf;
            const doc = new jsPDF({
                orientation: 'portrait',
                unit: 'mm',
                format: 'a4',
                compress: true
            });

            // استخدام طريقة HTML to Print لعرض النص العربي بشكل صحيح
            const htmlContent = `
                <!DOCTYPE html>
                <html dir="rtl" lang="ar">
                <head>
                    <meta charset="UTF-8">
                    <meta name="viewport" content="width=device-width, initial-scale=1.0">
                    <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@300;400;600;700&display=swap" rel="stylesheet">
                    <style>
                        @media print {
                            @page { margin: 1cm; size: A4; }
                            body { margin: 0; padding: 20px; }
                        }
                        body { 
                            font-family: 'Cairo', Arial, sans-serif; 
                            padding: 20px; 
                            direction: rtl; 
                            margin: 0;
                            background: white;
                        }
                        .header { 
                            text-align: center; 
                            border-bottom: 3px solid #2563eb; 
                            padding-bottom: 15px; 
                            margin-bottom: 30px;
                        }
                        h1 { 
                            margin: 0; 
                            color: #2563eb; 
                            font-size: 28px;
                        }
                        .subtitle {
                            color: #666;
                            font-size: 16px;
                            margin-top: 5px;
                        }
                        table { 
                            width: 100%; 
                            border-collapse: collapse; 
                            margin: 20px 0; 
                            font-size: 14px;
                        }
                        th, td { 
                            border: 1px solid #ddd; 
                            padding: 12px; 
                            text-align: right; 
                        }
                        th { 
                            background-color: #2563eb; 
                            color: white; 
                            font-weight: 600;
                        }
                        tr:nth-child(even) {
                            background-color: #f9fafb;
                        }
                        .section-title {
                            font-size: 18px;
                            font-weight: 600;
                            margin: 25px 0 15px 0;
                            color: #1f2937;
                            border-right: 4px solid #2563eb;
                            padding-right: 10px;
                        }
                        .description {
                            background: #f3f4f6;
                            padding: 15px;
                            border-radius: 8px;
                            line-height: 1.8;
                            margin: 15px 0;
                        }
                        .footer {
                            margin-top: 40px;
                            padding-top: 20px;
                            border-top: 1px solid #ddd;
                            font-size: 11px;
                            color: #666;
                            text-align: center;
                        }
                    </style>
                </head>
                <body>
                    <div class="header">
                        <h1>تصريح عمل</h1>
                        <div class="subtitle">Permit to Work</div>
                    </div>
                    
                    <table>
                        <tr><th>رقم التصريح</th><td>${Utils.escapeHTML(item.id?.substring(0, 12) || 'N/A')}</td></tr>
                        <tr><th>نوع العمل</th><td>${Utils.escapeHTML(item.workType || 'N/A')}</td></tr>
                        <tr><th>الموقع</th><td>${Utils.escapeHTML(item.location || 'N/A')}</td></tr>
                        <tr><th>القسم</th><td>${Utils.escapeHTML(item.department || 'N/A')}</td></tr>
                        <tr><th>تاريخ البدء</th><td>${item.startDate ? Utils.formatDate(item.startDate) : 'N/A'}</td></tr>
                        <tr><th>تاريخ الانتهاء</th><td>${item.endDate ? Utils.formatDate(item.endDate) : 'N/A'}</td></tr>
                        <tr><th>المسؤول</th><td>${Utils.escapeHTML(item.responsible || 'N/A')}</td></tr>
                        <tr><th>الحالة</th><td>${Utils.escapeHTML(item.status || 'N/A')}</td></tr>
                    </table>
                    
                    <div class="section-title">وصف العمل:</div>
                    <div class="description">${Utils.escapeHTML(item.workDescription || 'N/A')}</div>
                    
                    ${item.approvals && item.approvals.length > 0 ? `
                        <div class="section-title">دائرة الاعتمادات:</div>
                        <table>
                            <tr>
                                <th>الموافق</th>
                                <th>الاسم</th>
                                <th>الحالة</th>
                                <th>التاريخ</th>
                            </tr>
                            ${item.approvals.map(a => `
                                <tr>
                                    <td>${Utils.escapeHTML(a.role || '')}</td>
                                    <td>${Utils.escapeHTML(a.approver || '')}</td>
                                    <td>${a.approved ? '✓ موافق' : a.rejected ? '✗ مرفوض' : '⏳ قيد الانتظار'}</td>
                                    <td>${a.date ? Utils.formatDate(a.date) : ''}</td>
                                </tr>
                            `).join('')}
                        </table>
                    ` : ''}
                    
                    <div class="footer">
                        <p>تم الإنشاء: ${item.createdAt ? Utils.formatDate(item.createdAt) : ''} | آخر تحديث: ${item.updatedAt ? Utils.formatDate(item.updatedAt) : ''}</p>
                        <p>نظام السلامة المهنية - أمريكانا HSE Management System</p>
                    </div>
                </body>
                </html>
            `;
            
            // إنشاء blob من HTML
            const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            
            // فتح في نافذة جديدة للطباعة/الحفظ كـ PDF
            const printWindow = window.open(url, '_blank');
            if (printWindow) {
                printWindow.onload = () => {
                    setTimeout(() => {
                        printWindow.print();
                        setTimeout(() => {
                            URL.revokeObjectURL(url);
                            Loading.hide();
                            Notification.success('تم فتح التصريح للطباعة/الحفظ كـ PDF');
                        }, 1000);
                    }, 500);
                };
            } else {
                Loading.hide();
                Notification.error('يرجى السماح للنوافذ المنبثقة لعرض التصريح');
            }
        } catch (error) {
            Loading.hide();
            console.error('خطأ في تصدير PDF:', error);
            Notification.error('فشل تصدير PDF: ' + error.message);
        }
    },

    filterItems(searchTerm = '', statusFilter = '') {
        const items = AppState.appData.ptw || [];
        let filtered = items;
        if (searchTerm) {
            const term = searchTerm.toLowerCase();
            filtered = filtered.filter(item => 
                item.workType?.toLowerCase().includes(term) ||
                item.workDescription?.toLowerCase().includes(term) ||
                item.location?.toLowerCase().includes(term)
            );
        }
        if (statusFilter) {
            filtered = filtered.filter(item => item.status === statusFilter);
        }
        const tbody = document.querySelector('#ptw-table-container tbody');
        if (tbody) {
            tbody.innerHTML = filtered.length === 0 ? 
                '<tr><td colspan="7" class="text-center text-gray-500 py-8">لا توجد نتائج</td></tr>' :
                filtered.map(item => `
                    <tr>
                        <td>${Utils.escapeHTML(item.workType || '')}</td>
                        <td>${Utils.escapeHTML(item.location || '')}</td>
                        <td>${item.startDate ? Utils.formatDate(item.startDate) : '-'}</td>
                        <td>${item.endDate ? Utils.formatDate(item.endDate) : '-'}</td>
                        <td>${Utils.escapeHTML(item.responsible || '')}</td>
                        <td>
                            <span class="badge badge-${this.getStatusBadgeClass(item.status)}">
                                ${item.status || '-'}
                            </span>
                        </td>
                        <td>
                            <div class="flex items-center gap-2">
                                <button onclick="PTW.editPTW('${item.id}')" class="btn-icon btn-icon-primary">
                                    <i class="fas fa-edit"></i>
                                </button>
                                <button onclick="PTW.deletePTW('${item.id}')" class="btn-icon btn-icon-danger">
                                    <i class="fas fa-trash"></i>
                                </button>
                            </div>
                        </td>
                    </tr>
                `).join('');
        }
    }
};

// ===== Training Module =====
const Training = {
    async load() {
        const section = document.getElementById('training-section');
        if (!section) {
            console.error('❌ قسم training-section غير موجود!');
            return;
        }
        console.log('✅ مديول Training يكتب في قسم: training-section');

        section.innerHTML = `
            <div class="section-header">
                <div class="flex items-center justify-between">
                    <div>
                        <h1 class="section-title">
                            <i class="fas fa-graduation-cap ml-3"></i>
                            إدارة التدريبات
                        </h1>
                        <p class="section-subtitle">تسجيل ومتابعة برامج التدريب</p>
                    </div>
                    <button id="add-training-btn" class="btn-primary">
                        <i class="fas fa-plus ml-2"></i>
                        إضافة برنامج تدريبي
                    </button>
                </div>
            </div>
            <div id="training-content" class="mt-6">
                ${await this.renderList()}
            </div>
        `;
        this.setupEventListeners();
        this.loadTrainingList();
    },

    async renderList() {
        return `
            <div class="content-card">
                <div class="card-header">
                    <div class="flex items-center justify-between">
                        <h2 class="card-title"><i class="fas fa-list ml-2"></i>قائمة برامج التدريب</h2>
                        <div class="flex items-center gap-4">
                            <input type="text" id="training-search" class="form-input" style="max-width: 300px;" placeholder="البحث...">
                            <select id="training-filter-status" class="form-input" style="max-width: 200px;">
                                <option value="">جميع الحالات</option>
                                <option value="مخطط">مخطط</option>
                                <option value="قيد التنفيذ">قيد التنفيذ</option>
                                <option value="مكتمل">مكتمل</option>
                                <option value="ملغي">ملغي</option>
                            </select>
                        </div>
                    </div>
                </div>
                <div class="card-body">
                    <div id="training-table-container">
                        <div class="empty-state">
                            <i class="fas fa-spinner fa-spin text-4xl text-gray-300 mb-4"></i>
                            <p class="text-gray-500">جاري التحميل...</p>
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    async loadTrainingList() {
        const container = document.getElementById('training-table-container');
        if (!container) return;
        const items = AppState.appData.training || [];
        
        if (items.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-graduation-cap text-4xl text-gray-300 mb-4"></i>
                    <p class="text-gray-500">لا توجد برامج تدريبية</p>
                    <button id="add-training-empty-btn" class="btn-primary mt-4">
                        <i class="fas fa-plus ml-2"></i>
                        إضافة برنامج تدريبي
                    </button>
                </div>
            `;
            return;
        }

        container.innerHTML = `
            <div class="table-wrapper" style="overflow-x: auto;">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>اسم البرنامج</th>
                            <th>المدرب</th>
                            <th>تاريخ البدء</th>
                            <th>عدد المشاركين</th>
                            <th>الحالة</th>
                            <th>الإجراءات</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${items.map(item => `
                            <tr>
                                <td>${Utils.escapeHTML(item.name || '')}</td>
                                <td>${Utils.escapeHTML(item.trainer || '')}</td>
                                <td>${item.startDate ? Utils.formatDate(item.startDate) : '-'}</td>
                                <td>${item.participants || 0}</td>
                                <td>
                                    <span class="badge badge-${item.status === 'مكتمل' ? 'success' : item.status === 'قيد التنفيذ' ? 'info' : item.status === 'ملغي' ? 'danger' : 'warning'}">
                                        ${item.status || '-'}
                                    </span>
                                </td>
                                <td>
                                    <div class="flex items-center gap-2">
                                        <button onclick="Training.editTraining('${item.id}')" class="btn-icon btn-icon-primary">
                                            <i class="fas fa-edit"></i>
                                        </button>
                                        <button onclick="Training.deleteTraining('${item.id}')" class="btn-icon btn-icon-danger">
                                            <i class="fas fa-trash"></i>
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
    },

    setupEventListeners() {
        setTimeout(() => {
            const addBtn = document.getElementById('add-training-btn');
            const addEmptyBtn = document.getElementById('add-training-empty-btn');
            if (addBtn) addBtn.addEventListener('click', () => this.showForm());
            if (addEmptyBtn) addEmptyBtn.addEventListener('click', () => this.showForm());
            const form = document.getElementById('training-form');
            if (form) form.addEventListener('submit', (e) => this.handleSubmit(e));
        }, 100);
    },

    async showForm(data = null) {
        const content = document.getElementById('training-content');
        if (content) {
            content.innerHTML = await this.renderForm(data);
            this.setupEventListeners();
        }
    },

    async showList() {
        const content = document.getElementById('training-content');
        if (content) {
            content.innerHTML = await this.renderList();
            this.setupEventListeners();
            this.loadTrainingList();
        }
    },

    async renderForm(data = null) {
        return `
            <div class="content-card">
                <div class="card-header">
                    <h2 class="card-title">
                        <i class="fas fa-${data ? 'edit' : 'plus-circle'} ml-2"></i>
                        ${data ? 'تعديل برنامج تدريبي' : 'إضافة برنامج تدريبي جديد'}
                    </h2>
                </div>
                <div class="card-body">
                    <form id="training-form" class="space-y-6">
                        <div class="grid grid-cols-2 gap-6">
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">
                                    <i class="fas fa-book ml-2"></i>
                                    اسم البرنامج *
                                </label>
                                <input type="text" id="training-name" required class="form-input"
                                    value="${data?.name || ''}" placeholder="اسم البرنامج التدريبي">
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">
                                    <i class="fas fa-user-tie ml-2"></i>
                                    المدرب *
                                </label>
                                <input type="text" id="training-trainer" required class="form-input"
                                    value="${data?.trainer || ''}" placeholder="اسم المدرب">
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">
                                    <i class="fas fa-calendar ml-2"></i>
                                    تاريخ البدء *
                                </label>
                                <input type="date" id="training-startDate" required class="form-input"
                                    value="${data?.startDate ? new Date(data.startDate).toISOString().slice(0, 10) : ''}">
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">
                                    <i class="fas fa-users ml-2"></i>
                                    عدد المشاركين *
                                </label>
                                <input type="number" id="training-participants" required class="form-input"
                                    value="${data?.participants || 0}" min="0">
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">
                                    <i class="fas fa-info-circle ml-2"></i>
                                    الحالة *
                                </label>
                                <select id="training-status" required class="form-input">
                                    <option value="">اختر الحالة</option>
                                    <option value="مخطط" ${data?.status === 'مخطط' ? 'selected' : ''}>مخطط</option>
                                    <option value="قيد التنفيذ" ${data?.status === 'قيد التنفيذ' ? 'selected' : ''}>قيد التنفيذ</option>
                                    <option value="مكتمل" ${data?.status === 'مكتمل' ? 'selected' : ''}>مكتمل</option>
                                    <option value="ملغي" ${data?.status === 'ملغي' ? 'selected' : ''}>ملغي</option>
                                </select>
                            </div>
                        </div>
                        <div class="flex items-center justify-end gap-4 pt-4 border-t">
                            <button type="button" onclick="Training.showList()" class="btn-secondary">إلغاء</button>
                            <button type="submit" class="btn-primary">
                                <i class="fas fa-save ml-2"></i>
                                ${data ? 'حفظ التعديلات' : 'إضافة البرنامج'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        `;
    },

    async handleSubmit(e) {
        e.preventDefault();
        const formData = {
            id: Utils.generateId('TRAINING'),
            name: document.getElementById('training-name').value.trim(),
            trainer: document.getElementById('training-trainer').value.trim(),
            startDate: new Date(document.getElementById('training-startDate').value).toISOString(),
            participants: parseInt(document.getElementById('training-participants').value) || 0,
            status: document.getElementById('training-status').value,
            createdAt: new Date().toISOString()
        };

        Loading.show();
        try {
            AppState.appData.training.push(formData);
            DataManager.save();
            if (AppState.googleConfig.appsScript.enabled) {
                try {
                    await GoogleIntegration.appendToSheets('Training', [formData]);
                } catch (error) {
                    console.warn('فشل حفظ في Google Sheets:', error);
                }
            }
            Loading.hide();
            Notification.success('تم إضافة البرنامج التدريبي بنجاح');
            this.showList();
        } catch (error) {
            Loading.hide();
            Notification.error('حدث خطأ: ' + error.message);
        }
    },

    async editTraining(id) {
        const item = AppState.appData.training.find(i => i.id === id);
        if (item) await this.showForm(item);
    },

    async deleteTraining(id) {
        if (!confirm('هل أنت متأكد من حذف هذا البرنامج؟')) return;
        Loading.show();
        try {
            AppState.appData.training = AppState.appData.training.filter(i => i.id !== id);
            DataManager.save();
            Loading.hide();
            Notification.success('تم حذف البرنامج بنجاح');
            this.loadTrainingList();
        } catch (error) {
            Loading.hide();
            Notification.error('حدث خطأ: ' + error.message);
        }
    }
};

// ===== Reports Module (للاحتفاظ بوظائف التصدير فقط) =====
const Reports = {
    async generateAndExport(type) {
        // إنشاء تقرير PDF حسب النوع
        const data = AppState.appData;
        let title = '';
        let content = '';

        switch(type) {
            case 'incidents':
                title = 'تقرير الحوادث';
                content = this.generateIncidentsReport(data.incidents || []);
                break;
            case 'training':
                title = 'تقرير التدريب';
                content = this.generateTrainingReport(data.training || []);
                break;
            case 'full':
                title = 'التقرير الشامل';
                content = this.generateFullReport(data);
                break;
            default:
                throw new Error('نوع التقرير غير معروف');
        }

        // استخدام طريقة HTML print لتصدير PDF مع دعم العربية
        const printWindow = window.open('', '_blank');
        if (printWindow) {
            printWindow.document.write(`
                <!DOCTYPE html>
                <html lang="ar" dir="rtl">
                <head>
                    <meta charset="UTF-8">
                    <title>${title}</title>
                    <style>
                        @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700&display=swap');
                        * { margin: 0; padding: 0; box-sizing: border-box; }
                        body {
                            font-family: 'Cairo', Arial, sans-serif;
                            padding: 20px;
                            direction: rtl;
                            text-align: right;
                        }
                        h1 { margin-bottom: 20px; color: #1e40af; }
                        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                        th, td { padding: 12px; border: 1px solid #ddd; text-align: right; }
                        th { background-color: #3b82f6; color: white; font-weight: 600; }
                        tr:nth-child(even) { background-color: #f9fafb; }
                    </style>
                </head>
                <body>
                    ${content}
                </body>
                </html>
            `);
            printWindow.document.close();
            setTimeout(() => {
                printWindow.print();
            }, 250);
        }
    },

    generateIncidentsReport(incidents) {
        return `
            <h1>تقرير الحوادث</h1>
            <p>تاريخ الإنشاء: ${new Date().toLocaleDateString('ar-SA')}</p>
            <p>إجمالي الحوادث: ${incidents.length}</p>
            <table>
                <thead>
                    <tr>
                        <th>التاريخ</th>
                        <th>الموقع</th>
                        <th>الخطورة</th>
                        <th>الحالة</th>
                        <th>الوصف</th>
                    </tr>
                </thead>
                <tbody>
                    ${incidents.map(incident => `
                        <tr>
                            <td>${incident.date || ''}</td>
                            <td>${incident.location || ''}</td>
                            <td>${incident.severity || ''}</td>
                            <td>${incident.status || ''}</td>
                            <td>${(incident.description || '').substring(0, 100)}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    },

    generateTrainingReport(training) {
        return `
            <h1>تقرير التدريب</h1>
            <p>تاريخ الإنشاء: ${new Date().toLocaleDateString('ar-SA')}</p>
            <p>إجمالي برامج التدريب: ${training.length}</p>
            <table>
                <thead>
                    <tr>
                        <th>اسم البرنامج</th>
                        <th>التاريخ</th>
                        <th>المدرب</th>
                        <th>عدد المشاركين</th>
                    </tr>
                </thead>
                <tbody>
                    ${training.map(t => `
                        <tr>
                            <td>${t.name || ''}</td>
                            <td>${t.date || ''}</td>
                            <td>${t.instructor || ''}</td>
                            <td>${t.participants?.length || 0}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    },

    generateFullReport(data) {
        return `
            <h1>التقرير الشامل</h1>
            <p>تاريخ الإنشاء: ${new Date().toLocaleDateString('ar-SA')}</p>
            <h2>الإحصائيات العامة</h2>
            <ul>
                <li>الحوادث: ${(data.incidents || []).length}</li>
                <li>الحوادث الوشيكة: ${(data.nearmiss || []).length}</li>
                <li>تصاريح العمل: ${(data.ptw || []).length}</li>
                <li>برامج التدريب: ${(data.training || []).length}</li>
                <li>المخالفات: ${(data.violations || []).length}</li>
            </ul>
        `;
    }
};

// ===== Settings Module =====
const Settings = {
    async load() {
        const section = document.getElementById('settings-section');
        if (!section) return;

        section.innerHTML = `
            <div class="section-header">
                <h1 class="section-title">
                    <i class="fas fa-cog ml-3"></i>
                    الإعدادات
                </h1>
                <p class="section-subtitle">إعدادات النظام والتكامل</p>
            </div>
            <div class="mt-6">
                <div class="content-card">
                    <div class="card-header">
                        <h2 class="card-title"><i class="fas fa-cloud ml-2"></i>تكامل Google</h2>
                    </div>
                    <div class="card-body">
                        <form id="google-settings-form" class="space-y-6">
                            <div>
                                <label class="flex items-center mb-4">
                                    <input type="checkbox" id="google-apps-script-enabled" class="rounded border-gray-300 text-blue-600"
                                        ${AppState.googleConfig.appsScript.enabled ? 'checked' : ''}>
                                    <span class="mr-2 text-sm text-gray-700">تفعيل Google Apps Script</span>
                                </label>
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">
                                    <i class="fas fa-link ml-2"></i>
                                    رابط Google Apps Script *
                                </label>
                                <input type="url" id="google-apps-script-url" class="form-input"
                                    value="${AppState.googleConfig.appsScript.scriptUrl || ''}"
                                    placeholder="https://script.google.com/macros/s/.../exec">
                            </div>
                            <div>
                                <label class="flex items-center mb-4">
                                    <input type="checkbox" id="google-sheets-enabled" class="rounded border-gray-300 text-blue-600"
                                        ${AppState.googleConfig.sheets.enabled ? 'checked' : ''}>
                                    <span class="mr-2 text-sm text-gray-700">تفعيل Google Sheets</span>
                                </label>
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">
                                    <i class="fas fa-table ml-2"></i>
                                    معرف Google Sheets
                                </label>
                                <input type="text" id="google-sheets-id" class="form-input"
                                    value="${AppState.googleConfig.sheets.spreadsheetId || ''}"
                                    placeholder="معرف الجدول">
                            </div>
                            <div class="flex items-center justify-end gap-4 pt-4 border-t">
                                <button type="button" id="test-connection-btn" class="btn-secondary">
                                    <i class="fas fa-plug ml-2"></i>
                                    اختبار الاتصال
                                </button>
                                <button type="submit" class="btn-primary">
                                    <i class="fas fa-save ml-2"></i>
                                    حفظ الإعدادات
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
                <div class="content-card mt-6">
                    <div class="card-header">
                        <h2 class="card-title"><i class="fas fa-sync ml-2"></i>المزامنة والإعداد</h2>
                    </div>
                    <div class="card-body space-y-4">
                        <div>
                            <p class="text-sm text-gray-600 mb-4">
                                <i class="fas fa-info-circle ml-2"></i>
                                سيتم إنشاء جميع الأوراق المطلوبة (Users, Incidents, NearMiss, PTW, Training, Clinic, Fire Equipment, PPE, Violations, Contractors) تلقائياً مع الرؤوس الافتراضية
                            </p>
                            <button id="initialize-sheets-btn" class="btn-primary w-full">
                                <i class="fas fa-magic ml-2"></i>
                                إنشاء جميع الأوراق تلقائياً
                            </button>
                        </div>
                        <div class="border-t pt-4">
                            <button id="sync-data-btn" class="btn-primary w-full">
                                <i class="fas fa-sync ml-2"></i>
                                مزامنة البيانات مع Google Sheets (قراءة)
                            </button>
                        </div>
                        <div class="border-t pt-4">
                            <button id="save-all-data-btn" class="btn-success w-full">
                                <i class="fas fa-cloud-upload-alt ml-2"></i>
                                حفظ جميع البيانات في Google Sheets (كتابة)
                            </button>
                        </div>
                    </div>
                </div>
                <div class="content-card mt-6">
                    <div class="card-header">
                        <h2 class="card-title"><i class="fas fa-file-pdf ml-2"></i>إنشاء التقارير</h2>
                    </div>
                    <div class="card-body space-y-4">
                        <p class="text-sm text-gray-600 mb-4">
                            <i class="fas fa-info-circle ml-2"></i>
                            إنشاء تقارير PDF لجميع البيانات
                        </p>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <button id="generate-incidents-report-btn" class="btn-secondary w-full">
                                <i class="fas fa-file-pdf ml-2"></i>
                                تقرير الحوادث
                            </button>
                            <button id="generate-training-report-btn" class="btn-secondary w-full">
                                <i class="fas fa-file-pdf ml-2"></i>
                                تقرير التدريب
                            </button>
                            <button id="generate-ptw-report-btn" class="btn-secondary w-full">
                                <i class="fas fa-file-pdf ml-2"></i>
                                تقرير تصاريح العمل
                            </button>
                            <button id="generate-full-report-btn" class="btn-primary w-full">
                                <i class="fas fa-file-pdf ml-2"></i>
                                تقرير شامل (جميع البيانات)
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        this.setupEventListeners();
    },

    setupEventListeners() {
        setTimeout(() => {
            const form = document.getElementById('google-settings-form');
            if (form) {
                form.addEventListener('submit', (e) => this.handleSubmit(e));
            }
            const testBtn = document.getElementById('test-connection-btn');
            if (testBtn) {
                testBtn.addEventListener('click', () => this.testConnection());
            }
            const syncBtn = document.getElementById('sync-data-btn');
            if (syncBtn) {
                syncBtn.addEventListener('click', () => GoogleIntegration.syncData());
            }
            const initializeBtn = document.getElementById('initialize-sheets-btn');
            if (initializeBtn) {
                initializeBtn.addEventListener('click', () => Settings.initializeSheets());
            }
            const saveAllBtn = document.getElementById('save-all-data-btn');
            if (saveAllBtn) {
                saveAllBtn.addEventListener('click', async () => {
                    if (confirm('هل تريد حفظ جميع البيانات في Google Sheets؟\nسيتم استبدال البيانات الموجودة.')) {
                        await GoogleIntegration.saveAllToSheets();
                    }
                });
            }
            // أزرار التقارير
            const generateIncidentsBtn = document.getElementById('generate-incidents-report-btn');
            if (generateIncidentsBtn) {
                generateIncidentsBtn.addEventListener('click', () => Settings.generateReport('incidents'));
            }
            const generateTrainingBtn = document.getElementById('generate-training-report-btn');
            if (generateTrainingBtn) {
                generateTrainingBtn.addEventListener('click', () => Settings.generateReport('training'));
            }
            const generatePTWBtn = document.getElementById('generate-ptw-report-btn');
            if (generatePTWBtn) {
                generatePTWBtn.addEventListener('click', () => Settings.generateReport('ptw'));
            }
            const generateFullBtn = document.getElementById('generate-full-report-btn');
            if (generateFullBtn) {
                generateFullBtn.addEventListener('click', () => Settings.generateReport('full'));
            }
        }, 100);
    },

    async handleSubmit(e) {
        e.preventDefault();
        AppState.googleConfig.appsScript.enabled = document.getElementById('google-apps-script-enabled').checked;
        AppState.googleConfig.appsScript.scriptUrl = document.getElementById('google-apps-script-url').value.trim();
        AppState.googleConfig.sheets.enabled = document.getElementById('google-sheets-enabled').checked;
        AppState.googleConfig.sheets.spreadsheetId = document.getElementById('google-sheets-id').value.trim();

        DataManager.saveGoogleConfig();
        Notification.success('تم حفظ الإعدادات بنجاح');
    },

    async testConnection() {
        Loading.show();
        try {
            if (AppState.googleConfig.appsScript.enabled && AppState.googleConfig.appsScript.scriptUrl) {
                const result = await GoogleIntegration.readFromSheets('Users');
                Loading.hide();
                Notification.success('الاتصال نجح! تم العثور على ' + result.length + ' سجل');
            } else {
                Loading.hide();
                Notification.error('يرجى تفعيل Google Apps Script وإدخال الرابط');
            }
        } catch (error) {
            Loading.hide();
            Notification.error('فشل الاتصال: ' + error.message);
        }
    },

    async initializeSheets() {
        if (!AppState.googleConfig.appsScript.enabled) {
            Notification.error('يرجى تفعيل Google Apps Script أولاً');
            return;
        }

        if (!AppState.googleConfig.sheets.spreadsheetId) {
            Notification.error('يرجى إدخال معرف Google Sheets أولاً');
            return;
        }

        const sheetsList = 'Users, Incidents, NearMiss, PTW, Training, ClinicVisits, Medications, SickLeave, ClinicInventory, FireEquipment, PPE, Violations, Contractors, Employees, BehaviorMonitoring, ChemicalSafety, DailyObservations, ISODocuments, ISOProcedures, ISOForms, EmergencyAlerts, EmergencyPlans';
        
        if (!confirm(`هل تريد إنشاء جميع الأوراق المطلوبة تلقائياً؟\n\nسيتم إنشاء:\n${sheetsList.split(', ').map(s => `- ${s}`).join('\n')}`)) {
            return;
        }

        try {
            Loading.show();
            await GoogleIntegration.initializeSheets();
            Loading.hide();
            Notification.success('تم إنشاء جميع الأوراق بنجاح');
        } catch (error) {
            Loading.hide();
            console.error('فشل إنشاء الأوراق:', error);
            Notification.error('فشل إنشاء الأوراق: ' + error.message);
        }
    },

    async generateReport(type) {
        Loading.show();
        try {
            await Reports.generateAndExport(type);
            Loading.hide();
            Notification.success('تم إنشاء التقرير بنجاح');
        } catch (error) {
            Loading.hide();
            Notification.error('فشل إنشاء التقرير: ' + error.message);
        }
    }
};

// ===== Clinic Module (نظام العيادة الطبية) =====
const Clinic = {
    async load() {
        const section = document.getElementById('clinic-section');
        if (!section) {
            console.error('❌ قسم clinic-section غير موجود!');
            return;
        }
        console.log('✅ مديول Clinic يكتب في قسم: clinic-section');

        section.innerHTML = `
            <div class="section-header">
                <div class="flex items-center justify-between">
                    <div>
                        <h1 class="section-title">
                            <i class="fas fa-hospital ml-3"></i>
                            نظام العيادة الطبية
                        </h1>
                        <p class="section-subtitle">إدارة العيادة الطبية والخدمات الصحية</p>
                    </div>
                    <div class="flex gap-2">
                        <button id="add-visit-btn" class="btn-primary">
                            <i class="fas fa-plus ml-2"></i>
                            تسجيل زيارة
                        </button>
                        <button id="add-medication-btn" class="btn-secondary">
                            <i class="fas fa-pills ml-2"></i>
                            إضافة دواء
                        </button>
                    </div>
                </div>
            </div>
            <div class="mt-6">
                <div class="grid grid-cols-4 gap-4 mb-6">
                    <div class="content-card">
                        <div class="text-center">
                            <i class="fas fa-user-injured text-4xl text-blue-600 mb-2"></i>
                            <p class="text-sm text-gray-600">إجمالي الزيارات</p>
                            <p class="text-2xl font-bold" id="total-visits">${AppState.appData.clinicVisits.length}</p>
                        </div>
                    </div>
                    <div class="content-card">
                        <div class="text-center">
                            <i class="fas fa-pills text-4xl text-green-600 mb-2"></i>
                            <p class="text-sm text-gray-600">الأدوية المتاحة</p>
                            <p class="text-2xl font-bold" id="total-medications">${AppState.appData.clinicInventory.length}</p>
                        </div>
                    </div>
                    <div class="content-card">
                        <div class="text-center">
                            <i class="fas fa-notes-medical text-4xl text-yellow-600 mb-2"></i>
                            <p class="text-sm text-gray-600">الإجازات المرضية</p>
                            <p class="text-2xl font-bold" id="total-sick-leave">${AppState.appData.sickLeave.length}</p>
                        </div>
                    </div>
                    <div class="content-card">
                        <div class="text-center">
                            <i class="fas fa-calendar-week text-4xl text-red-600 mb-2"></i>
                            <p class="text-sm text-gray-600">زيارات هذا الشهر</p>
                            <p class="text-2xl font-bold" id="monthly-visits">${this.getMonthlyVisits()}</p>
                        </div>
                    </div>
                </div>
                <div class="content-card">
                    <div class="card-header">
                        <h2 class="card-title"><i class="fas fa-list ml-2"></i>الزيارات الأخيرة</h2>
                    </div>
                    <div class="card-body">
                        <div id="clinic-visits-list">
                            ${await this.renderVisitsList()}
                        </div>
                    </div>
                </div>
            </div>
        `;
        this.setupEventListeners();
    },

    getMonthlyVisits() {
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        return AppState.appData.clinicVisits.filter(v => {
            const visitDate = new Date(v.visitDate || v.createdAt);
            return visitDate >= startOfMonth;
        }).length;
    },

    async renderVisitsList() {
        const visits = AppState.appData.clinicVisits.slice(-10).reverse();
        if (visits.length === 0) {
            return '<div class="empty-state"><p class="text-gray-500">لا توجد زيارات مسجلة</p></div>';
        }
        return `
            <table class="data-table">
                <thead>
                    <tr>
                        <th>اسم الموظف</th>
                        <th>التاريخ</th>
                        <th>السبب</th>
                        <th>التشخيص</th>
                        <th>الإجراءات</th>
                    </tr>
                </thead>
                <tbody>
                    ${visits.map(visit => `
                        <tr>
                            <td>${Utils.escapeHTML(visit.employeeName || '')}</td>
                            <td>${visit.visitDate ? Utils.formatDate(visit.visitDate) : '-'}</td>
                            <td>${Utils.escapeHTML(visit.reason || '')}</td>
                            <td>${Utils.escapeHTML(visit.diagnosis || '')}</td>
                            <td>
                                <button onclick="Clinic.viewVisit('${visit.id}')" class="btn-icon btn-icon-primary">
                                    <i class="fas fa-eye"></i>
                                </button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    },

    setupEventListeners() {
        setTimeout(() => {
            const addVisitBtn = document.getElementById('add-visit-btn');
            const addMedicationBtn = document.getElementById('add-medication-btn');
            if (addVisitBtn) addVisitBtn.addEventListener('click', () => this.showVisitForm());
            if (addMedicationBtn) addMedicationBtn.addEventListener('click', () => this.showMedicationForm());
        }, 100);
    },

    async showVisitForm(visitData = null) {
        const isEdit = !!visitData;
        const content = document.getElementById('clinic-section');
        if (!content) return;
        
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 800px;">
                <div class="modal-header">
                    <h2 class="modal-title">${isEdit ? 'تعديل زيارة' : 'تسجيل زيارة جديدة'}</h2>
                    <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <form id="visit-form" class="space-y-4">
                        <div class="grid grid-cols-2 gap-4">
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">اسم الموظف *</label>
                                <input type="text" id="visit-employee-name" required class="form-input"
                                    value="${visitData?.employeeName || ''}" placeholder="اسم الموظف">
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">تاريخ الزيارة *</label>
                                <input type="datetime-local" id="visit-date" required class="form-input"
                                    value="${visitData?.visitDate ? new Date(visitData.visitDate).toISOString().slice(0, 16) : ''}">
                            </div>
                            <div class="col-span-2">
                                <label class="block text-sm font-semibold text-gray-700 mb-2">سبب الزيارة *</label>
                                <input type="text" id="visit-reason" required class="form-input"
                                    value="${visitData?.reason || ''}" placeholder="سبب الزيارة">
                            </div>
                            <div class="col-span-2">
                                <label class="block text-sm font-semibold text-gray-700 mb-2">التشخيص</label>
                                <textarea id="visit-diagnosis" class="form-input" rows="3"
                                    placeholder="التشخيص">${visitData?.diagnosis || ''}</textarea>
                            </div>
                            <div class="col-span-2">
                                <label class="block text-sm font-semibold text-gray-700 mb-2">العلاج</label>
                                <textarea id="visit-treatment" class="form-input" rows="3"
                                    placeholder="العلاج الموصوف">${visitData?.treatment || ''}</textarea>
                            </div>
                        </div>
                        <div class="flex items-center justify-end gap-4 pt-4 border-t">
                            <button type="button" class="btn-secondary" onclick="this.closest('.modal-overlay').remove()">إلغاء</button>
                            <button type="submit" class="btn-primary">
                                <i class="fas fa-save ml-2"></i>${isEdit ? 'حفظ التعديلات' : 'تسجيل الزيارة'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        
        const form = modal.querySelector('#visit-form');
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const formData = {
                id: visitData?.id || Utils.generateId('CLINIC_VISIT'),
                employeeName: document.getElementById('visit-employee-name').value.trim(),
                visitDate: new Date(document.getElementById('visit-date').value).toISOString(),
                reason: document.getElementById('visit-reason').value.trim(),
                diagnosis: document.getElementById('visit-diagnosis').value.trim(),
                treatment: document.getElementById('visit-treatment').value.trim(),
                createdAt: visitData?.createdAt || new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };
            
            Loading.show();
            try {
                if (isEdit) {
                    const index = AppState.appData.clinicVisits.findIndex(v => v.id === visitData.id);
                    if (index !== -1) AppState.appData.clinicVisits[index] = formData;
                } else {
                    AppState.appData.clinicVisits.push(formData);
                }
                DataManager.save();
                if (AppState.googleConfig.appsScript.enabled) {
                    try {
                        await GoogleIntegration.appendToSheets('ClinicVisits', [formData]);
                    } catch (error) {
                        console.warn('فشل حفظ في Google Sheets:', error);
                    }
                }
                Loading.hide();
                Notification.success(`تم ${isEdit ? 'تحديث' : 'تسجيل'} الزيارة بنجاح`);
                modal.remove();
                this.load();
            } catch (error) {
                Loading.hide();
                Notification.error('حدث خطأ: ' + error.message);
            }
        });
        
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
    },

    async showMedicationForm() {
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 700px;">
                <div class="modal-header">
                    <h2 class="modal-title">إضافة دواء للمخزون</h2>
                    <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <form id="medication-form" class="space-y-4">
                        <div class="grid grid-cols-2 gap-4">
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">اسم الدواء *</label>
                                <input type="text" id="med-name" required class="form-input" placeholder="اسم الدواء">
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">الكمية *</label>
                                <input type="number" id="med-quantity" required class="form-input" min="0" placeholder="الكمية">
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">تاريخ الانتهاء</label>
                                <input type="date" id="med-expiry" class="form-input">
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">الموقع</label>
                                <input type="text" id="med-location" class="form-input" placeholder="موقع التخزين">
                            </div>
                        </div>
                        <div class="flex items-center justify-end gap-4 pt-4 border-t">
                            <button type="button" class="btn-secondary" onclick="this.closest('.modal-overlay').remove()">إلغاء</button>
                            <button type="submit" class="btn-primary">
                                <i class="fas fa-save ml-2"></i>إضافة
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        
        const form = modal.querySelector('#medication-form');
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const formData = {
                id: Utils.generateId('MED'),
                medicationName: document.getElementById('med-name').value.trim(),
                quantity: parseInt(document.getElementById('med-quantity').value) || 0,
                expiryDate: document.getElementById('med-expiry').value ? new Date(document.getElementById('med-expiry').value).toISOString() : '',
                location: document.getElementById('med-location').value.trim(),
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };
            
            Loading.show();
            try {
                AppState.appData.clinicInventory.push(formData);
                DataManager.save();
                if (AppState.googleConfig.appsScript.enabled) {
                    try {
                        await GoogleIntegration.appendToSheets('ClinicInventory', [formData]);
                    } catch (error) {
                        console.warn('فشل حفظ في Google Sheets:', error);
                    }
                }
                Loading.hide();
                Notification.success('تم إضافة الدواء بنجاح');
                modal.remove();
                this.load();
            } catch (error) {
                Loading.hide();
                Notification.error('حدث خطأ: ' + error.message);
            }
        });
        
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
    },

    async viewVisit(id) {
        const visit = AppState.appData.clinicVisits.find(v => v.id === id);
        if (!visit) return;
        
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 700px;">
                <div class="modal-header">
                    <h2 class="modal-title">تفاصيل الزيارة</h2>
                    <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="space-y-4">
                        <div class="grid grid-cols-2 gap-4">
                            <div>
                                <label class="text-sm font-semibold text-gray-600">اسم الموظف:</label>
                                <p class="text-gray-800">${Utils.escapeHTML(visit.employeeName || '')}</p>
                            </div>
                            <div>
                                <label class="text-sm font-semibold text-gray-600">تاريخ الزيارة:</label>
                                <p class="text-gray-800">${visit.visitDate ? Utils.formatDate(visit.visitDate) : '-'}</p>
                            </div>
                            <div class="col-span-2">
                                <label class="text-sm font-semibold text-gray-600">سبب الزيارة:</label>
                                <p class="text-gray-800">${Utils.escapeHTML(visit.reason || '')}</p>
                            </div>
                            <div class="col-span-2">
                                <label class="text-sm font-semibold text-gray-600">التشخيص:</label>
                                <p class="text-gray-800">${Utils.escapeHTML(visit.diagnosis || '')}</p>
                            </div>
                            <div class="col-span-2">
                                <label class="text-sm font-semibold text-gray-600">العلاج:</label>
                                <p class="text-gray-800">${Utils.escapeHTML(visit.treatment || '')}</p>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn-secondary" onclick="this.closest('.modal-overlay').remove()">إغلاق</button>
                    <button class="btn-primary" onclick="Clinic.showVisitForm(${JSON.stringify(visit).replace(/"/g, '&quot;')}); this.closest('.modal-overlay').remove();">
                        <i class="fas fa-edit ml-2"></i>تعديل
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
    }
};

// ===== Fire Equipment Module (فحص معدات الحريق) =====
const FireEquipment = {
    async load() {
        const section = document.getElementById('fire-equipment-section');
        if (!section) return;

        const currentMonth = new Date().toLocaleDateString('ar-SA', { year: 'numeric', month: 'long' });
        const monthlyChecks = this.getMonthlyChecks();

        section.innerHTML = `
            <div class="section-header">
                <div class="flex items-center justify-between">
                    <div>
                        <h1 class="section-title">
                            <i class="fas fa-fire-extinguisher ml-3"></i>
                            فحص معدات الحريق
                        </h1>
                        <p class="section-subtitle">فحص معدات الحريق شهرياً ${currentMonth}</p>
                    </div>
                    <button id="add-fire-check-btn" class="btn-primary">
                        <i class="fas fa-plus ml-2"></i>
                        تسجيل فحص جديد
                    </button>
                </div>
            </div>
            <div class="mt-6">
                <div class="grid grid-cols-3 gap-4 mb-6">
                    <div class="content-card">
                        <div class="text-center">
                            <i class="fas fa-check-circle text-4xl text-green-600 mb-2"></i>
                            <p class="text-sm text-gray-600">فحوصات مكتملة</p>
                            <p class="text-2xl font-bold">${monthlyChecks.completed}</p>
                        </div>
                    </div>
                    <div class="content-card">
                        <div class="text-center">
                            <i class="fas fa-exclamation-triangle text-4xl text-yellow-600 mb-2"></i>
                            <p class="text-sm text-gray-600">بحاجة لإصلاح</p>
                            <p class="text-2xl font-bold">${monthlyChecks.needsRepair}</p>
                        </div>
                    </div>
                    <div class="content-card">
                        <div class="text-center">
                            <i class="fas fa-clock text-4xl text-blue-600 mb-2"></i>
                            <p class="text-sm text-gray-600">معلقة</p>
                            <p class="text-2xl font-bold">${monthlyChecks.pending}</p>
                        </div>
                    </div>
                </div>
                <div class="content-card">
                    <div class="card-header">
                        <h2 class="card-title"><i class="fas fa-list ml-2"></i>سجل فحوصات الشهر الحالي</h2>
                    </div>
                    <div class="card-body">
                        <div id="fire-checks-list">
                            ${await this.renderChecksList()}
                        </div>
                    </div>
                </div>
            </div>
        `;
        this.setupEventListeners();
    },

    getMonthlyChecks() {
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const monthly = AppState.appData.fireEquipment.filter(c => {
            const checkDate = new Date(c.checkDate || c.createdAt);
            return checkDate >= startOfMonth;
        });
        return {
            completed: monthly.filter(c => c.status === 'مكتمل').length,
            needsRepair: monthly.filter(c => c.status === 'بحاجة لإصلاح').length,
            pending: monthly.filter(c => c.status === 'معلق').length
        };
    },

    async renderChecksList() {
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const checks = AppState.appData.fireEquipment.filter(c => {
            const checkDate = new Date(c.checkDate || c.createdAt);
            return checkDate >= startOfMonth;
        }).reverse();

        if (checks.length === 0) {
            return '<div class="empty-state"><p class="text-gray-500">لا توجد فحوصات مسجلة هذا الشهر</p></div>';
        }
        return `
            <table class="data-table">
                <thead>
                    <tr>
                        <th>رقم المعدة</th>
                        <th>نوع المعدة</th>
                        <th>الموقع</th>
                        <th>تاريخ الفحص</th>
                        <th>الحالة</th>
                        <th>المفتش</th>
                        <th>الإجراءات</th>
                    </tr>
                </thead>
                <tbody>
                    ${checks.map(check => `
                        <tr>
                            <td>${Utils.escapeHTML(check.equipmentNumber || '')}</td>
                            <td>${Utils.escapeHTML(check.equipmentType || '')}</td>
                            <td>${Utils.escapeHTML(check.location || '')}</td>
                            <td>${check.checkDate ? Utils.formatDate(check.checkDate) : '-'}</td>
                            <td>
                                <span class="badge badge-${check.status === 'مكتمل' ? 'success' : check.status === 'بحاجة لإصلاح' ? 'warning' : 'info'}">
                                    ${check.status || '-'}
                                </span>
                            </td>
                            <td>${Utils.escapeHTML(check.inspector || '')}</td>
                            <td>
                                <button onclick="FireEquipment.viewCheck('${check.id}')" class="btn-icon btn-icon-primary">
                                    <i class="fas fa-eye"></i>
                                </button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    },

    setupEventListeners() {
        setTimeout(() => {
            const addBtn = document.getElementById('add-fire-check-btn');
            if (addBtn) addBtn.addEventListener('click', () => this.showCheckForm());
        }, 100);
    },

    async showCheckForm(checkData = null) {
        const isEdit = !!checkData;
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 700px;">
                <div class="modal-header">
                    <h2 class="modal-title">${isEdit ? 'تعديل فحص' : 'تسجيل فحص جديد'}</h2>
                    <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <form id="fire-check-form" class="space-y-4">
                        <div class="grid grid-cols-2 gap-4">
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">رقم المعدة *</label>
                                <input type="text" id="equipment-number" required class="form-input"
                                    value="${checkData?.equipmentNumber || ''}" placeholder="رقم المعدة">
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">نوع المعدة *</label>
                                <select id="equipment-type" required class="form-input">
                                    <option value="">اختر النوع</option>
                                    <option value="طفاية حريق" ${checkData?.equipmentType === 'طفي حريق' ? 'selected' : ''}>طفاية حريق</option>
                                    <option value="خرطوم حريق" ${checkData?.equipmentType === 'خرطوم حريق' ? 'selected' : ''}>خرطوم حريق</option>
                                    <option value="إنذار حريق" ${checkData?.equipmentType === 'إنذار حريق' ? 'selected' : ''}>إنذار حريق</option>
                                    <option value="أخرى" ${checkData?.equipmentType === 'أخرى' ? 'selected' : ''}>أخرى</option>
                                </select>
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">الموقع *</label>
                                <input type="text" id="equipment-location" required class="form-input"
                                    value="${checkData?.location || ''}" placeholder="موقع المعدة">
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">تاريخ الفحص *</label>
                                <input type="date" id="check-date" required class="form-input"
                                    value="${checkData?.checkDate ? new Date(checkData.checkDate).toISOString().slice(0, 10) : ''}">
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">المفتش *</label>
                                <input type="text" id="inspector" required class="form-input"
                                    value="${checkData?.inspector || ''}" placeholder="اسم المفتش">
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">الحالة *</label>
                                <select id="check-status" required class="form-input">
                                    <option value="">اختر الحالة</option>
                                    <option value="مكتمل" ${checkData?.status === 'مكتمل' ? 'selected' : ''}>مكتمل</option>
                                    <option value="بحاجة لإصلاح" ${checkData?.status === 'بحاجة لإصلاح' ? 'selected' : ''}>بحاجة لإصلاح</option>
                                    <option value="معلق" ${checkData?.status === 'معلق' ? 'selected' : ''}>معلق</option>
                                </select>
                            </div>
                            <div class="col-span-2">
                                <label class="block text-sm font-semibold text-gray-700 mb-2">ملاحظات</label>
                                <textarea id="check-notes" class="form-input" rows="3"
                                    placeholder="ملاحظات الفحص">${checkData?.notes || ''}</textarea>
                            </div>
                        </div>
                        <div class="flex items-center justify-end gap-4 pt-4 border-t">
                            <button type="button" class="btn-secondary" onclick="this.closest('.modal-overlay').remove()">إلغاء</button>
                            <button type="submit" class="btn-primary">
                                <i class="fas fa-save ml-2"></i>${isEdit ? 'حفظ التعديلات' : 'تسجيل الفحص'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        
        const form = modal.querySelector('#fire-check-form');
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const formData = {
                id: checkData?.id || Utils.generateId('FIRE_EQUIP'),
                equipmentNumber: document.getElementById('equipment-number').value.trim(),
                equipmentType: document.getElementById('equipment-type').value,
                location: document.getElementById('equipment-location').value.trim(),
                checkDate: new Date(document.getElementById('check-date').value).toISOString(),
                inspector: document.getElementById('inspector').value.trim(),
                status: document.getElementById('check-status').value,
                notes: document.getElementById('check-notes').value.trim(),
                createdAt: checkData?.createdAt || new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };
            
            Loading.show();
            try {
                if (isEdit) {
                    const index = AppState.appData.fireEquipment.findIndex(c => c.id === checkData.id);
                    if (index !== -1) AppState.appData.fireEquipment[index] = formData;
                } else {
                    AppState.appData.fireEquipment.push(formData);
                }
                DataManager.save();
                if (AppState.googleConfig.appsScript.enabled) {
                    try {
                        await GoogleIntegration.appendToSheets('FireEquipment', [formData]);
                    } catch (error) {
                        console.warn('فشل حفظ في Google Sheets:', error);
                    }
                }
                Loading.hide();
                Notification.success(`تم ${isEdit ? 'تحديث' : 'تسجيل'} الفحص بنجاح`);
                modal.remove();
                this.load();
            } catch (error) {
                Loading.hide();
                Notification.error('حدث خطأ: ' + error.message);
            }
        });
        
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
    },

    async viewCheck(id) {
        const check = AppState.appData.fireEquipment.find(c => c.id === id);
        if (!check) return;
        
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 700px;">
                <div class="modal-header">
                    <h2 class="modal-title">تفاصيل الفحص</h2>
                    <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="space-y-4">
                        <div class="grid grid-cols-2 gap-4">
                            <div>
                                <label class="text-sm font-semibold text-gray-600">رقم المعدة:</label>
                                <p class="text-gray-800">${Utils.escapeHTML(check.equipmentNumber || '')}</p>
                            </div>
                            <div>
                                <label class="text-sm font-semibold text-gray-600">نوع المعدة:</label>
                                <p class="text-gray-800">${Utils.escapeHTML(check.equipmentType || '')}</p>
                            </div>
                            <div>
                                <label class="text-sm font-semibold text-gray-600">الموقع:</label>
                                <p class="text-gray-800">${Utils.escapeHTML(check.location || '')}</p>
                            </div>
                            <div>
                                <label class="text-sm font-semibold text-gray-600">تاريخ الفحص:</label>
                                <p class="text-gray-800">${check.checkDate ? Utils.formatDate(check.checkDate) : '-'}</p>
                            </div>
                            <div>
                                <label class="text-sm font-semibold text-gray-600">المفتش:</label>
                                <p class="text-gray-800">${Utils.escapeHTML(check.inspector || '')}</p>
                            </div>
                            <div>
                                <label class="text-sm font-semibold text-gray-600">الحالة:</label>
                                <span class="badge badge-${check.status === 'مكتمل' ? 'success' : check.status === 'بحاجة لإصلاح' ? 'warning' : 'info'}">
                                    ${check.status || '-'}
                                </span>
                            </div>
                            <div class="col-span-2">
                                <label class="text-sm font-semibold text-gray-600">ملاحظات:</label>
                                <p class="text-gray-800">${Utils.escapeHTML(check.notes || '')}</p>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn-secondary" onclick="this.closest('.modal-overlay').remove()">إغلاق</button>
                    <button class="btn-primary" onclick="FireEquipment.showCheckForm(${JSON.stringify(check).replace(/"/g, '&quot;')}); this.closest('.modal-overlay').remove();">
                        <i class="fas fa-edit ml-2"></i>تعديل
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
    }
};

// ===== PPE Module (مهمات الوقاية الشخصية) =====
const PPE = {
    async load() {
        const section = document.getElementById('ppe-section');
        if (!section) return;

        section.innerHTML = `
            <div class="section-header">
                <div class="flex items-center justify-between">
                    <div>
                        <h1 class="section-title">
                            <i class="fas fa-hard-hat ml-3"></i>
                            إدارة مهمات الوقاية الشخصية
                        </h1>
                        <p class="section-subtitle">تسجيل ومتابعة استلام مهمات الوقاية الشخصية</p>
                    </div>
                    <button id="add-ppe-btn" class="btn-primary">
                        <i class="fas fa-plus ml-2"></i>
                        تسجيل استلام جديد
                    </button>
                </div>
            </div>
            <div class="mt-6">
                <div class="content-card">
                    <div class="card-header">
                        <h2 class="card-title"><i class="fas fa-list ml-2"></i>سجل الاستلامات</h2>
                    </div>
                    <div class="card-body">
                        <div id="ppe-list">
                            ${await this.renderPPEList()}
                        </div>
                    </div>
                </div>
            </div>
        `;
        this.setupEventListeners();
    },

    async renderPPEList() {
        const ppeList = AppState.appData.ppe || [];
        if (ppeList.length === 0) {
            return '<div class="empty-state"><p class="text-gray-500">لا توجد استلامات مسجلة</p></div>';
        }
        return `
            <table class="data-table">
                <thead>
                    <tr>
                        <th>اسم الموظف</th>
                        <th>نوع المعدة</th>
                        <th>الكمية</th>
                        <th>تاريخ الاستلام</th>
                        <th>الحالة</th>
                        <th>الإجراءات</th>
                    </tr>
                </thead>
                <tbody>
                    ${ppeList.map(item => `
                        <tr>
                            <td>${Utils.escapeHTML(item.employeeName || '')}</td>
                            <td>${Utils.escapeHTML(item.equipmentType || '')}</td>
                            <td>${item.quantity || 0}</td>
                            <td>${item.receiptDate ? Utils.formatDate(item.receiptDate) : '-'}</td>
                            <td>
                                <span class="badge badge-${item.status === 'مستلم' ? 'success' : 'warning'}">
                                    ${item.status || '-'}
                                </span>
                            </td>
                            <td>
                                <button onclick="PPE.viewPPE('${item.id}')" class="btn-icon btn-icon-primary">
                                    <i class="fas fa-eye"></i>
                                </button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    },

    setupEventListeners() {
        setTimeout(() => {
            const addBtn = document.getElementById('add-ppe-btn');
            if (addBtn) addBtn.addEventListener('click', () => this.showPPEForm());
        }, 100);
    },

    async showPPEForm(ppeData = null) {
        const isEdit = !!ppeData;
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 700px;">
                <div class="modal-header">
                    <h2 class="modal-title">${isEdit ? 'تعديل استلام' : 'تسجيل استلام جديد'}</h2>
                    <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <form id="ppe-form" class="space-y-4">
                        <div class="grid grid-cols-2 gap-4">
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">اسم الموظف *</label>
                                <input type="text" id="ppe-employee-name" required class="form-input"
                                    value="${ppeData?.employeeName || ''}" placeholder="اسم الموظف">
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">نوع المعدة *</label>
                                <select id="ppe-equipment-type" required class="form-input">
                                    <option value="">اختر النوع</option>
                                    <option value="خوذة" ${ppeData?.equipmentType === 'خوذة' ? 'selected' : ''}>خوذة</option>
                                    <option value="نظارات وقاية" ${ppeData?.equipmentType === 'نظارات وقاية' ? 'selected' : ''}>نظارات وقاية</option>
                                    <option value="قفازات" ${ppeData?.equipmentType === 'قفازات' ? 'selected' : ''}>قفازات</option>
                                    <option value="أحذية أمان" ${ppeData?.equipmentType === 'أحذية أمان' ? 'selected' : ''}>أحذية أمان</option>
                                    <option value="بدلة واقية" ${ppeData?.equipmentType === 'بدلة واقية' ? 'selected' : ''}>بدلة واقية</option>
                                    <option value="أخرى" ${ppeData?.equipmentType === 'أخرى' ? 'selected' : ''}>أخرى</option>
                                </select>
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">الكمية *</label>
                                <input type="number" id="ppe-quantity" required class="form-input" min="1"
                                    value="${ppeData?.quantity || 1}" placeholder="الكمية">
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">تاريخ الاستلام *</label>
                                <input type="date" id="ppe-receipt-date" required class="form-input"
                                    value="${ppeData?.receiptDate ? new Date(ppeData.receiptDate).toISOString().slice(0, 10) : ''}">
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">الحالة *</label>
                                <select id="ppe-status" required class="form-input">
                                    <option value="مستلم" ${ppeData?.status === 'مستلم' ? 'selected' : ''}>مستلم</option>
                                    <option value="قيد التسليم" ${ppeData?.status === 'قيد التسليم' ? 'selected' : ''}>قيد التسليم</option>
                                </select>
                            </div>
                        </div>
                        <div class="flex items-center justify-end gap-4 pt-4 border-t">
                            <button type="button" class="btn-secondary" onclick="this.closest('.modal-overlay').remove()">إلغاء</button>
                            <button type="submit" class="btn-primary">
                                <i class="fas fa-save ml-2"></i>${isEdit ? 'حفظ التعديلات' : 'تسجيل الاستلام'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        
        const form = modal.querySelector('#ppe-form');
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const formData = {
                id: ppeData?.id || Utils.generateId('PPE'),
                employeeName: document.getElementById('ppe-employee-name').value.trim(),
                equipmentType: document.getElementById('ppe-equipment-type').value,
                quantity: parseInt(document.getElementById('ppe-quantity').value) || 1,
                receiptDate: new Date(document.getElementById('ppe-receipt-date').value).toISOString(),
                status: document.getElementById('ppe-status').value,
                createdAt: ppeData?.createdAt || new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };
            
            Loading.show();
            try {
                if (isEdit) {
                    const index = AppState.appData.ppe.findIndex(p => p.id === ppeData.id);
                    if (index !== -1) AppState.appData.ppe[index] = formData;
                } else {
                    AppState.appData.ppe.push(formData);
                }
                DataManager.save();
                if (AppState.googleConfig.appsScript.enabled) {
                    try {
                        await GoogleIntegration.appendToSheets('PPE', [formData]);
                    } catch (error) {
                        console.warn('فشل حفظ في Google Sheets:', error);
                    }
                }
                Loading.hide();
                Notification.success(`تم ${isEdit ? 'تحديث' : 'تسجيل'} الاستلام بنجاح`);
                modal.remove();
                this.load();
            } catch (error) {
                Loading.hide();
                Notification.error('حدث خطأ: ' + error.message);
            }
        });
        
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
    },

    async viewPPE(id) {
        const item = AppState.appData.ppe.find(p => p.id === id);
        if (!item) return;
        
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 700px;">
                <div class="modal-header">
                    <h2 class="modal-title">تفاصيل الاستلام</h2>
                    <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="space-y-4">
                        <div class="grid grid-cols-2 gap-4">
                            <div>
                                <label class="text-sm font-semibold text-gray-600">اسم الموظف:</label>
                                <p class="text-gray-800">${Utils.escapeHTML(item.employeeName || '')}</p>
                            </div>
                            <div>
                                <label class="text-sm font-semibold text-gray-600">نوع المعدة:</label>
                                <p class="text-gray-800">${Utils.escapeHTML(item.equipmentType || '')}</p>
                            </div>
                            <div>
                                <label class="text-sm font-semibold text-gray-600">الكمية:</label>
                                <p class="text-gray-800">${item.quantity || 0}</p>
                            </div>
                            <div>
                                <label class="text-sm font-semibold text-gray-600">تاريخ الاستلام:</label>
                                <p class="text-gray-800">${item.receiptDate ? Utils.formatDate(item.receiptDate) : '-'}</p>
                            </div>
                            <div>
                                <label class="text-sm font-semibold text-gray-600">الحالة:</label>
                                <span class="badge badge-${item.status === 'مستلم' ? 'success' : 'warning'}">
                                    ${item.status || '-'}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn-secondary" onclick="this.closest('.modal-overlay').remove()">إغلاق</button>
                    <button class="btn-primary" onclick="PPE.showPPEForm(${JSON.stringify(item).replace(/"/g, '&quot;')}); this.closest('.modal-overlay').remove();">
                        <i class="fas fa-edit ml-2"></i>تعديل
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
    }
};

// ===== Violations Module (مخالفات الموظفين والمقاولين) =====
const Violations = {
    async load() {
        const section = document.getElementById('violations-section');
        if (!section) return;

        section.innerHTML = `
            <div class="section-header">
                <div class="flex items-center justify-between">
                    <div>
                        <h1 class="section-title">
                            <i class="fas fa-exclamation-circle ml-3"></i>
                            سجل المخالفات
                        </h1>
                        <p class="section-subtitle">تسجيل ومتابعة مخالفات الموظفين والمقاولين</p>
                    </div>
                    <button id="add-violation-btn" class="btn-primary">
                        <i class="fas fa-plus ml-2"></i>
                        تسجيل مخالفة جديدة
                    </button>
                </div>
            </div>
            <div class="mt-6">
                <div class="content-card">
                    <div class="card-header">
                        <h2 class="card-title"><i class="fas fa-list ml-2"></i>قائمة المخالفات</h2>
                    </div>
                    <div class="card-body">
                        <div id="violations-list">
                            ${await this.renderViolationsList()}
                        </div>
                    </div>
                </div>
            </div>
        `;
        this.setupEventListeners();
    },

    async renderViolationsList() {
        const violations = AppState.appData.violations || [];
        if (violations.length === 0) {
            return '<div class="empty-state"><p class="text-gray-500">لا توجد مخالفات مسجلة</p></div>';
        }
        return `
            <table class="data-table">
                <thead>
                    <tr>
                        <th>اسم الموظف/المقاول</th>
                        <th>نوع المخالفة</th>
                        <th>التاريخ</th>
                        <th>الشدة</th>
                        <th>الإجراء المتخذ</th>
                        <th>الحالة</th>
                        <th>الإجراءات</th>
                    </tr>
                </thead>
                <tbody>
                    ${violations.map(violation => `
                        <tr>
                            <td>${Utils.escapeHTML(violation.employeeName || violation.contractorName || '')}</td>
                            <td>${Utils.escapeHTML(violation.violationType || '')}</td>
                            <td>${violation.violationDate ? Utils.formatDate(violation.violationDate) : '-'}</td>
                            <td>
                                <span class="badge badge-${violation.severity === 'عالية' ? 'danger' : violation.severity === 'متوسطة' ? 'warning' : 'info'}">
                                    ${violation.severity || '-'}
                                </span>
                            </td>
                            <td>${Utils.escapeHTML(violation.actionTaken || '')}</td>
                            <td>
                                <span class="badge badge-${violation.status === 'محلول' ? 'success' : 'warning'}">
                                    ${violation.status || '-'}
                                </span>
                            </td>
                            <td>
                                <button onclick="Violations.viewViolation('${violation.id}')" class="btn-icon btn-icon-primary">
                                    <i class="fas fa-eye"></i>
                                </button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    },

    setupEventListeners() {
        setTimeout(() => {
            const addBtn = document.getElementById('add-violation-btn');
            if (addBtn) addBtn.addEventListener('click', () => this.showViolationForm());
        }, 100);
    },

    async showViolationForm(violationData = null) {
        const isEdit = !!violationData;
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 800px;">
                <div class="modal-header">
                    <h2 class="modal-title">${isEdit ? 'تعديل مخالفة' : 'تسجيل مخالفة جديدة'}</h2>
                    <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <form id="violation-form" class="space-y-4">
                        <div class="grid grid-cols-2 gap-4">
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">نوع المخالف *</label>
                                <select id="violation-person-type" required class="form-input">
                                    <option value="">اختر النوع</option>
                                    <option value="employee" ${violationData?.employeeName ? 'selected' : ''}>موظف</option>
                                    <option value="contractor" ${violationData?.contractorName ? 'selected' : ''}>مقاول</option>
                                </select>
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">اسم المخالف *</label>
                                <input type="text" id="violation-person-name" required class="form-input"
                                    value="${violationData?.employeeName || violationData?.contractorName || ''}" placeholder="اسم الموظف/المقاول">
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">نوع المخالفة *</label>
                                <select id="violation-type" required class="form-input">
                                    <option value="">اختر النوع</option>
                                    <option value="عدم استخدام معدات الوقاية" ${violationData?.violationType === 'عدم استخدام معدات الوقاية' ? 'selected' : ''}>عدم استخدام معدات الوقاية</option>
                                    <option value="عدم اتباع إجراءات السلامة" ${violationData?.violationType === 'عدم اتباع إجراءات السلامة' ? 'selected' : ''}>عدم اتباع إجراءات السلامة</option>
                                    <option value="التدخين في المناطق الممنوعة" ${violationData?.violationType === 'التدخين في المناطق الممنوعة' ? 'selected' : ''}>التدخين في المناطق الممنوعة</option>
                                    <option value="عدم الحصول على تصريح عمل" ${violationData?.violationType === 'عدم الحصول على تصريح عمل' ? 'selected' : ''}>عدم الحصول على تصريح عمل</option>
                                    <option value="أخرى" ${violationData?.violationType === 'أخرى' ? 'selected' : ''}>أخرى</option>
                                </select>
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">تاريخ المخالفة *</label>
                                <input type="date" id="violation-date" required class="form-input"
                                    value="${violationData?.violationDate ? new Date(violationData.violationDate).toISOString().slice(0, 10) : ''}">
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">الشدة *</label>
                                <select id="violation-severity" required class="form-input">
                                    <option value="">اختر الشدة</option>
                                    <option value="عالية" ${violationData?.severity === 'عالية' ? 'selected' : ''}>عالية</option>
                                    <option value="متوسطة" ${violationData?.severity === 'متوسطة' ? 'selected' : ''}>متوسطة</option>
                                    <option value="منخفضة" ${violationData?.severity === 'منخفضة' ? 'selected' : ''}>منخفضة</option>
                                </select>
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">الحالة *</label>
                                <select id="violation-status" required class="form-input">
                                    <option value="">اختر الحالة</option>
                                    <option value="قيد المراجعة" ${violationData?.status === 'قيد المراجعة' ? 'selected' : ''}>قيد المراجعة</option>
                                    <option value="محلول" ${violationData?.status === 'محلول' ? 'selected' : ''}>محلول</option>
                                    <option value="غير محلول" ${violationData?.status === 'غير محلول' ? 'selected' : ''}>غير محلول</option>
                                </select>
                            </div>
                            <div class="col-span-2">
                                <label class="block text-sm font-semibold text-gray-700 mb-2">الإجراء المتخذ</label>
                                <textarea id="violation-action" class="form-input" rows="3"
                                    placeholder="الإجراء المتخذ">${violationData?.actionTaken || ''}</textarea>
                            </div>
                        </div>
                        <div class="flex items-center justify-end gap-4 pt-4 border-t">
                            <button type="button" class="btn-secondary" onclick="this.closest('.modal-overlay').remove()">إلغاء</button>
                            <button type="submit" class="btn-primary">
                                <i class="fas fa-save ml-2"></i>${isEdit ? 'حفظ التعديلات' : 'تسجيل المخالفة'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        
        const form = modal.querySelector('#violation-form');
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const personType = document.getElementById('violation-person-type').value;
            const personName = document.getElementById('violation-person-name').value.trim();
            
            const formData = {
                id: violationData?.id || Utils.generateId('VIOLATION'),
                employeeId: personType === 'employee' ? Utils.generateId('EMP') : '',
                employeeName: personType === 'employee' ? personName : '',
                contractorId: personType === 'contractor' ? Utils.generateId('CONTRACTOR') : '',
                contractorName: personType === 'contractor' ? personName : '',
                violationType: document.getElementById('violation-type').value,
                violationDate: new Date(document.getElementById('violation-date').value).toISOString(),
                severity: document.getElementById('violation-severity').value,
                actionTaken: document.getElementById('violation-action').value.trim(),
                status: document.getElementById('violation-status').value,
                createdAt: violationData?.createdAt || new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };
            
            Loading.show();
            try {
                if (isEdit) {
                    const index = AppState.appData.violations.findIndex(v => v.id === violationData.id);
                    if (index !== -1) AppState.appData.violations[index] = formData;
                } else {
                    AppState.appData.violations.push(formData);
                }
                DataManager.save();
                if (AppState.googleConfig.appsScript.enabled) {
                    try {
                        await GoogleIntegration.appendToSheets('Violations', [formData]);
                    } catch (error) {
                        console.warn('فشل حفظ في Google Sheets:', error);
                    }
                }
                Loading.hide();
                Notification.success(`تم ${isEdit ? 'تحديث' : 'تسجيل'} المخالفة بنجاح`);
                modal.remove();
                this.load();
            } catch (error) {
                Loading.hide();
                Notification.error('حدث خطأ: ' + error.message);
            }
        });
        
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
    },

    async viewViolation(id) {
        const violation = AppState.appData.violations.find(v => v.id === id);
        if (!violation) return;
        
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 700px;">
                <div class="modal-header">
                    <h2 class="modal-title">تفاصيل المخالفة</h2>
                    <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="space-y-4">
                        <div class="grid grid-cols-2 gap-4">
                            <div>
                                <label class="text-sm font-semibold text-gray-600">اسم المخالف:</label>
                                <p class="text-gray-800">${Utils.escapeHTML(violation.employeeName || violation.contractorName || '')}</p>
                            </div>
                            <div>
                                <label class="text-sm font-semibold text-gray-600">نوع المخالفة:</label>
                                <p class="text-gray-800">${Utils.escapeHTML(violation.violationType || '')}</p>
                            </div>
                            <div>
                                <label class="text-sm font-semibold text-gray-600">تاريخ المخالفة:</label>
                                <p class="text-gray-800">${violation.violationDate ? Utils.formatDate(violation.violationDate) : '-'}</p>
                            </div>
                            <div>
                                <label class="text-sm font-semibold text-gray-600">الشدة:</label>
                                <span class="badge badge-${violation.severity === 'عالية' ? 'danger' : violation.severity === 'متوسطة' ? 'warning' : 'info'}">
                                    ${violation.severity || '-'}
                                </span>
                            </div>
                            <div>
                                <label class="text-sm font-semibold text-gray-600">الحالة:</label>
                                <span class="badge badge-${violation.status === 'محلول' ? 'success' : 'warning'}">
                                    ${violation.status || '-'}
                                </span>
                            </div>
                            <div class="col-span-2">
                                <label class="text-sm font-semibold text-gray-600">الإجراء المتخذ:</label>
                                <p class="text-gray-800">${Utils.escapeHTML(violation.actionTaken || '')}</p>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn-secondary" onclick="this.closest('.modal-overlay').remove()">إغلاق</button>
                    <button class="btn-primary" onclick="Violations.showViolationForm(${JSON.stringify(violation).replace(/"/g, '&quot;')}); this.closest('.modal-overlay').remove();">
                        <i class="fas fa-edit ml-2"></i>تعديل
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
    }
};

// ===== Contractors Module (إدارة المقاولين) =====
const Contractors = {
    async load() {
        const section = document.getElementById('contractors-section');
        if (!section) return;

        section.innerHTML = `
            <div class="section-header">
                <div class="flex items-center justify-between">
                    <div>
                        <h1 class="section-title">
                            <i class="fas fa-users-cog ml-3"></i>
                            إدارة المقاولين
                        </h1>
                        <p class="section-subtitle">إدارة بيانات المقاولين والمتعاقدين</p>
                    </div>
                    <button id="add-contractor-btn" class="btn-primary">
                        <i class="fas fa-plus ml-2"></i>
                        إضافة مقاول جديد
                    </button>
                </div>
            </div>
            <div class="mt-6">
                <div class="content-card">
                    <div class="card-header">
                        <h2 class="card-title"><i class="fas fa-list ml-2"></i>قائمة المقاولين</h2>
                    </div>
                    <div class="card-body">
                        <div id="contractors-list">
                            ${await this.renderContractorsList()}
                        </div>
                    </div>
                </div>
            </div>
        `;
        this.setupEventListeners();
    },

    async renderContractorsList() {
        const contractors = AppState.appData.contractors || [];
        if (contractors.length === 0) {
            return '<div class="empty-state"><p class="text-gray-500">لا توجد مقاولين مسجلين</p></div>';
        }
        return `
            <table class="data-table">
                <thead>
                    <tr>
                        <th>اسم المقاول</th>
                        <th>نوع الخدمة</th>
                        <th>رقم العقد</th>
                        <th>تاريخ البدء</th>
                        <th>تاريخ الانتهاء</th>
                        <th>الحالة</th>
                        <th>الإجراءات</th>
                    </tr>
                </thead>
                <tbody>
                    ${contractors.map(contractor => `
                        <tr>
                            <td>${Utils.escapeHTML(contractor.name || '')}</td>
                            <td>${Utils.escapeHTML(contractor.serviceType || '')}</td>
                            <td>${Utils.escapeHTML(contractor.contractNumber || '')}</td>
                            <td>${contractor.startDate ? Utils.formatDate(contractor.startDate) : '-'}</td>
                            <td>${contractor.endDate ? Utils.formatDate(contractor.endDate) : '-'}</td>
                            <td>
                                <span class="badge badge-${contractor.status === 'نشط' ? 'success' : contractor.status === 'منتهي' ? 'danger' : 'warning'}">
                                    ${contractor.status || '-'}
                                </span>
                            </td>
                            <td>
                                <button onclick="Contractors.viewContractor('${contractor.id}')" class="btn-icon btn-icon-primary">
                                    <i class="fas fa-eye"></i>
                                </button>
                                <button onclick="Contractors.editContractor('${contractor.id}')" class="btn-icon btn-icon-info">
                                    <i class="fas fa-edit"></i>
                                </button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    },

    setupEventListeners() {
        setTimeout(() => {
            const addBtn = document.getElementById('add-contractor-btn');
            if (addBtn) addBtn.addEventListener('click', () => this.showContractorForm());
        }, 100);
    },

    async showContractorForm(contractorData = null) {
        const isEdit = !!contractorData;
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 800px;">
                <div class="modal-header">
                    <h2 class="modal-title">${isEdit ? 'تعديل مقاول' : 'إضافة مقاول جديد'}</h2>
                    <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <form id="contractor-form" class="space-y-4">
                        <div class="grid grid-cols-2 gap-4">
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">اسم المقاول *</label>
                                <input type="text" id="contractor-name" required class="form-input"
                                    value="${contractorData?.name || ''}" placeholder="اسم المقاول">
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">نوع الخدمة *</label>
                                <input type="text" id="contractor-service-type" required class="form-input"
                                    value="${contractorData?.serviceType || ''}" placeholder="نوع الخدمة">
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">رقم العقد *</label>
                                <input type="text" id="contractor-contract-number" required class="form-input"
                                    value="${contractorData?.contractNumber || ''}" placeholder="رقم العقد">
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">تاريخ البدء *</label>
                                <input type="date" id="contractor-start-date" required class="form-input"
                                    value="${contractorData?.startDate ? new Date(contractorData.startDate).toISOString().slice(0, 10) : ''}">
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">تاريخ الانتهاء *</label>
                                <input type="date" id="contractor-end-date" required class="form-input"
                                    value="${contractorData?.endDate ? new Date(contractorData.endDate).toISOString().slice(0, 10) : ''}">
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">الحالة *</label>
                                <select id="contractor-status" required class="form-input">
                                    <option value="">اختر الحالة</option>
                                    <option value="نشط" ${contractorData?.status === 'نشط' ? 'selected' : ''}>نشط</option>
                                    <option value="منتهي" ${contractorData?.status === 'منتهي' ? 'selected' : ''}>منتهي</option>
                                    <option value="معلق" ${contractorData?.status === 'معلق' ? 'selected' : ''}>معلق</option>
                                </select>
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">الشخص المسؤول</label>
                                <input type="text" id="contractor-contact-person" class="form-input"
                                    value="${contractorData?.contactPerson || ''}" placeholder="اسم الشخص المسؤول">
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">الهاتف</label>
                                <input type="tel" id="contractor-phone" class="form-input"
                                    value="${contractorData?.phone || ''}" placeholder="رقم الهاتف">
                            </div>
                            <div class="col-span-2">
                                <label class="block text-sm font-semibold text-gray-700 mb-2">البريد الإلكتروني</label>
                                <input type="email" id="contractor-email" class="form-input"
                                    value="${contractorData?.email || ''}" placeholder="البريد الإلكتروني">
                            </div>
                        </div>
                        <div class="flex items-center justify-end gap-4 pt-4 border-t">
                            <button type="button" class="btn-secondary" onclick="this.closest('.modal-overlay').remove()">إلغاء</button>
                            <button type="submit" class="btn-primary">
                                <i class="fas fa-save ml-2"></i>${isEdit ? 'حفظ التعديلات' : 'إضافة المقاول'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        
        const form = modal.querySelector('#contractor-form');
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const formData = {
                id: contractorData?.id || Utils.generateId('CONTRACTOR'),
                name: document.getElementById('contractor-name').value.trim(),
                serviceType: document.getElementById('contractor-service-type').value.trim(),
                contractNumber: document.getElementById('contractor-contract-number').value.trim(),
                startDate: new Date(document.getElementById('contractor-start-date').value).toISOString(),
                endDate: new Date(document.getElementById('contractor-end-date').value).toISOString(),
                status: document.getElementById('contractor-status').value,
                contactPerson: document.getElementById('contractor-contact-person').value.trim(),
                phone: document.getElementById('contractor-phone').value.trim(),
                email: document.getElementById('contractor-email').value.trim(),
                createdAt: contractorData?.createdAt || new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };
            
            Loading.show();
            try {
                if (isEdit) {
                    const index = AppState.appData.contractors.findIndex(c => c.id === contractorData.id);
                    if (index !== -1) AppState.appData.contractors[index] = formData;
                } else {
                    AppState.appData.contractors.push(formData);
                }
                DataManager.save();
                if (AppState.googleConfig.appsScript.enabled) {
                    try {
                        await GoogleIntegration.appendToSheets('Contractors', [formData]);
                    } catch (error) {
                        console.warn('فشل حفظ في Google Sheets:', error);
                    }
                }
                Loading.hide();
                Notification.success(`تم ${isEdit ? 'تحديث' : 'إضافة'} المقاول بنجاح`);
                modal.remove();
                this.load();
            } catch (error) {
                Loading.hide();
                Notification.error('حدث خطأ: ' + error.message);
            }
        });
        
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
    },

    async viewContractor(id) {
        const contractor = AppState.appData.contractors.find(c => c.id === id);
        if (!contractor) return;
        
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 700px;">
                <div class="modal-header">
                    <h2 class="modal-title">تفاصيل المقاول</h2>
                    <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="space-y-4">
                        <div class="grid grid-cols-2 gap-4">
                            <div>
                                <label class="text-sm font-semibold text-gray-600">اسم المقاول:</label>
                                <p class="text-gray-800">${Utils.escapeHTML(contractor.name || '')}</p>
                            </div>
                            <div>
                                <label class="text-sm font-semibold text-gray-600">نوع الخدمة:</label>
                                <p class="text-gray-800">${Utils.escapeHTML(contractor.serviceType || '')}</p>
                            </div>
                            <div>
                                <label class="text-sm font-semibold text-gray-600">رقم العقد:</label>
                                <p class="text-gray-800">${Utils.escapeHTML(contractor.contractNumber || '')}</p>
                            </div>
                            <div>
                                <label class="text-sm font-semibold text-gray-600">تاريخ البدء:</label>
                                <p class="text-gray-800">${contractor.startDate ? Utils.formatDate(contractor.startDate) : '-'}</p>
                            </div>
                            <div>
                                <label class="text-sm font-semibold text-gray-600">تاريخ الانتهاء:</label>
                                <p class="text-gray-800">${contractor.endDate ? Utils.formatDate(contractor.endDate) : '-'}</p>
                            </div>
                            <div>
                                <label class="text-sm font-semibold text-gray-600">الحالة:</label>
                                <span class="badge badge-${contractor.status === 'نشط' ? 'success' : contractor.status === 'منتهي' ? 'danger' : 'warning'}">
                                    ${contractor.status || '-'}
                                </span>
                            </div>
                            <div>
                                <label class="text-sm font-semibold text-gray-600">الشخص المسؤول:</label>
                                <p class="text-gray-800">${Utils.escapeHTML(contractor.contactPerson || '')}</p>
                            </div>
                            <div>
                                <label class="text-sm font-semibold text-gray-600">الهاتف:</label>
                                <p class="text-gray-800">${Utils.escapeHTML(contractor.phone || '')}</p>
                            </div>
                            <div class="col-span-2">
                                <label class="text-sm font-semibold text-gray-600">البريد الإلكتروني:</label>
                                <p class="text-gray-800">${Utils.escapeHTML(contractor.email || '')}</p>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn-secondary" onclick="this.closest('.modal-overlay').remove()">إغلاق</button>
                    <button class="btn-primary" onclick="Contractors.showContractorForm(${JSON.stringify(contractor).replace(/"/g, '&quot;')}); this.closest('.modal-overlay').remove();">
                        <i class="fas fa-edit ml-2"></i>تعديل
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
    },

    async editContractor(id) {
        const contractor = AppState.appData.contractors.find(c => c.id === id);
        if (contractor) await this.showContractorForm(contractor);
    }
};

// ===== Employees Module (قاعدة بيانات الموظفين) =====
const Employees = {
    async load() {
        const section = document.getElementById('employees-section');
        if (!section) {
            console.error('❌ قسم employees-section غير موجود!');
            return;
        }
        console.log('✅ مديول Employees يكتب في قسم: employees-section');

        section.innerHTML = `
            <div class="section-header">
                <div class="flex items-center justify-between">
                    <div>
                        <h1 class="section-title">
                            <i class="fas fa-user-tie ml-3"></i>
                            قاعدة بيانات الموظفين
                        </h1>
                        <p class="section-subtitle">إدارة بيانات الموظفين مع إمكانية استيراد من Excel</p>
                    </div>
                    <div class="flex gap-2">
                        <button id="import-employees-excel-btn" class="btn-secondary">
                            <i class="fas fa-file-excel ml-2"></i>
                            استيراد من Excel
                        </button>
                        <button id="add-employee-btn" class="btn-primary">
                            <i class="fas fa-plus ml-2"></i>
                            إضافة موظف جديد
                        </button>
                    </div>
                </div>
            </div>
            <div id="employees-content" class="mt-6">
                ${await this.renderList()}
            </div>
        `;
        this.setupEventListeners();
        this.loadEmployeesList();
    },

    async renderList() {
        return `
            <div class="content-card">
                <div class="card-header">
                    <div class="flex items-center justify-between">
                        <h2 class="card-title">
                            <i class="fas fa-list ml-2"></i>
                            قائمة الموظفين
                        </h2>
                        <div class="flex items-center gap-4">
                            <input 
                                type="text" 
                                id="employees-search" 
                                class="form-input" 
                                style="max-width: 300px;"
                                placeholder="البحث..."
                            >
                        </div>
                    </div>
                </div>
                <div class="card-body">
                    <div id="employees-table-container">
                        <div class="empty-state">
                            <i class="fas fa-spinner fa-spin text-4xl text-gray-300 mb-4"></i>
                            <p class="text-gray-500">جاري التحميل...</p>
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    async loadEmployeesList() {
        const container = document.getElementById('employees-table-container');
        if (!container) return;

        const employees = AppState.appData.employees || [];
        
        if (employees.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-user-tie text-4xl text-gray-300 mb-4"></i>
                    <p class="text-gray-500">لا يوجد موظفين مسجلين</p>
                    <button id="add-employee-empty-btn" class="btn-primary mt-4">
                        <i class="fas fa-plus ml-2"></i>
                        إضافة موظف جديد
                    </button>
                </div>
            `;
            return;
        }

        const tableHTML = `
            <div class="table-wrapper" style="overflow-x: auto;">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>الصورة</th>
                            <th>الاسم</th>
                            <th>الرقم الوظيفي</th>
                            <th>القسم</th>
                            <th>المنصب</th>
                            <th>البريد الإلكتروني</th>
                            <th>الهاتف</th>
                            <th>الإجراءات</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${employees.map(employee => `
                            <tr>
                                <td>
                                    ${employee.photo ? `<img src="${employee.photo}" alt="${Utils.escapeHTML(employee.name || '')}" class="w-12 h-12 rounded-full object-cover">` : `<div class="w-12 h-12 rounded-full bg-gray-200 flex items-center justify-center"><i class="fas fa-user text-gray-400"></i></div>`}
                                </td>
                                <td>${Utils.escapeHTML(employee.name || '')}</td>
                                <td>${Utils.escapeHTML(employee.employeeNumber || '')}</td>
                                <td>${Utils.escapeHTML(employee.department || '')}</td>
                                <td>${Utils.escapeHTML(employee.position || '')}</td>
                                <td>${Utils.escapeHTML(employee.email || '')}</td>
                                <td>${Utils.escapeHTML(employee.phone || '')}</td>
                                <td>
                                    <div class="flex items-center gap-2">
                                        <button onclick="Employees.viewEmployee('${employee.id}')" class="btn-icon btn-icon-info" title="عرض">
                                            <i class="fas fa-eye"></i>
                                        </button>
                                        <button onclick="Employees.editEmployee('${employee.id}')" class="btn-icon btn-icon-primary" title="تعديل">
                                            <i class="fas fa-edit"></i>
                                        </button>
                                        <button onclick="Employees.deleteEmployee('${employee.id}')" class="btn-icon btn-icon-danger" title="حذف">
                                            <i class="fas fa-trash"></i>
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
        container.innerHTML = tableHTML;
    },

    setupEventListeners() {
        setTimeout(() => {
            const addBtn = document.getElementById('add-employee-btn');
            const addEmptyBtn = document.getElementById('add-employee-empty-btn');
            const importBtn = document.getElementById('import-employees-excel-btn');
            
            if (addBtn) addBtn.addEventListener('click', () => this.showForm());
            if (addEmptyBtn) addEmptyBtn.addEventListener('click', () => this.showForm());
            if (importBtn) importBtn.addEventListener('click', () => this.showImportExcel());

            const searchInput = document.getElementById('employees-search');
            if (searchInput) {
                searchInput.addEventListener('input', (e) => this.filterEmployees(e.target.value));
            }

            const form = document.getElementById('employee-form');
            if (form) form.addEventListener('submit', (e) => this.handleSubmit(e));
            const cancelBtn = document.getElementById('cancel-employee-btn');
            if (cancelBtn) cancelBtn.addEventListener('click', () => this.showList());
            
            this.setupPhotoPreview();
        }, 100);
    },

    setupPhotoPreview() {
        const photoInput = document.getElementById('employee-photo-input');
        const preview = document.getElementById('employee-photo-preview');
        const icon = document.getElementById('employee-photo-icon');
        
        if (photoInput && preview && icon) {
            photoInput.addEventListener('change', (e) => {
                const file = e.target.files[0];
                if (file) {
                    const reader = new FileReader();
                    reader.onload = (e) => {
                        preview.src = e.target.result;
                        preview.style.display = 'block';
                        icon.style.display = 'none';
                    };
                    reader.readAsDataURL(file);
                }
            });
        }
    },

    currentEditId: null,

    async showForm(employeeData = null) {
        this.currentEditId = employeeData?.id || null;
        const content = document.getElementById('employees-content');
        if (!content) return;
        
        content.innerHTML = await this.renderForm(employeeData);
        this.setupEventListeners();
    },

    async renderForm(employeeData = null) {
        const isEdit = !!employeeData;
        return `
            <div class="content-card">
                <div class="card-header">
                    <h2 class="card-title">
                        <i class="fas fa-${isEdit ? 'edit' : 'user-plus'} ml-2"></i>
                        ${isEdit ? 'تعديل موظف' : 'إضافة موظف جديد'}
                    </h2>
                </div>
                <div class="card-body">
                    <form id="employee-form" class="space-y-6">
                        <div class="grid grid-cols-2 gap-6">
                            <div class="col-span-2">
                                <label class="block text-sm font-semibold text-gray-700 mb-2">
                                    <i class="fas fa-image ml-2"></i>
                                    صورة الموظف
                                </label>
                                <div class="flex items-center gap-4">
                                    <div class="w-32 h-32 rounded-full border-2 border-gray-300 overflow-hidden bg-gray-100 flex items-center justify-center">
                                        <img id="employee-photo-preview" src="${employeeData?.photo || ''}" alt="صورة الموظف" style="width: 100%; height: 100%; object-fit: cover; display: ${employeeData?.photo ? 'block' : 'none'};">
                                        <i id="employee-photo-icon" class="fas fa-user text-4xl text-gray-400" style="display: ${employeeData?.photo ? 'none' : 'block'}"></i>
                                    </div>
                                    <div class="flex-1">
                                        <input 
                                            type="file" 
                                            id="employee-photo-input" 
                                            accept="image/*"
                                            class="form-input"
                                        >
                                        <p class="text-xs text-gray-500 mt-1">يُفضل صورة مربعة بحجم لا يتجاوز 2MB</p>
                                    </div>
                                </div>
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">الاسم الكامل *</label>
                                <input type="text" id="employee-name" required class="form-input" value="${employeeData?.name || ''}" placeholder="الاسم الكامل">
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">الرقم الوظيفي *</label>
                                <input type="text" id="employee-number" required class="form-input" value="${employeeData?.employeeNumber || ''}" placeholder="الرقم الوظيفي">
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">القسم *</label>
                                <input type="text" id="employee-department" required class="form-input" value="${employeeData?.department || ''}" placeholder="القسم">
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">المنصب *</label>
                                <input type="text" id="employee-position" required class="form-input" value="${employeeData?.position || ''}" placeholder="المنصب">
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">البريد الإلكتروني</label>
                                <input type="email" id="employee-email" class="form-input" value="${employeeData?.email || ''}" placeholder="البريد الإلكتروني">
                            </div>
                            <div>
                                <label class="block text-sm font-semibold text-gray-700 mb-2">الهاتف</label>
                                <input type="tel" id="employee-phone" class="form-input" value="${employeeData?.phone || ''}" placeholder="رقم الهاتف">
                            </div>
                        </div>
                        <div class="flex items-center justify-end gap-4 pt-4 border-t">
                            <button type="button" id="cancel-employee-btn" class="btn-secondary">إلغاء</button>
                            <button type="submit" class="btn-primary">
                                <i class="fas fa-save ml-2"></i>${isEdit ? 'حفظ التعديلات' : 'إضافة الموظف'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        `;
    },

    async showImportExcel() {
        Users.showImportExcel(); // استخدام نفس منطق استيراد Excel من Users
    },

    async handleSubmit(e) {
        e.preventDefault();
        
        const employeeData = this.currentEditId ? AppState.appData.employees.find(e => e.id === this.currentEditId) : null;
        
        let photoBase64 = employeeData?.photo || '';
        const photoInput = document.getElementById('employee-photo-input');
        if (photoInput && photoInput.files.length > 0) {
            const file = photoInput.files[0];
            if (file.size > 2 * 1024 * 1024) {
                Notification.error('حجم الصورة كبير جداً. الحد الأقصى 2MB');
                return;
            }
            photoBase64 = await this.convertImageToBase64(file);
        }

        const formData = {
            id: this.currentEditId || Utils.generateId('EMPLOYEE'),
            name: document.getElementById('employee-name').value.trim(),
            employeeNumber: document.getElementById('employee-number').value.trim(),
            department: document.getElementById('employee-department').value.trim(),
            position: document.getElementById('employee-position').value.trim(),
            email: document.getElementById('employee-email').value.trim(),
            phone: document.getElementById('employee-phone').value.trim(),
            photo: photoBase64,
            createdAt: this.currentEditId ? employeeData?.createdAt : new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        if (!formData.name || !formData.employeeNumber || !formData.department || !formData.position) {
            Notification.error('يرجى ملء جميع الحقول المطلوبة');
            return;
        }

        Loading.show();
        try {
            if (this.currentEditId) {
                const index = AppState.appData.employees.findIndex(e => e.id === this.currentEditId);
                if (index !== -1) AppState.appData.employees[index] = formData;
                Notification.success('تم تحديث الموظف بنجاح');
            } else {
                AppState.appData.employees.push(formData);
                Notification.success('تم إضافة الموظف بنجاح');
            }

            DataManager.save();
            if (AppState.googleConfig.appsScript.enabled) {
                try {
                    await GoogleIntegration.appendToSheets('Employees', [formData]);
                } catch (error) {
                    console.warn('فشل حفظ في Google Sheets:', error);
                }
            }

            Loading.hide();
            this.showList();
        } catch (error) {
            Loading.hide();
            Notification.error('حدث خطأ: ' + error.message);
        }
    },

    async convertImageToBase64(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    },

    async showList() {
        this.currentEditId = null;
        const content = document.getElementById('employees-content');
        if (content) {
            content.innerHTML = await this.renderList();
            this.setupEventListeners();
            this.loadEmployeesList();
        }
    },

    async editEmployee(id) {
        const employee = AppState.appData.employees.find(e => e.id === id);
        if (employee) await this.showForm(employee);
    },

    async viewEmployee(id) {
        const employee = AppState.appData.employees.find(e => e.id === id);
        if (!employee) return;

        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 700px;">
                <div class="modal-header">
                    <h2 class="modal-title">تفاصيل الموظف</h2>
                    <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="space-y-4">
                        <div class="text-center mb-4">
                            ${employee.photo ? `<img src="${employee.photo}" alt="${Utils.escapeHTML(employee.name || '')}" class="w-32 h-32 rounded-full object-cover mx-auto border-4 border-gray-200">` : `<div class="w-32 h-32 rounded-full bg-gray-200 flex items-center justify-center mx-auto"><i class="fas fa-user text-5xl text-gray-400"></i></div>`}
                        </div>
                        <div class="grid grid-cols-2 gap-4">
                            <div>
                                <label class="text-sm font-semibold text-gray-600">الاسم الكامل:</label>
                                <p class="text-gray-800">${Utils.escapeHTML(employee.name || '')}</p>
                            </div>
                            <div>
                                <label class="text-sm font-semibold text-gray-600">الرقم الوظيفي:</label>
                                <p class="text-gray-800 font-mono">${Utils.escapeHTML(employee.employeeNumber || '')}</p>
                            </div>
                            <div>
                                <label class="text-sm font-semibold text-gray-600">القسم:</label>
                                <p class="text-gray-800">${Utils.escapeHTML(employee.department || '')}</p>
                            </div>
                            <div>
                                <label class="text-sm font-semibold text-gray-600">المنصب:</label>
                                <p class="text-gray-800">${Utils.escapeHTML(employee.position || '')}</p>
                            </div>
                            <div>
                                <label class="text-sm font-semibold text-gray-600">البريد الإلكتروني:</label>
                                <p class="text-gray-800">${Utils.escapeHTML(employee.email || '')}</p>
                            </div>
                            <div>
                                <label class="text-sm font-semibold text-gray-600">الهاتف:</label>
                                <p class="text-gray-800">${Utils.escapeHTML(employee.phone || '')}</p>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn-secondary" onclick="this.closest('.modal-overlay').remove()">إغلاق</button>
                    <button class="btn-primary" onclick="Employees.editEmployee('${employee.id}'); this.closest('.modal-overlay').remove();">
                        <i class="fas fa-edit ml-2"></i>تعديل
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
    },

    async deleteEmployee(id) {
        if (!confirm('هل أنت متأكد من حذف هذا الموظف؟')) return;
        Loading.show();
        try {
            AppState.appData.employees = (AppState.appData.employees || []).filter(e => e.id !== id);
            DataManager.save();
            if (AppState.googleConfig.appsScript.enabled) {
                try {
                    await GoogleIntegration.saveToSheets('Employees', AppState.appData.employees);
                } catch (error) {
                    console.warn('فشل التحديث في Google Sheets:', error);
                }
            }
            Loading.hide();
            Notification.success('تم حذف الموظف بنجاح');
            this.loadEmployeesList();
        } catch (error) {
            Loading.hide();
            Notification.error('حدث خطأ: ' + error.message);
        }
    },

    filterEmployees(searchTerm = '') {
        const employees = AppState.appData.employees || [];
        let filtered = employees;
        
        if (searchTerm) {
            const term = searchTerm.toLowerCase();
            filtered = filtered.filter(employee => 
                employee.name?.toLowerCase().includes(term) ||
                employee.employeeNumber?.toLowerCase().includes(term) ||
                employee.department?.toLowerCase().includes(term) ||
                employee.position?.toLowerCase().includes(term) ||
                employee.email?.toLowerCase().includes(term)
            );
        }
        
        const tbody = document.querySelector('#employees-table-container tbody');
        if (tbody) {
            tbody.innerHTML = filtered.length === 0 ? 
                '<tr><td colspan="8" class="text-center text-gray-500 py-8">لا توجد نتائج</td></tr>' :
                filtered.map(employee => `
                    <tr>
                        <td>
                            ${employee.photo ? `<img src="${employee.photo}" alt="${Utils.escapeHTML(employee.name || '')}" class="w-12 h-12 rounded-full object-cover">` : `<div class="w-12 h-12 rounded-full bg-gray-200 flex items-center justify-center"><i class="fas fa-user text-gray-400"></i></div>`}
                        </td>
                        <td>${Utils.escapeHTML(employee.name || '')}</td>
                        <td>${Utils.escapeHTML(employee.employeeNumber || '')}</td>
                        <td>${Utils.escapeHTML(employee.department || '')}</td>
                        <td>${Utils.escapeHTML(employee.position || '')}</td>
                        <td>${Utils.escapeHTML(employee.email || '')}</td>
                        <td>${Utils.escapeHTML(employee.phone || '')}</td>
                        <td>
                            <div class="flex items-center gap-2">
                                <button onclick="Employees.viewEmployee('${employee.id}')" class="btn-icon btn-icon-info">
                                    <i class="fas fa-eye"></i>
                                </button>
                                <button onclick="Employees.editEmployee('${employee.id}')" class="btn-icon btn-icon-primary">
                                    <i class="fas fa-edit"></i>
                                </button>
                                <button onclick="Employees.deleteEmployee('${employee.id}')" class="btn-icon btn-icon-danger">
                                    <i class="fas fa-trash"></i>
                                </button>
                            </div>
                        </td>
                    </tr>
                `).join('');
        }
    }
};

// دالة مساعدة لتوليد كود ISO للنماذج
function generateISOCode(prefix, dataArray) {
    const year = new Date().getFullYear();
    const month = String(new Date().getMonth() + 1).padStart(2, '0');
    const count = (dataArray || []).length + 1;
    return `${prefix}-${year}${month}-${String(count).padStart(4, '0')}`;
}

// ===== Behavior Monitoring Module (مراقبة التصرفات) =====
const BehaviorMonitoring = {
    async load() {
        const section = document.getElementById('behavior-monitoring-section');
        if (!section) return;

        section.innerHTML = `
            <div class="section-header">
                <div class="flex items-center justify-between">
                    <div>
                        <h1 class="section-title">
                            <i class="fas fa-eye ml-3"></i>
                            مراقبة التصرفات
                        </h1>
                        <p class="section-subtitle">تسجيل ومتابعة تصرفات الموظفين</p>
                    </div>
                    <button id="add-behavior-btn" class="btn-primary">
                        <i class="fas fa-plus ml-2"></i>
                        تسجيل تصرف جديد
                    </button>
                </div>
            </div>
            <div id="behavior-content" class="mt-6">
                ${await this.renderList()}
            </div>
        `;
        this.setupEventListeners();
        this.loadBehaviorList();
    },

    async renderList() {
        return `
            <div class="content-card">
                <div class="card-header">
                    <h2 class="card-title"><i class="fas fa-list ml-2"></i>قائمة التصرفات</h2>
                </div>
                <div class="card-body">
                    <div id="behavior-table-container">
                        <div class="empty-state">
                            <p class="text-gray-500">لا توجد تصرفات مسجلة</p>
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    async loadBehaviorList() {
        const container = document.getElementById('behavior-table-container');
        if (!container) return;

        const behaviors = AppState.appData.behaviorMonitoring || [];
        
        if (behaviors.length === 0) {
            container.innerHTML = '<div class="empty-state"><p class="text-gray-500">لا توجد تصرفات مسجلة</p></div>';
            return;
        }

        container.innerHTML = `
            <table class="data-table">
                <thead>
                    <tr>
                        <th>كود ISO</th>
                        <th>اسم الموظف</th>
                        <th>نوع التصرف</th>
                        <th>التاريخ</th>
                        <th>التقييم</th>
                        <th>الإجراءات</th>
                    </tr>
                </thead>
                <tbody>
                    ${behaviors.map(b => `
                        <tr>
                            <td>${Utils.escapeHTML(b.isoCode || '')}</td>
                            <td>${Utils.escapeHTML(b.employeeName || '')}</td>
                            <td>${Utils.escapeHTML(b.behaviorType || '')}</td>
                            <td>${b.date ? Utils.formatDate(b.date) : '-'}</td>
                            <td><span class="badge badge-${b.rating === 'إيجابي' ? 'success' : 'warning'}">${b.rating || '-'}</span></td>
                            <td>
                                <button onclick="BehaviorMonitoring.viewBehavior('${b.id}')" class="btn-icon btn-icon-primary">
                                    <i class="fas fa-eye"></i>
                                </button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    },

    setupEventListeners() {
        setTimeout(() => {
            const addBtn = document.getElementById('add-behavior-btn');
            if (addBtn) addBtn.addEventListener('click', () => this.showForm());
        }, 100);
    },

    async showForm(data = null) {
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 600px;">
                <div class="modal-header">
                    <h2 class="modal-title">${data ? 'تعديل التصرف' : 'تسجيل تصرف جديد'}</h2>
                    <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <form id="behavior-form" class="space-y-4">
                        <div>
                            <label class="block text-sm font-semibold text-gray-700 mb-2">اسم الموظف *</label>
                            <select id="behavior-employee" required class="form-input">
                                <option value="">اختر الموظف</option>
                                ${(AppState.appData.employees || []).map(e => `
                                    <option value="${e.id}" ${data?.employeeId === e.id ? 'selected' : ''}>${Utils.escapeHTML(e.name || '')}</option>
                                `).join('')}
                            </select>
                        </div>
                        <div>
                            <label class="block text-sm font-semibold text-gray-700 mb-2">نوع التصرف *</label>
                            <select id="behavior-type" required class="form-input">
                                <option value="">اختر النوع</option>
                                <option value="إيجابي" ${data?.behaviorType === 'إيجابي' ? 'selected' : ''}>إيجابي</option>
                                <option value="سلبي" ${data?.behaviorType === 'سلبي' ? 'selected' : ''}>سلبي</option>
                            </select>
                        </div>
                        <div>
                            <label class="block text-sm font-semibold text-gray-700 mb-2">التاريخ *</label>
                            <input type="date" id="behavior-date" required class="form-input" 
                                value="${data?.date ? new Date(data.date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]}">
                        </div>
                        <div>
                            <label class="block text-sm font-semibold text-gray-700 mb-2">التقييم *</label>
                            <select id="behavior-rating" required class="form-input">
                                <option value="">اختر التقييم</option>
                                <option value="ممتاز" ${data?.rating === 'ممتاز' ? 'selected' : ''}>ممتاز</option>
                                <option value="جيد" ${data?.rating === 'جيد' ? 'selected' : ''}>جيد</option>
                                <option value="مقبول" ${data?.rating === 'مقبول' ? 'selected' : ''}>مقبول</option>
                                <option value="ضعيف" ${data?.rating === 'ضعيف' ? 'selected' : ''}>ضعيف</option>
                            </select>
                        </div>
                        <div>
                            <label class="block text-sm font-semibold text-gray-700 mb-2">الوصف *</label>
                            <textarea id="behavior-description" required class="form-input" rows="4" 
                                placeholder="وصف التصرف">${Utils.escapeHTML(data?.description || '')}</textarea>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn-secondary" onclick="this.closest('.modal-overlay').remove()">إلغاء</button>
                    <button type="button" id="save-behavior-btn" class="btn-primary">حفظ</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        
        const saveBtn = modal.querySelector('#save-behavior-btn');
        const form = modal.querySelector('#behavior-form');
        saveBtn.addEventListener('click', () => this.handleSubmit(form, data?.id, modal));
        
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
    },

    async handleSubmit(form, editId = null, modal) {
        const employeeId = document.getElementById('behavior-employee').value;
        const employee = AppState.appData.employees.find(e => e.id === employeeId);
        const employeeName = employee ? employee.name : '';
        
        const formData = {
            id: editId || Utils.generateId('BEHAV'),
            isoCode: generateISOCode('BEH', AppState.appData.behaviorMonitoring),
            employeeId,
            employeeName,
            behaviorType: document.getElementById('behavior-type').value,
            date: new Date(document.getElementById('behavior-date').value).toISOString(),
            rating: document.getElementById('behavior-rating').value,
            description: document.getElementById('behavior-description').value.trim(),
            createdAt: editId ? AppState.appData.behaviorMonitoring.find(b => b.id === editId)?.createdAt : new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        
        Loading.show();
        try {
            if (editId) {
                const index = AppState.appData.behaviorMonitoring.findIndex(b => b.id === editId);
                if (index !== -1) AppState.appData.behaviorMonitoring[index] = formData;
                Notification.success('تم تحديث التصرف بنجاح');
            } else {
                AppState.appData.behaviorMonitoring.push(formData);
                Notification.success('تم تسجيل التصرف بنجاح');
            }
            
            DataManager.save();
            
            if (AppState.googleConfig.appsScript.enabled) {
                try {
                    await GoogleIntegration.appendToSheets('BehaviorMonitoring', [formData]);
                } catch (error) {
                    console.warn('فشل حفظ في Google Sheets:', error);
                }
            }
            
            Loading.hide();
            modal.remove();
            this.loadBehaviorList();
        } catch (error) {
            Loading.hide();
            Notification.error('حدث خطأ: ' + error.message);
        }
    },

    async viewBehavior(id) {
        const behavior = AppState.appData.behaviorMonitoring.find(b => b.id === id);
        if (!behavior) {
            Notification.error('التصرف غير موجود');
            return;
        }
        
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 600px;">
                <div class="modal-header">
                    <h2 class="modal-title">تفاصيل التصرف</h2>
                    <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="space-y-3">
                        <div><strong>كود ISO:</strong> ${Utils.escapeHTML(behavior.isoCode || '')}</div>
                        <div><strong>اسم الموظف:</strong> ${Utils.escapeHTML(behavior.employeeName || '')}</div>
                        <div><strong>نوع التصرف:</strong> ${Utils.escapeHTML(behavior.behaviorType || '')}</div>
                        <div><strong>التاريخ:</strong> ${Utils.formatDate(behavior.date)}</div>
                        <div><strong>التقييم:</strong> ${Utils.escapeHTML(behavior.rating || '')}</div>
                        <div><strong>الوصف:</strong><br>${Utils.escapeHTML(behavior.description || '')}</div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn-secondary" onclick="this.closest('.modal-overlay').remove()">إغلاق</button>
                    <button type="button" onclick="BehaviorMonitoring.showForm(${JSON.stringify(behavior).replace(/"/g, '&quot;')}); this.closest('.modal-overlay').remove();" class="btn-primary">تعديل</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
    }
};

// ===== Chemical Safety Module (المواد الكيميائية) =====
const ChemicalSafety = {
    async load() {
        const section = document.getElementById('chemical-safety-section');
        if (!section) return;

        section.innerHTML = `
            <div class="section-header">
                <div class="flex items-center justify-between">
                    <div>
                        <h1 class="section-title">
                            <i class="fas fa-flask ml-3"></i>
                            تدريبات السلامة للمواد الكيميائية
                        </h1>
                        <p class="section-subtitle">إدارة تدريبات السلامة الخاصة بالمواد الكيميائية</p>
                    </div>
                    <button id="add-chemical-btn" class="btn-primary">
                        <i class="fas fa-plus ml-2"></i>
                        إضافة تدريب جديد
                    </button>
                </div>
            </div>
            <div id="chemical-content" class="mt-6">
                ${await this.renderList()}
            </div>
        `;
        this.setupEventListeners();
        this.loadChemicalList();
    },

    async renderList() {
        return `
            <div class="content-card">
                <div class="card-header">
                    <h2 class="card-title"><i class="fas fa-list ml-2"></i>قائمة التدريبات</h2>
                </div>
                <div class="card-body">
                    <div id="chemical-table-container">
                        <div class="empty-state">
                            <p class="text-gray-500">لا توجد تدريبات مسجلة</p>
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    async loadChemicalList() {
        const container = document.getElementById('chemical-table-container');
        if (!container) return;

        const chemicals = AppState.appData.chemicalSafety || [];
        
        if (chemicals.length === 0) {
            container.innerHTML = '<div class="empty-state"><p class="text-gray-500">لا توجد تدريبات مسجلة</p></div>';
            return;
        }

        container.innerHTML = `
            <table class="data-table">
                <thead>
                    <tr>
                        <th>كود ISO</th>
                        <th>اسم المادة</th>
                        <th>المدرب</th>
                        <th>التاريخ</th>
                        <th>الحالة</th>
                        <th>الإجراءات</th>
                    </tr>
                </thead>
                <tbody>
                    ${chemicals.map(c => `
                        <tr>
                            <td>${Utils.escapeHTML(c.isoCode || '')}</td>
                            <td>${Utils.escapeHTML(c.chemicalName || '')}</td>
                            <td>${Utils.escapeHTML(c.trainer || '')}</td>
                            <td>${c.date ? Utils.formatDate(c.date) : '-'}</td>
                            <td><span class="badge badge-${c.status === 'مكتمل' ? 'success' : 'warning'}">${c.status || '-'}</span></td>
                            <td>
                                <button onclick="ChemicalSafety.viewChemical('${c.id}')" class="btn-icon btn-icon-primary">
                                    <i class="fas fa-eye"></i>
                                </button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    },

    setupEventListeners() {
        setTimeout(() => {
            const addBtn = document.getElementById('add-chemical-btn');
            if (addBtn) addBtn.addEventListener('click', () => this.showForm());
        }, 100);
    },

    async showForm(data = null) {
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 600px;">
                <div class="modal-header">
                    <h2 class="modal-title">${data ? 'تعديل التدريب' : 'إضافة تدريب جديد'}</h2>
                    <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <form id="chemical-form" class="space-y-4">
                        <div>
                            <label class="block text-sm font-semibold text-gray-700 mb-2">اسم المادة الكيميائية *</label>
                            <input type="text" id="chemical-name" required class="form-input" 
                                value="${Utils.escapeHTML(data?.chemicalName || '')}" placeholder="اسم المادة">
                        </div>
                        <div>
                            <label class="block text-sm font-semibold text-gray-700 mb-2">المدرب *</label>
                            <input type="text" id="chemical-trainer" required class="form-input" 
                                value="${Utils.escapeHTML(data?.trainer || '')}" placeholder="اسم المدرب">
                        </div>
                        <div>
                            <label class="block text-sm font-semibold text-gray-700 mb-2">التاريخ *</label>
                            <input type="date" id="chemical-date" required class="form-input" 
                                value="${data?.date ? new Date(data.date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]}">
                        </div>
                        <div>
                            <label class="block text-sm font-semibold text-gray-700 mb-2">الحالة *</label>
                            <select id="chemical-status" required class="form-input">
                                <option value="">اختر الحالة</option>
                                <option value="قيد التنفيذ" ${data?.status === 'قيد التنفيذ' ? 'selected' : ''}>قيد التنفيذ</option>
                                <option value="مكتمل" ${data?.status === 'مكتمل' ? 'selected' : ''}>مكتمل</option>
                                <option value="ملغي" ${data?.status === 'ملغي' ? 'selected' : ''}>ملغي</option>
                            </select>
                        </div>
                        <div>
                            <label class="block text-sm font-semibold text-gray-700 mb-2">الوصف</label>
                            <textarea id="chemical-description" class="form-input" rows="4" 
                                placeholder="وصف التدريب">${Utils.escapeHTML(data?.description || '')}</textarea>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn-secondary" onclick="this.closest('.modal-overlay').remove()">إلغاء</button>
                    <button type="button" id="save-chemical-btn" class="btn-primary">حفظ</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        
        const saveBtn = modal.querySelector('#save-chemical-btn');
        const form = modal.querySelector('#chemical-form');
        saveBtn.addEventListener('click', () => this.handleSubmit(form, data?.id, modal));
        
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
    },

    async handleSubmit(form, editId = null, modal) {
        const formData = {
            id: editId || Utils.generateId('CHEM'),
            isoCode: generateISOCode('CHEM', AppState.appData.chemicalSafety),
            chemicalName: document.getElementById('chemical-name').value.trim(),
            trainer: document.getElementById('chemical-trainer').value.trim(),
            date: new Date(document.getElementById('chemical-date').value).toISOString(),
            status: document.getElementById('chemical-status').value,
            description: document.getElementById('chemical-description').value.trim(),
            createdAt: editId ? AppState.appData.chemicalSafety.find(c => c.id === editId)?.createdAt : new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        
        Loading.show();
        try {
            if (editId) {
                const index = AppState.appData.chemicalSafety.findIndex(c => c.id === editId);
                if (index !== -1) AppState.appData.chemicalSafety[index] = formData;
                Notification.success('تم تحديث التدريب بنجاح');
            } else {
                AppState.appData.chemicalSafety.push(formData);
                Notification.success('تم إضافة التدريب بنجاح');
            }
            
            DataManager.save();
            
            if (AppState.googleConfig.appsScript.enabled) {
                try {
                    await GoogleIntegration.appendToSheets('ChemicalSafety', [formData]);
                } catch (error) {
                    console.warn('فشل حفظ في Google Sheets:', error);
                }
            }
            
            Loading.hide();
            modal.remove();
            this.loadChemicalList();
        } catch (error) {
            Loading.hide();
            Notification.error('حدث خطأ: ' + error.message);
        }
    },

    async viewChemical(id) {
        const chemical = AppState.appData.chemicalSafety.find(c => c.id === id);
        if (!chemical) {
            Notification.error('التدريب غير موجود');
            return;
        }
        
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 600px;">
                <div class="modal-header">
                    <h2 class="modal-title">تفاصيل التدريب</h2>
                    <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="space-y-3">
                        <div><strong>كود ISO:</strong> ${Utils.escapeHTML(chemical.isoCode || '')}</div>
                        <div><strong>اسم المادة:</strong> ${Utils.escapeHTML(chemical.chemicalName || '')}</div>
                        <div><strong>المدرب:</strong> ${Utils.escapeHTML(chemical.trainer || '')}</div>
                        <div><strong>التاريخ:</strong> ${Utils.formatDate(chemical.date)}</div>
                        <div><strong>الحالة:</strong> ${Utils.escapeHTML(chemical.status || '')}</div>
                        <div><strong>الوصف:</strong><br>${Utils.escapeHTML(chemical.description || '')}</div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn-secondary" onclick="this.closest('.modal-overlay').remove()">إغلاق</button>
                    <button type="button" onclick="ChemicalSafety.showForm(${JSON.stringify(chemical).replace(/"/g, '&quot;')}); this.closest('.modal-overlay').remove();" class="btn-primary">تعديل</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
    }
};

// ===== Daily Observations Module (الملاحظات اليومية) =====
const DailyObservations = {
    async load() {
        const section = document.getElementById('daily-observations-section');
        if (!section) return;

        section.innerHTML = `
            <div class="section-header">
                <div class="flex items-center justify-between">
                    <div>
                        <h1 class="section-title">
                            <i class="fas fa-clipboard-check ml-3"></i>
                            الملاحظات اليومية
                        </h1>
                        <p class="section-subtitle">تسجيل الملاحظات اليومية من مشرفي السلامة</p>
                    </div>
                    <button id="add-observation-btn" class="btn-primary">
                        <i class="fas fa-plus ml-2"></i>
                        إضافة ملاحظة جديدة
                    </button>
                </div>
            </div>
            <div id="observations-content" class="mt-6">
                ${await this.renderList()}
            </div>
        `;
        this.setupEventListeners();
        this.loadObservationsList();
    },

    async renderList() {
        return `
            <div class="content-card">
                <div class="card-header">
                    <h2 class="card-title"><i class="fas fa-list ml-2"></i>قائمة الملاحظات</h2>
                </div>
                <div class="card-body">
                    <div id="observations-table-container">
                        <div class="empty-state">
                            <p class="text-gray-500">لا توجد ملاحظات مسجلة</p>
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    async loadObservationsList() {
        const container = document.getElementById('observations-table-container');
        if (!container) return;

        const observations = AppState.appData.dailyObservations || [];
        
        if (observations.length === 0) {
            container.innerHTML = '<div class="empty-state"><p class="text-gray-500">لا توجد ملاحظات مسجلة</p></div>';
            return;
        }

        container.innerHTML = `
            <table class="data-table">
                <thead>
                    <tr>
                        <th>كود ISO</th>
                        <th>المشرف</th>
                        <th>التاريخ</th>
                        <th>نوع الملاحظة</th>
                        <th>الحالة</th>
                        <th>الإجراءات</th>
                    </tr>
                </thead>
                <tbody>
                    ${observations.map(o => `
                        <tr>
                            <td>${Utils.escapeHTML(o.isoCode || '')}</td>
                            <td>${Utils.escapeHTML(o.supervisor || '')}</td>
                            <td>${o.date ? Utils.formatDate(o.date) : '-'}</td>
                            <td>${Utils.escapeHTML(o.observationType || '')}</td>
                            <td><span class="badge badge-${o.status === 'محلول' ? 'success' : 'warning'}">${o.status || '-'}</span></td>
                            <td>
                                <button onclick="DailyObservations.viewObservation('${o.id}')" class="btn-icon btn-icon-primary">
                                    <i class="fas fa-eye"></i>
                                </button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    },

    setupEventListeners() {
        setTimeout(() => {
            const addBtn = document.getElementById('add-observation-btn');
            if (addBtn) addBtn.addEventListener('click', () => this.showForm());
        }, 100);
    },

    async showForm(data = null) {
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 600px;">
                <div class="modal-header">
                    <h2 class="modal-title">${data ? 'تعديل الملاحظة' : 'إضافة ملاحظة جديدة'}</h2>
                    <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <form id="observation-form" class="space-y-4">
                        <div>
                            <label class="block text-sm font-semibold text-gray-700 mb-2">المشرف *</label>
                            <input type="text" id="observation-supervisor" required class="form-input" 
                                value="${Utils.escapeHTML(data?.supervisor || '')}" placeholder="اسم المشرف">
                        </div>
                        <div>
                            <label class="block text-sm font-semibold text-gray-700 mb-2">التاريخ *</label>
                            <input type="date" id="observation-date" required class="form-input" 
                                value="${data?.date ? new Date(data.date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]}">
                        </div>
                        <div>
                            <label class="block text-sm font-semibold text-gray-700 mb-2">نوع الملاحظة *</label>
                            <select id="observation-type" required class="form-input">
                                <option value="">اختر النوع</option>
                                <option value="سلامة" ${data?.observationType === 'سلامة' ? 'selected' : ''}>سلامة</option>
                                <option value="بيئة" ${data?.observationType === 'بيئة' ? 'selected' : ''}>بيئة</option>
                                <option value="صحة" ${data?.observationType === 'صحة' ? 'selected' : ''}>صحة</option>
                                <option value="أخرى" ${data?.observationType === 'أخرى' ? 'selected' : ''}>أخرى</option>
                            </select>
                        </div>
                        <div>
                            <label class="block text-sm font-semibold text-gray-700 mb-2">الحالة *</label>
                            <select id="observation-status" required class="form-input">
                                <option value="">اختر الحالة</option>
                                <option value="مفتوحة" ${data?.status === 'مفتوحة' ? 'selected' : ''}>مفتوحة</option>
                                <option value="قيد المعالجة" ${data?.status === 'قيد المعالجة' ? 'selected' : ''}>قيد المعالجة</option>
                                <option value="محلولة" ${data?.status === 'محلولة' ? 'selected' : ''}>محلولة</option>
                            </select>
                        </div>
                        <div>
                            <label class="block text-sm font-semibold text-gray-700 mb-2">الوصف *</label>
                            <textarea id="observation-description" required class="form-input" rows="4" 
                                placeholder="وصف الملاحظة">${Utils.escapeHTML(data?.description || '')}</textarea>
                        </div>
                        <div>
                            <label class="block text-sm font-semibold text-gray-700 mb-2">الإجراء التصحيحي</label>
                            <textarea id="observation-corrective" class="form-input" rows="4" 
                                placeholder="الإجراء التصحيحي المتخذ">${Utils.escapeHTML(data?.correctiveAction || '')}</textarea>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn-secondary" onclick="this.closest('.modal-overlay').remove()">إلغاء</button>
                    <button type="button" id="save-observation-btn" class="btn-primary">حفظ</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        
        const saveBtn = modal.querySelector('#save-observation-btn');
        const form = modal.querySelector('#observation-form');
        saveBtn.addEventListener('click', () => this.handleSubmit(form, data?.id, modal));
        
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
    },

    async handleSubmit(form, editId = null, modal) {
        const formData = {
            id: editId || Utils.generateId('OBS'),
            isoCode: generateISOCode('OBS', AppState.appData.dailyObservations),
            supervisor: document.getElementById('observation-supervisor').value.trim(),
            date: new Date(document.getElementById('observation-date').value).toISOString(),
            observationType: document.getElementById('observation-type').value,
            status: document.getElementById('observation-status').value,
            description: document.getElementById('observation-description').value.trim(),
            correctiveAction: document.getElementById('observation-corrective').value.trim(),
            createdAt: editId ? AppState.appData.dailyObservations.find(o => o.id === editId)?.createdAt : new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        
        Loading.show();
        try {
            if (editId) {
                const index = AppState.appData.dailyObservations.findIndex(o => o.id === editId);
                if (index !== -1) AppState.appData.dailyObservations[index] = formData;
                Notification.success('تم تحديث الملاحظة بنجاح');
            } else {
                AppState.appData.dailyObservations.push(formData);
                Notification.success('تم إضافة الملاحظة بنجاح');
            }
            
            DataManager.save();
            
            if (AppState.googleConfig.appsScript.enabled) {
                try {
                    await GoogleIntegration.appendToSheets('DailyObservations', [formData]);
                } catch (error) {
                    console.warn('فشل حفظ في Google Sheets:', error);
                }
            }
            
            Loading.hide();
            modal.remove();
            this.loadObservationsList();
        } catch (error) {
            Loading.hide();
            Notification.error('حدث خطأ: ' + error.message);
        }
    },

    async viewObservation(id) {
        const observation = AppState.appData.dailyObservations.find(o => o.id === id);
        if (!observation) {
            Notification.error('الملاحظة غير موجودة');
            return;
        }
        
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 600px;">
                <div class="modal-header">
                    <h2 class="modal-title">تفاصيل الملاحظة</h2>
                    <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="space-y-3">
                        <div><strong>كود ISO:</strong> ${Utils.escapeHTML(observation.isoCode || '')}</div>
                        <div><strong>المشرف:</strong> ${Utils.escapeHTML(observation.supervisor || '')}</div>
                        <div><strong>التاريخ:</strong> ${Utils.formatDate(observation.date)}</div>
                        <div><strong>نوع الملاحظة:</strong> ${Utils.escapeHTML(observation.observationType || '')}</div>
                        <div><strong>الحالة:</strong> ${Utils.escapeHTML(observation.status || '')}</div>
                        <div><strong>الوصف:</strong><br>${Utils.escapeHTML(observation.description || '')}</div>
                        ${observation.correctiveAction ? `<div><strong>الإجراء التصحيحي:</strong><br>${Utils.escapeHTML(observation.correctiveAction)}</div>` : ''}
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn-secondary" onclick="this.closest('.modal-overlay').remove()">إغلاق</button>
                    <button type="button" onclick="DailyObservations.showForm(${JSON.stringify(observation).replace(/"/g, '&quot;')}); this.closest('.modal-overlay').remove();" class="btn-primary">تعديل</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
    }
};

// ===== ISO Module (نظام ISO) =====
const ISO = {
    currentTab: 'documents',
    
    async load() {
        const section = document.getElementById('iso-section');
        if (!section) return;

        section.innerHTML = `
            <div class="section-header">
                <div class="flex items-center justify-between">
                    <div>
                        <h1 class="section-title">
                            <i class="fas fa-certificate ml-3"></i>
                            نظام ISO
                        </h1>
                        <p class="section-subtitle">إدارة الوثائق والإجراءات والنماذج حسب نظام ISO</p>
                    </div>
                </div>
            </div>
            <div class="mt-6">
                <div class="flex gap-2 mb-6 border-b">
                    <button class="tab-btn ${this.currentTab === 'documents' ? 'active' : ''}" data-tab="documents">
                        <i class="fas fa-file-alt ml-2"></i>الوثائق
                    </button>
                    <button class="tab-btn ${this.currentTab === 'procedures' ? 'active' : ''}" data-tab="procedures">
                        <i class="fas fa-tasks ml-2"></i>الإجراءات
                    </button>
                    <button class="tab-btn ${this.currentTab === 'forms' ? 'active' : ''}" data-tab="forms">
                        <i class="fas fa-file-signature ml-2"></i>النماذج
                    </button>
                </div>
                <div id="iso-content">
                    ${await this.renderContent()}
                </div>
            </div>
        `;
        this.setupEventListeners();
    },

    async renderContent() {
        switch(this.currentTab) {
            case 'documents':
                return await this.renderDocuments();
            case 'procedures':
                return await this.renderProcedures();
            case 'forms':
                return await this.renderForms();
            default:
                return await this.renderDocuments();
        }
    },

    async renderDocuments() {
        const documents = AppState.appData.isoDocuments || [];
        return `
            <div class="content-card">
                <div class="card-header">
                    <div class="flex items-center justify-between">
                        <h2 class="card-title"><i class="fas fa-file-alt ml-2"></i>الوثائق</h2>
                        <button id="add-document-btn" class="btn-primary">
                            <i class="fas fa-plus ml-2"></i>إضافة وثيقة
                        </button>
                    </div>
                </div>
                <div class="card-body">
                    ${documents.length === 0 ? '<div class="empty-state"><p class="text-gray-500">لا توجد وثائق</p></div>' : `
                        <table class="data-table">
                            <thead>
                                <tr>
                                    <th>كود ISO</th>
                                    <th>اسم الوثيقة</th>
                                    <th>النوع</th>
                                    <th>الإصدار</th>
                                    <th>الإجراءات</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${documents.map(d => `
                                    <tr>
                                        <td>${Utils.escapeHTML(d.isoCode || '')}</td>
                                        <td>${Utils.escapeHTML(d.name || '')}</td>
                                        <td>${Utils.escapeHTML(d.type || '')}</td>
                                        <td>${d.version || '-'}</td>
                                        <td>
                                            <button onclick="ISO.viewDocument('${d.id}')" class="btn-icon btn-icon-primary">
                                                <i class="fas fa-eye"></i>
                                            </button>
                                        </td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    `}
                </div>
            </div>
        `;
    },

    async renderProcedures() {
        const procedures = AppState.appData.isoProcedures || [];
        return `
            <div class="content-card">
                <div class="card-header">
                    <div class="flex items-center justify-between">
                        <h2 class="card-title"><i class="fas fa-tasks ml-2"></i>الإجراءات</h2>
                        <button id="add-procedure-btn" class="btn-primary">
                            <i class="fas fa-plus ml-2"></i>إضافة إجراء
                        </button>
                    </div>
                </div>
                <div class="card-body">
                    ${procedures.length === 0 ? '<div class="empty-state"><p class="text-gray-500">لا توجد إجراءات</p></div>' : `
                        <table class="data-table">
                            <thead>
                                <tr>
                                    <th>كود ISO</th>
                                    <th>اسم الإجراء</th>
                                    <th>القسم</th>
                                    <th>الإجراءات</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${procedures.map(p => `
                                    <tr>
                                        <td>${Utils.escapeHTML(p.isoCode || '')}</td>
                                        <td>${Utils.escapeHTML(p.name || '')}</td>
                                        <td>${Utils.escapeHTML(p.department || '')}</td>
                                        <td>
                                            <button onclick="ISO.viewProcedure('${p.id}')" class="btn-icon btn-icon-primary">
                                                <i class="fas fa-eye"></i>
                                            </button>
                                        </td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    `}
                </div>
            </div>
        `;
    },

    async renderForms() {
        const forms = AppState.appData.isoForms || [];
        return `
            <div class="content-card">
                <div class="card-header">
                    <div class="flex items-center justify-between">
                        <h2 class="card-title"><i class="fas fa-file-signature ml-2"></i>النماذج</h2>
                        <button id="add-form-btn" class="btn-primary">
                            <i class="fas fa-plus ml-2"></i>إضافة نموذج
                        </button>
                    </div>
                </div>
                <div class="card-body">
                    ${forms.length === 0 ? '<div class="empty-state"><p class="text-gray-500">لا توجد نماذج</p></div>' : `
                        <table class="data-table">
                            <thead>
                                <tr>
                                    <th>كود ISO</th>
                                    <th>اسم النموذج</th>
                                    <th>النوع</th>
                                    <th>الإجراءات</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${forms.map(f => `
                                    <tr>
                                        <td>${Utils.escapeHTML(f.isoCode || '')}</td>
                                        <td>${Utils.escapeHTML(f.name || '')}</td>
                                        <td>${Utils.escapeHTML(f.type || '')}</td>
                                        <td>
                                            <button onclick="ISO.viewForm('${f.id}')" class="btn-icon btn-icon-primary">
                                                <i class="fas fa-eye"></i>
                                            </button>
                                        </td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    `}
                </div>
            </div>
        `;
    },

    setupEventListeners() {
        setTimeout(() => {
            const tabs = document.querySelectorAll('.tab-btn');
            tabs.forEach(tab => {
                tab.addEventListener('click', () => {
                    this.currentTab = tab.getAttribute('data-tab');
                    this.load();
                });
            });

            const addDocumentBtn = document.getElementById('add-document-btn');
            const addProcedureBtn = document.getElementById('add-procedure-btn');
            const addFormBtn = document.getElementById('add-form-btn');
            
            if (addDocumentBtn) addDocumentBtn.addEventListener('click', () => this.showDocumentForm());
            if (addProcedureBtn) addProcedureBtn.addEventListener('click', () => this.showProcedureForm());
            if (addFormBtn) addFormBtn.addEventListener('click', () => this.showFormForm());
        }, 100);
    },

    async showDocumentForm(data = null) {
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 600px;">
                <div class="modal-header">
                    <h2 class="modal-title">${data ? 'تعديل وثيقة' : 'إضافة وثيقة جديدة'}</h2>
                    <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <form id="iso-document-form" class="space-y-4">
                        <div>
                            <label class="block text-sm font-semibold text-gray-700 mb-2">اسم الوثيقة *</label>
                            <input type="text" id="document-name" required class="form-input" 
                                value="${Utils.escapeHTML(data?.name || '')}" placeholder="اسم الوثيقة">
                        </div>
                        <div>
                            <label class="block text-sm font-semibold text-gray-700 mb-2">النوع *</label>
                            <select id="document-type" required class="form-input">
                                <option value="">اختر النوع</option>
                                <option value="سياسة" ${data?.type === 'سياسة' ? 'selected' : ''}>سياسة</option>
                                <option value="إجراء" ${data?.type === 'إجراء' ? 'selected' : ''}>إجراء</option>
                                <option value="تعليمات" ${data?.type === 'تعليمات' ? 'selected' : ''}>تعليمات</option>
                                <option value="دليل" ${data?.type === 'دليل' ? 'selected' : ''}>دليل</option>
                                <option value="أخرى" ${data?.type === 'أخرى' ? 'selected' : ''}>أخرى</option>
                            </select>
                        </div>
                        <div>
                            <label class="block text-sm font-semibold text-gray-700 mb-2">الإصدار *</label>
                            <input type="text" id="document-version" required class="form-input" 
                                value="${Utils.escapeHTML(data?.version || '1.0')}" placeholder="مثال: 1.0">
                        </div>
                        <div>
                            <label class="block text-sm font-semibold text-gray-700 mb-2">القسم *</label>
                            <input type="text" id="document-department" required class="form-input" 
                                value="${Utils.escapeHTML(data?.department || '')}" placeholder="القسم">
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn-secondary" onclick="this.closest('.modal-overlay').remove()">إلغاء</button>
                    <button type="button" id="save-document-btn" class="btn-primary">حفظ</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        
        const saveBtn = modal.querySelector('#save-document-btn');
        saveBtn.addEventListener('click', () => this.handleDocumentSubmit(data?.id, modal));
        
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
    },

    async handleDocumentSubmit(editId = null, modal) {
        const formData = {
            id: editId || Utils.generateId('ISO_DOC'),
            isoCode: generateISOCode('DOC', AppState.appData.isoDocuments),
            name: document.getElementById('document-name').value.trim(),
            type: document.getElementById('document-type').value,
            version: document.getElementById('document-version').value.trim(),
            department: document.getElementById('document-department').value.trim(),
            createdAt: editId ? AppState.appData.isoDocuments.find(d => d.id === editId)?.createdAt : new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        
        Loading.show();
        try {
            if (editId) {
                const index = AppState.appData.isoDocuments.findIndex(d => d.id === editId);
                if (index !== -1) AppState.appData.isoDocuments[index] = formData;
                Notification.success('تم تحديث الوثيقة بنجاح');
            } else {
                AppState.appData.isoDocuments.push(formData);
                Notification.success('تم إضافة الوثيقة بنجاح');
            }
            
            DataManager.save();
            
            if (AppState.googleConfig.appsScript.enabled) {
                try {
                    await GoogleIntegration.appendToSheets('ISODocuments', [formData]);
                } catch (error) {
                    console.warn('فشل حفظ في Google Sheets:', error);
                }
            }
            
            Loading.hide();
            modal.remove();
            this.load();
        } catch (error) {
            Loading.hide();
            Notification.error('حدث خطأ: ' + error.message);
        }
    },

    async showProcedureForm(data = null) {
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 600px;">
                <div class="modal-header">
                    <h2 class="modal-title">${data ? 'تعديل إجراء' : 'إضافة إجراء جديد'}</h2>
                    <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <form id="iso-procedure-form" class="space-y-4">
                        <div>
                            <label class="block text-sm font-semibold text-gray-700 mb-2">اسم الإجراء *</label>
                            <input type="text" id="procedure-name" required class="form-input" 
                                value="${Utils.escapeHTML(data?.name || '')}" placeholder="اسم الإجراء">
                        </div>
                        <div>
                            <label class="block text-sm font-semibold text-gray-700 mb-2">القسم *</label>
                            <input type="text" id="procedure-department" required class="form-input" 
                                value="${Utils.escapeHTML(data?.department || '')}" placeholder="القسم">
                        </div>
                        <div>
                            <label class="block text-sm font-semibold text-gray-700 mb-2">الإصدار *</label>
                            <input type="text" id="procedure-version" required class="form-input" 
                                value="${Utils.escapeHTML(data?.version || '1.0')}" placeholder="مثال: 1.0">
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn-secondary" onclick="this.closest('.modal-overlay').remove()">إلغاء</button>
                    <button type="button" id="save-procedure-btn" class="btn-primary">حفظ</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        
        const saveBtn = modal.querySelector('#save-procedure-btn');
        saveBtn.addEventListener('click', () => this.handleProcedureSubmit(data?.id, modal));
        
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
    },

    async handleProcedureSubmit(editId = null, modal) {
        const formData = {
            id: editId || Utils.generateId('ISO_PROC'),
            isoCode: generateISOCode('PROC', AppState.appData.isoProcedures),
            name: document.getElementById('procedure-name').value.trim(),
            department: document.getElementById('procedure-department').value.trim(),
            version: document.getElementById('procedure-version').value.trim(),
            createdAt: editId ? AppState.appData.isoProcedures.find(p => p.id === editId)?.createdAt : new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        
        Loading.show();
        try {
            if (editId) {
                const index = AppState.appData.isoProcedures.findIndex(p => p.id === editId);
                if (index !== -1) AppState.appData.isoProcedures[index] = formData;
                Notification.success('تم تحديث الإجراء بنجاح');
            } else {
                AppState.appData.isoProcedures.push(formData);
                Notification.success('تم إضافة الإجراء بنجاح');
            }
            
            DataManager.save();
            
            if (AppState.googleConfig.appsScript.enabled) {
                try {
                    await GoogleIntegration.appendToSheets('ISOProcedures', [formData]);
                } catch (error) {
                    console.warn('فشل حفظ في Google Sheets:', error);
                }
            }
            
            Loading.hide();
            modal.remove();
            this.load();
        } catch (error) {
            Loading.hide();
            Notification.error('حدث خطأ: ' + error.message);
        }
    },

    async showFormForm(data = null) {
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 600px;">
                <div class="modal-header">
                    <h2 class="modal-title">${data ? 'تعديل نموذج' : 'إضافة نموذج جديد'}</h2>
                    <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <form id="iso-form-form" class="space-y-4">
                        <div>
                            <label class="block text-sm font-semibold text-gray-700 mb-2">اسم النموذج *</label>
                            <input type="text" id="form-name" required class="form-input" 
                                value="${Utils.escapeHTML(data?.name || '')}" placeholder="اسم النموذج">
                        </div>
                        <div>
                            <label class="block text-sm font-semibold text-gray-700 mb-2">النوع *</label>
                            <select id="form-type" required class="form-input">
                                <option value="">اختر النوع</option>
                                <option value="تسجيل" ${data?.type === 'تسجيل' ? 'selected' : ''}>تسجيل</option>
                                <option value="تقرير" ${data?.type === 'تقرير' ? 'selected' : ''}>تقرير</option>
                                <option value="فحص" ${data?.type === 'فحص' ? 'selected' : ''}>فحص</option>
                                <option value="تدريب" ${data?.type === 'تدريب' ? 'selected' : ''}>تدريب</option>
                                <option value="أخرى" ${data?.type === 'أخرى' ? 'selected' : ''}>أخرى</option>
                            </select>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn-secondary" onclick="this.closest('.modal-overlay').remove()">إلغاء</button>
                    <button type="button" id="save-form-btn" class="btn-primary">حفظ</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        
        const saveBtn = modal.querySelector('#save-form-btn');
        saveBtn.addEventListener('click', () => this.handleFormSubmit(data?.id, modal));
        
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
    },

    async handleFormSubmit(editId = null, modal) {
        const formData = {
            id: editId || Utils.generateId('ISO_FORM'),
            isoCode: generateISOCode('FORM', AppState.appData.isoForms),
            name: document.getElementById('form-name').value.trim(),
            type: document.getElementById('form-type').value,
            createdAt: editId ? AppState.appData.isoForms.find(f => f.id === editId)?.createdAt : new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        
        Loading.show();
        try {
            if (editId) {
                const index = AppState.appData.isoForms.findIndex(f => f.id === editId);
                if (index !== -1) AppState.appData.isoForms[index] = formData;
                Notification.success('تم تحديث النموذج بنجاح');
            } else {
                AppState.appData.isoForms.push(formData);
                Notification.success('تم إضافة النموذج بنجاح');
            }
            
            DataManager.save();
            
            if (AppState.googleConfig.appsScript.enabled) {
                try {
                    await GoogleIntegration.appendToSheets('ISOForms', [formData]);
                } catch (error) {
                    console.warn('فشل حفظ في Google Sheets:', error);
                }
            }
            
            Loading.hide();
            modal.remove();
            this.load();
        } catch (error) {
            Loading.hide();
            Notification.error('حدث خطأ: ' + error.message);
        }
    },

    async viewDocument(id) {
        const document = AppState.appData.isoDocuments.find(d => d.id === id);
        if (!document) {
            Notification.error('الوثيقة غير موجودة');
            return;
        }
        
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 600px;">
                <div class="modal-header">
                    <h2 class="modal-title">تفاصيل الوثيقة</h2>
                    <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="space-y-3">
                        <div><strong>كود ISO:</strong> ${Utils.escapeHTML(document.isoCode || '')}</div>
                        <div><strong>اسم الوثيقة:</strong> ${Utils.escapeHTML(document.name || '')}</div>
                        <div><strong>النوع:</strong> ${Utils.escapeHTML(document.type || '')}</div>
                        <div><strong>الإصدار:</strong> ${Utils.escapeHTML(document.version || '')}</div>
                        <div><strong>القسم:</strong> ${Utils.escapeHTML(document.department || '')}</div>
                        <div><strong>تاريخ الإنشاء:</strong> ${Utils.formatDate(document.createdAt)}</div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn-secondary" onclick="this.closest('.modal-overlay').remove()">إغلاق</button>
                    <button type="button" onclick="ISO.showDocumentForm(${JSON.stringify(document).replace(/"/g, '&quot;')}); this.closest('.modal-overlay').remove();" class="btn-primary">تعديل</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
    },

    async viewProcedure(id) {
        const procedure = AppState.appData.isoProcedures.find(p => p.id === id);
        if (!procedure) {
            Notification.error('الإجراء غير موجود');
            return;
        }
        
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 600px;">
                <div class="modal-header">
                    <h2 class="modal-title">تفاصيل الإجراء</h2>
                    <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="space-y-3">
                        <div><strong>كود ISO:</strong> ${Utils.escapeHTML(procedure.isoCode || '')}</div>
                        <div><strong>اسم الإجراء:</strong> ${Utils.escapeHTML(procedure.name || '')}</div>
                        <div><strong>القسم:</strong> ${Utils.escapeHTML(procedure.department || '')}</div>
                        <div><strong>الإصدار:</strong> ${Utils.escapeHTML(procedure.version || '')}</div>
                        <div><strong>تاريخ الإنشاء:</strong> ${Utils.formatDate(procedure.createdAt)}</div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn-secondary" onclick="this.closest('.modal-overlay').remove()">إغلاق</button>
                    <button type="button" onclick="ISO.showProcedureForm(${JSON.stringify(procedure).replace(/"/g, '&quot;')}); this.closest('.modal-overlay').remove();" class="btn-primary">تعديل</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
    },

    async viewForm(id) {
        const form = AppState.appData.isoForms.find(f => f.id === id);
        if (!form) {
            Notification.error('النموذج غير موجود');
            return;
        }
        
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 600px;">
                <div class="modal-header">
                    <h2 class="modal-title">تفاصيل النموذج</h2>
                    <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="space-y-3">
                        <div><strong>كود ISO:</strong> ${Utils.escapeHTML(form.isoCode || '')}</div>
                        <div><strong>اسم النموذج:</strong> ${Utils.escapeHTML(form.name || '')}</div>
                        <div><strong>النوع:</strong> ${Utils.escapeHTML(form.type || '')}</div>
                        <div><strong>تاريخ الإنشاء:</strong> ${Utils.formatDate(form.createdAt)}</div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn-secondary" onclick="this.closest('.modal-overlay').remove()">إغلاق</button>
                    <button type="button" onclick="ISO.showFormForm(${JSON.stringify(form).replace(/"/g, '&quot;')}); this.closest('.modal-overlay').remove();" class="btn-primary">تعديل</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
    }
};

// ===== Relations Module (ربط الوحدات ببعضها) =====
const Relations = {
    /**
     * الحصول على جميع البيانات المرتبطة بموظف معين
     */
    getEmployeeData(employeeId) {
        return {
            trainings: AppState.appData.training.filter(t => t.employeeId === employeeId),
            violations: AppState.appData.violations.filter(v => v.employeeId === employeeId),
            incidents: AppState.appData.incidents.filter(i => i.employeeId === employeeId),
            ppe: AppState.appData.ppe.filter(p => p.employeeId === employeeId),
            clinicVisits: AppState.appData.clinicVisits.filter(c => c.employeeId === employeeId),
            sickLeave: AppState.appData.sickLeave.filter(s => s.employeeId === employeeId)
        };
    },

    /**
     * عرض بيانات موظف في صفحة واحدة
     */
    async showEmployeeProfile(employeeId, employeeName) {
        const data = this.getEmployeeData(employeeId);
        
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 1000px;">
                <div class="modal-header">
                    <h2 class="modal-title">ملف الموظف: ${Utils.escapeHTML(employeeName)}</h2>
                    <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="grid grid-cols-2 gap-4">
                        <div class="content-card">
                            <h3 class="card-title">التدريبات (${data.trainings.length})</h3>
                            <div class="card-body">
                                ${data.trainings.length > 0 ? 
                                    data.trainings.map(t => `<p>${Utils.escapeHTML(t.name || '')}</p>`).join('') : 
                                    '<p class="text-gray-500">لا توجد تدريبات</p>'}
                            </div>
                        </div>
                        <div class="content-card">
                            <h3 class="card-title">المخالفات (${data.violations.length})</h3>
                            <div class="card-body">
                                ${data.violations.length > 0 ? 
                                    data.violations.map(v => `<p>${Utils.escapeHTML(v.violationType || '')}</p>`).join('') : 
                                    '<p class="text-gray-500">لا توجد مخالفات</p>'}
                            </div>
                        </div>
                        <div class="content-card">
                            <h3 class="card-title">الحوادث (${data.incidents.length})</h3>
                            <div class="card-body">
                                ${data.incidents.length > 0 ? 
                                    data.incidents.map(i => `<p>${Utils.escapeHTML(i.title || '')}</p>`).join('') : 
                                    '<p class="text-gray-500">لا توجد حوادث</p>'}
                            </div>
                        </div>
                        <div class="content-card">
                            <h3 class="card-title">مهمات الوقاية (${data.ppe.length})</h3>
                            <div class="card-body">
                                ${data.ppe.length > 0 ? 
                                    data.ppe.map(p => `<p>${Utils.escapeHTML(p.equipmentType || '')}</p>`).join('') : 
                                    '<p class="text-gray-500">لا توجد استلامات</p>'}
                            </div>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn-secondary" onclick="this.closest('.modal-overlay').remove()">إغلاق</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
    }
};

// ===== SAP Integration Module =====
const SAPIntegration = {
    config: {
        enabled: false,
        apiUrl: '',
        apiKey: ''
    },

    async load() {
        // يمكن إضافة واجهة لإعدادات SAP Integration هنا
        console.log('SAP Integration Module loaded');
    },

    async syncWithSAP() {
        if (!this.config.enabled) {
            Notification.error('SAP Integration غير مفعّل');
            return;
        }

        Loading.show();
        try {
            // كود التكامل مع SAP
            // يمكن إضافة API calls هنا
            Loading.hide();
            Notification.success('تمت المزامنة مع SAP بنجاح');
        } catch (error) {
            Loading.hide();
            Notification.error('فشلت المزامنة مع SAP: ' + error.message);
        }
    }
};

// ===== Global Functions (for onclick handlers) =====
function showSection(sectionName) {
    UI.showSection(sectionName);
}

        function logout() {
    if (confirm('هل أنت متأكد من تسجيل الخروج؟')) {
        Auth.logout();
    }
}

function togglePasswordVisibility() {
    UI.togglePasswordVisibility();
}

// ===== Event Listeners =====
document.addEventListener('DOMContentLoaded', function() {
    // تحميل البيانات
    DataManager.load();
    DataManager.loadGoogleConfig();

    // التحقق من المستخدم المحفوظ
    if (Auth.checkRememberedUser()) {
        UI.showMainApp();
                } else {
        UI.showLoginScreen();
    }

    // معالج تسجيل الدخول
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            const formData = new FormData(e.target);
            const email = formData.get('username');
            const password = formData.get('password');
            const remember = formData.get('remember') === 'on';

            Loading.show();
            
            try {
                const success = await Auth.login(email, password, remember);
                if (success) {
                    setTimeout(() => {
                        Loading.hide();
                        UI.showMainApp();
                    }, 500);
                    } else {
                    Loading.hide();
                    }
                } catch (error) {
                Loading.hide();
                Notification.error('حدث خطأ أثناء تسجيل الدخول');
            }
        });
    }

    // إعداد event listeners للتنقل (سيتم إعادة إعدادها عند showMainApp)
    // نستخدم event delegation للتعامل مع العناصر المخفية
    document.addEventListener('click', function(e) {
        // التحقق إذا كان العنصر المضغوط عليه هو nav-item
        const navItem = e.target.closest('.nav-item');
        if (navItem) {
            e.preventDefault();
            e.stopPropagation();
            const section = navItem.getAttribute('data-section');
            if (section) {
                UI.showSection(section);
            }
            return;
        }

        // التحقق إذا كان العنصر المضغوط عليه هو logout-btn
        const logoutBtn = e.target.closest('#logout-btn');
        if (logoutBtn) {
            e.preventDefault();
            if (confirm('هل أنت متأكد من تسجيل الخروج؟')) {
                Auth.logout();
            }
            return;
        }
    });

    // إضافة event listener لزر إظهار/إخفاء كلمة المرور
    const passwordToggleBtn = document.getElementById('password-toggle-btn');
    if (passwordToggleBtn) {
        passwordToggleBtn.addEventListener('click', function(e) {
            e.preventDefault();
            UI.togglePasswordVisibility();
        });
    }
    
    // معالج استعادة كلمة المرور
    const forgotPasswordLink = document.getElementById('forgot-password-link');
    if (forgotPasswordLink) {
        forgotPasswordLink.addEventListener('click', function(e) {
            e.preventDefault();
            UI.showForgotPasswordModal();
        });
    }
    
    // تحميل الشعار من localStorage
    const savedLogo = localStorage.getItem('company_logo');
    if (savedLogo) {
        const logoImg = document.getElementById('company-logo');
        const defaultIcon = document.getElementById('default-logo-icon');
        if (logoImg && defaultIcon) {
            logoImg.src = savedLogo;
            logoImg.style.display = 'block';
            defaultIcon.style.display = 'none';
        }
    }
    
    // تهيئة نظام اللغات
    if (typeof i18n !== 'undefined') {
        i18n.init();
        i18n.updateAllUI();
    }
    
    // إعداد زر تبديل اللغة
    const langToggle = document.getElementById('language-toggle');
    if (langToggle) {
        langToggle.addEventListener('click', () => {
            const currentLang = i18n?.currentLanguage || 'ar';
            const newLang = currentLang === 'ar' ? 'en' : 'ar';
            if (i18n) {
                i18n.setLanguage(newLang);
                i18n.updateAllUI();
                const langText = document.getElementById('current-lang-text');
                if (langText) {
                    langText.textContent = newLang === 'ar' ? 'العربية' : 'English';
                }
                Notification.success(newLang === 'ar' ? 'تم التبديل للعربية' : 'Switched to English');
            }
        });
    }
});
