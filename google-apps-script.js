/**
 * Google Apps Script for HSE System
 * 
 * تعليمات الاستخدام:
 * 1. افتح https://script.google.com
 * 2. أنشئ مشروع جديد
 * 3. انسخ هذا الكود والصقه
 * 4. أنشئ جدول Google Sheets جديد (أو استخدم جدول موجود)
 * 5. انسخ معرف الجدول من الرابط وأضفه في SPREADSHEET_ID
 * 6. انشر التطبيق: Deploy → New Deployment → Web App
 * 7. اختر "Execute as: Me" و "Who has access: Anyone"
 * 8. انسخ رابط الويب والصقه في إعدادات التطبيق
 * 
 * ملاحظة مهمة:
 * - الكود سيقوم بإنشاء جميع الأوراق المطلوبة تلقائياً عند أول استخدام
 * - لا حاجة لإنشاء الأوراق يدوياً - سيتم إنشاؤها مع الرؤوس الافتراضية تلقائياً
 */

// معرف جدول Google Sheets (سيتم تحديثه من الإعدادات)
// يمكن تركها فارغة والتمرير من التطبيق، أو إدخال المعرف هنا
const SPREADSHEET_ID = 'YOUR_SPREADSHEET_ID_HERE'; // استبدل بمعرف جدولك (اختياري)

// الأوراق المطلوبة (سيتم إنشاؤها تلقائياً)
const REQUIRED_SHEETS = ['Users', 'Incidents', 'NearMiss', 'PTW', 'Training', 'ClinicVisits', 'Medications', 'SickLeave', 'ClinicInventory', 'FireEquipment', 'PPE', 'Violations', 'Contractors', 'Employees', 'BehaviorMonitoring', 'ChemicalSafety', 'DailyObservations', 'ISODocuments', 'ISOProcedures', 'ISOForms'];

/**
 * إعداد CORS headers
 * ملاحظة: عند نشر Google Apps Script كـ Web App مع "Who has access: Anyone"
 * يجب إضافة CORS headers يدوياً للطلبات من مصادر خارجية
 */
function setCorsHeaders(output) {
    if (!output) {
        output = ContentService.createTextOutput('');
    }
    
    // Google Apps Script يدعم CORS تلقائياً عند نشر Web App بشكل صحيح
    // لا حاجة لإضافة headers يدوياً - فقط تأكد من النشر مع "Who has access: Anyone"
    try {
        return output.setMimeType(ContentService.MimeType.JSON);
    } catch (e) {
        return output;
    }
}

/**
 * ملاحظة مهمة عن CORS:
 * عند نشر Google Apps Script كـ Web App:
 * 1. يجب اختيار "Who has access: Anyone" (أو "Anyone with Google account")
 * 2. Google Apps Script سيدعم CORS تلقائياً
 * 3. لا حاجة لإضافة headers يدوياً
 * 
 * إذا استمرت مشكلة CORS:
 * - تأكد من نشر Web App وليس Script Editor
 * - تأكد من استخدام URL الذي ينتهي بـ /exec
 * - جرب حذف النشر القديم وإنشاء نشر جديد
 */

/**
 * معالجة طلبات POST
 */
function doPost(e) {
    try {
        // معالجة JSON من text/plain أو application/json
        let postData;
        
        if (!e || !e.postData || !e.postData.contents) {
            return ContentService.createTextOutput(JSON.stringify({
                success: false,
                message: 'No data received'
            })).setMimeType(ContentService.MimeType.JSON);
        }
        
        // Parse JSON data
        postData = JSON.parse(e.postData.contents);
        const action = postData.action;
        const payload = postData.data || postData;

        let result = { success: false, message: '' };

        switch (action) {
            case 'saveToSheet':
                result = saveToSheet(payload.sheetName, payload.data);
                break;
            case 'addUser':
                result = addUserToSheet(payload);
                break;
            case 'addIncident':
                result = addIncidentToSheet(payload);
                break;
            case 'addNearMiss':
                result = addNearMissToSheet(payload);
                break;
            case 'addPTW':
                result = addPTWToSheet(payload);
                break;
            case 'appendToSheet':
                result = appendToSheet(payload.sheetName, payload.data, payload.spreadsheetId || SPREADSHEET_ID);
                break;
            case 'initializeSheets':
                result = initializeSheets(payload.spreadsheetId || SPREADSHEET_ID);
                break;
            default:
                result = { success: false, message: 'Action not recognized' };
        }

        const output = ContentService.createTextOutput(JSON.stringify(result));
        return setCorsHeaders(output);
    } catch (error) {
        const errorOutput = ContentService.createTextOutput(JSON.stringify({
            success: false,
            message: error.toString()
        }));
        return setCorsHeaders(errorOutput);
    }
}

