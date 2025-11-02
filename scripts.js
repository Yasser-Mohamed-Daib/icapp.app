function showSection(sectionId) {
  document.querySelectorAll('.section').forEach(sec => sec.classList.remove('active'));
  document.getElementById(sectionId).classList.add('active');
}

function openPermitForm() {
  document.getElementById('permitModal').classList.remove('hidden');
}

function closePermitForm() {
  document.getElementById('permitModal').classList.add('hidden');
}

function logout() {
  alert('تم تسجيل الخروج');
  location.reload();
}

// إضافة تصريح جديد
document.getElementById('permitForm').addEventListener('submit', function(e) {
  e.preventDefault();

  const permit = {
    projectName: document.getElementById('projectName').value,
    permitType: document.getElementById('permitType').value,
    permitDate: document.getElementById('permitDate').value,
    requester: document.getElementById('requester').value
  };

  // تخزين مؤقت (هنربطه بجوجل شيت لاحقًا)
  console.log('Permit saved:', permit);

  alert('✅ تم حفظ التصريح بنجاح (محليًا)');
  closePermitForm();
});