/**
 * معالجة طلبات GET
 */
function doGet(e) {
    try {
        const action = e.parameter.action;
        const sheetName = e.parameter.sheetName;
        const spreadsheetId = e.parameter.spreadsheetId || SPREADSHEET_ID;

        if (action === 'getData' && sheetName) {
            const data = readFromSheet(sheetName, spreadsheetId);
            const output = ContentService.createTextOutput(JSON.stringify({
                success: true,
                data: data
            }));
            return setCorsHeaders(output);
        }

        const output = ContentService.createTextOutput(JSON.stringify({
            success: false,
            message: 'Invalid request'
        }));
        return setCorsHeaders(output);
    } catch (error) {
        const errorOutput = ContentService.createTextOutput(JSON.stringify({
            success: false,
            message: error.toString()
        }));
        return setCorsHeaders(errorOutput);
    }
}

/**
 * معالجة طلبات OPTIONS (لـ CORS Preflight)
 * هذا مهم جداً للتعامل مع CORS من Netlify
 */
function doOptions() {
    try {
        return ContentService.createTextOutput('')
            .setMimeType(ContentService.MimeType.JSON);
    } catch (e) {
        return ContentService.createTextOutput(JSON.stringify({
            success: false,
            message: e.toString()
        })).setMimeType(ContentService.MimeType.JSON);
    }
}

/**
 * إنشاء ورقة جديدة مع الرؤوس الافتراضية
 */
function createSheetWithHeaders(spreadsheet, sheetName) {
    try {
        let sheet = spreadsheet.getSheetByName(sheetName);
        
        if (!sheet) {
            sheet = spreadsheet.insertSheet(sheetName);
            
            // إضافة الرؤوس الافتراضية حسب نوع الورقة
            const headers = getDefaultHeaders(sheetName);
            if (headers.length > 0) {
                sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
                // تنسيق الرؤوس
                const headerRange = sheet.getRange(1, 1, 1, headers.length);
                headerRange.setFontWeight('bold');
                headerRange.setBackground('#f0f0f0');
                headerRange.setFontSize(11);
            }
        }
        
        return sheet;
    } catch (error) {
        Logger.log('Error creating sheet: ' + error.toString());
        throw error;
    }
}

/**
 * الحصول على الرؤوس الافتراضية لكل ورقة
 */
function getDefaultHeaders(sheetName) {
    const headersMap = {
        'Users': ['id', 'name', 'email', 'password', 'role', 'department', 'active', 'createdAt', 'updatedAt'],
        'Incidents': ['id', 'title', 'description', 'location', 'date', 'severity', 'reportedBy', 'status', 'createdAt', 'updatedAt'],
        'NearMiss': ['id', 'title', 'description', 'location', 'date', 'reportedBy', 'status', 'createdAt', 'updatedAt'],
        'PTW': ['id', 'workType', 'workDescription', 'location', 'department', 'startDate', 'endDate', 'responsible', 'status', 'approvals', 'createdAt', 'updatedAt'],
        'Training': ['id', 'name', 'trainer', 'startDate', 'participants', 'status', 'createdAt', 'updatedAt'],
        'ClinicVisits': ['id', 'employeeId', 'employeeName', 'visitDate', 'reason', 'diagnosis', 'treatment', 'createdAt', 'updatedAt'],
        'Medications': ['id', 'name', 'type', 'quantity', 'expiryDate', 'createdAt', 'updatedAt'],
        'SickLeave': ['id', 'employeeId', 'employeeName', 'startDate', 'endDate', 'reason', 'doctorName', 'status', 'createdAt', 'updatedAt'],
        'ClinicInventory': ['id', 'medicationName', 'quantity', 'expiryDate', 'location', 'createdAt', 'updatedAt'],
        'FireEquipment': ['id', 'equipmentNumber', 'equipmentType', 'location', 'checkDate', 'status', 'inspector', 'notes', 'createdAt', 'updatedAt'],
        'PPE': ['id', 'employeeId', 'employeeName', 'equipmentType', 'quantity', 'receiptDate', 'status', 'createdAt', 'updatedAt'],
        'Violations': ['id', 'employeeId', 'employeeName', 'contractorId', 'contractorName', 'violationType', 'violationDate', 'severity', 'actionTaken', 'status', 'createdAt', 'updatedAt'],
        'Contractors': ['id', 'name', 'serviceType', 'contractNumber', 'startDate', 'endDate', 'status', 'contactPerson', 'phone', 'email', 'createdAt', 'updatedAt'],
        'Employees': ['id', 'name', 'employeeNumber', 'department', 'position', 'email', 'phone', 'photo', 'createdAt', 'updatedAt'],
        'BehaviorMonitoring': ['id', 'isoCode', 'employeeId', 'employeeName', 'behaviorType', 'date', 'rating', 'description', 'createdAt', 'updatedAt'],
        'ChemicalSafety': ['id', 'isoCode', 'chemicalName', 'trainer', 'date', 'status', 'description', 'createdAt', 'updatedAt'],
        'DailyObservations': ['id', 'isoCode', 'supervisor', 'date', 'observationType', 'status', 'description', 'correctiveAction', 'createdAt', 'updatedAt'],
        'ISODocuments': ['id', 'isoCode', 'name', 'type', 'version', 'department', 'createdAt', 'updatedAt'],
        'ISOProcedures': ['id', 'isoCode', 'name', 'department', 'version', 'createdAt', 'updatedAt'],
        'ISOForms': ['id', 'isoCode', 'name', 'type', 'createdAt', 'updatedAt']
    };
    
    return headersMap[sheetName] || [];
}

/**
 * حفظ بيانات في ورقة معينة (استبدال كامل)
 */
function saveToSheet(sheetName, data, spreadsheetId = SPREADSHEET_ID) {
    try {
        const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
        
        // إنشاء الورقة مع الرؤوس إذا لم تكن موجودة
        const sheet = createSheetWithHeaders(spreadsheet, sheetName);
        
        // مسح البيانات الموجودة (لكن نبقى على الرؤوس)
        const lastRow = sheet.getLastRow();
        if (lastRow > 1) {
            sheet.deleteRows(2, lastRow - 1);
        }

        // إذا كانت البيانات مصفوفة من الكائنات
        if (Array.isArray(data) && data.length > 0) {
            // الحصول على الرؤوس من أول عنصر
            const headers = Object.keys(data[0]);
            
            // التأكد من أن الرؤوس موجودة
            const existingHeaders = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
            if (existingHeaders.length === 0 || existingHeaders[0] === '') {
                sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
            }
            
            // كتابة البيانات
            const values = data.map(item => headers.map(header => item[header] || ''));
            if (values.length > 0) {
                sheet.getRange(2, 1, values.length, headers.length).setValues(values);
            }
        } else if (typeof data === 'object') {
            // إذا كانت البيانات كائن واحد
            const headers = Object.keys(data);
            const existingHeaders = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
            if (existingHeaders.length === 0 || existingHeaders[0] === '') {
                sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
            }
            sheet.getRange(2, 1, 1, headers.length).setValues([headers.map(h => data[h] || '')]);
        }

        return { success: true, message: 'تم حفظ البيانات بنجاح' };
    } catch (error) {
        return { success: false, message: error.toString() };
    }
}

/**
 * إضافة بيانات جديدة إلى نهاية الورقة (بدون استبدال)
 */
function appendToSheet(sheetName, data, spreadsheetId = SPREADSHEET_ID) {
    try {
        const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
        
        // إنشاء الورقة مع الرؤوس إذا لم تكن موجودة
        const sheet = createSheetWithHeaders(spreadsheet, sheetName);

        // الحصول على آخر صف
        const lastRow = sheet.getLastRow();
        const startRow = lastRow === 0 ? 2 : lastRow + 1;

        if (Array.isArray(data)) {
            // إذا كانت مصفوفة من الكائنات
            if (data.length > 0) {
                const headers = Object.keys(data[0]);
                
                // التأكد من وجود الرؤوس
                const existingHeaders = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
                if (existingHeaders.length === 0 || existingHeaders[0] === '') {
                    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
                    // تنسيق الرؤوس
                    const headerRange = sheet.getRange(1, 1, 1, headers.length);
                    headerRange.setFontWeight('bold');
                    headerRange.setBackground('#f0f0f0');
                }
                
                // كتابة البيانات
                const values = data.map(item => headers.map(header => item[header] || ''));
                if (values.length > 0) {
                    sheet.getRange(startRow, 1, values.length, headers.length).setValues(values);
                }
            }
        } else if (typeof data === 'object') {
            // إذا كان كائن واحد
            const headers = Object.keys(data);
            
            // التأكد من وجود الرؤوس
            const existingHeaders = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
            if (existingHeaders.length === 0 || existingHeaders[0] === '') {
                sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
                // تنسيق الرؤوس
                const headerRange = sheet.getRange(1, 1, 1, headers.length);
                headerRange.setFontWeight('bold');
                headerRange.setBackground('#f0f0f0');
            }
            
            sheet.getRange(startRow, 1, 1, headers.length).setValues([headers.map(h => data[h] || '')]);
        }

        return { success: true, message: 'تم إضافة البيانات بنجاح' };
    } catch (error) {
        return { success: false, message: error.toString() };
    }
}

/**
 * قراءة بيانات من ورقة
 */
function readFromSheet(sheetName, spreadsheetId = SPREADSHEET_ID) {
    try {
        const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
        const sheet = spreadsheet.getSheetByName(sheetName);

        if (!sheet) {
            return [];
        }

        const data = sheet.getDataRange().getValues();
        if (data.length === 0 || data.length === 1) {
            return []; // لا توجد بيانات أو فقط رؤوس
        }

        const headers = data[0];
        const rows = data.slice(1);

        return rows.map(row => {
            const obj = {};
            headers.forEach((header, index) => {
                obj[header] = row[index] !== undefined && row[index] !== null ? row[index] : '';
            });
            return obj;
        });
    } catch (error) {
        Logger.log('Error reading from sheet: ' + error.toString());
        return [];
    }
}

/**
 * إضافة مستخدم جديد
 */
function addUserToSheet(userData) {
    const sheetName = 'Users';
    return appendToSheet(sheetName, userData);
}

/**
 * إنشاء جميع الأوراق المطلوبة تلقائياً
 * هذه الدالة ستنشئ جميع الأوراق مع الرؤوس الافتراضية
 */
function initializeSheets(spreadsheetId = SPREADSHEET_ID) {
    try {
        if (!spreadsheetId || spreadsheetId === 'YOUR_SPREADSHEET_ID_HERE') {
            return { success: false, message: 'معرف Google Sheets غير محدد' };
        }
        
        const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
        let createdSheets = [];
        let existingSheets = [];
        
        REQUIRED_SHEETS.forEach(sheetName => {
            const sheet = spreadsheet.getSheetByName(sheetName);
            if (!sheet) {
                createSheetWithHeaders(spreadsheet, sheetName);
                createdSheets.push(sheetName);
            } else {
                // إذا كانت الورقة موجودة، نتأكد من وجود الرؤوس
                const existingHeaders = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
                if (existingHeaders.length === 0 || existingHeaders[0] === '') {
                    const headers = getDefaultHeaders(sheetName);
                    if (headers.length > 0) {
                        sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
                        const headerRange = sheet.getRange(1, 1, 1, headers.length);
                        headerRange.setFontWeight('bold');
                        headerRange.setBackground('#f0f0f0');
                        headerRange.setFontSize(11);
                    }
                    createdSheets.push(sheetName + ' (تم إضافة الرؤوس)');
                } else {
                    existingSheets.push(sheetName);
                }
            }
        });
        
        let message = 'تم إنشاء جميع الأوراق بنجاح';
        if (createdSheets.length > 0) {
            message += '\nالأوراق المنشأة: ' + createdSheets.join(', ');
        }
        if (existingSheets.length > 0) {
            message += '\nالأوراق الموجودة: ' + existingSheets.join(', ');
        }
        
        return { success: true, message: message, created: createdSheets, existing: existingSheets };
    } catch (error) {
        return { success: false, message: error.toString() };
    }
}

/**
 * إضافة حادث جديد
 */
function addIncidentToSheet(incidentData) {
    const sheetName = 'Incidents';
    return appendToSheet(sheetName, incidentData);
}

/**
 * إضافة حادث وشيك
 */
function addNearMissToSheet(nearMissData) {
    const sheetName = 'NearMiss';
    return appendToSheet(sheetName, nearMissData);
}

/**
 * إضافة تصريح عمل
 */
function addPTWToSheet(ptwData) {
    const sheetName = 'PTW';
    return appendToSheet(sheetName, ptwData);
}

