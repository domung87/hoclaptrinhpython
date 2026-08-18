# 📊 Hướng Dẫn Kết Nối Google Sheet Với Game Python THCS

## 🎯 Tổng Quan Kiến Trúc

```
┌─────────────────────────────────────────────────────────────────┐
│  HTML Game (Trình duyệt học sinh)                               │
│       ↓ POST JSON                                               │
│  Google Apps Script Web App                                     │
│       ↓ CRUD                                                    │
│  Google Sheet (4 tabs: Cau_Hoi, Hoc_Sinh, Lich_Su_Diem, Cai_Dat)│
└─────────────────────────────────────────────────────────────────┘
```

---

## 📋 BƯỚC 1: Tạo Google Sheet

### 1.1 Tạo Spreadsheet mới

1. Truy cập https://sheets.google.com
2. Click **+ Trang tính trống**
3. Đặt tên: `GamePythonTHCS_DB`

### 1.2 Tạo 4 Tab (Sheet)

Click vào dấu `+` ở dưới cùng để tạo thêm sheet, đổi tên thành:

| Thứ tự | Tên Sheet | Mô tả |
|--------|-----------|-------|
| 1 | `Cau_Hoi` | Ngân hàng câu hỏi |
| 2 | `Hoc_Sinh` | Danh sách học sinh |
| 3 | `Lich_Su_Diem` | Lịch sử điểm số |
| 4 | `Cai_Dat` | Cài đặt game |

### 1.3 Cấu trúc mỗi Sheet

#### Sheet `Cau_Hoi` - Dán dòng đầu tiên này:
```
ID	Câu_Hỏi	Mã_Code	Đáp_A	Đáp_B	Đáp_C	Đáp_D	Đáp_Đúng	Hình_Anh	URL_Emoji	Lời_Giải_Thích	Tạo_Vào	Sửa_Lần_Cuối
```

#### Sheet `Hoc_Sinh` - Dán dòng đầu tiên này:
```
ID	Tên	Avgar	Điểm_Trung_Bình	Sao	Tổng_Combo	Thời_Gian_Trung_Bình	Tham_Gia_Lần_Ngàу	Cập_Nhật_Cuối
```

#### Sheet `Lich_Su_Diem` - Dán dòng đầu tiên này:
```
ID	Học_Sinh	Avatar	Sao	Combo	Điểm	Số_Câu_Đúng	Thời_Gian	Khởi_Đầu	Kết_Thúу
```

#### Sheet `Cai_Dat` - Dán dòng đầu tiên này:
```
Key	Value	Description
```
Sau đó điền dữ liệu mẫu vào cột B:

| A | B | C |
|---|---|---|
| `game_name` | `Thuật Toán & Lập Trình Python` | Tên bài học |
| `time_limit` | `30` | Giây đếm ngược mặc định |
| `voice_enabled` | `true` | Bật/Tắt giọng đọc |
| `question_count` | `5` | Số câu hỏi mỗi ván |
| `version` | `1.0.0` | Phiên bản game |
| `max_players` | `50` | Số học sinh tối đa |

---

## 📝 BƯỚC 2: Copy & Paste Code Google Apps Script

### 2.1 Mở Apps Script

1. Trong Google Sheet vừa tạo
2. Menu **Tiện ích mở rộng** → **Apps Script**

### 2.2 Xóa code cũ và paste code mới

**Đ COPY TOÀN BỘ đoạn code bên dưới và dán vào trình soạn thảo Apps Script:**

```javascript
// ============================================================
// 🔥 GOOGLE APPS SCRIPT - DATABASE GAME PYTHON THCS
// 🔗 Kết nối: HTML Game ↔ Google Sheet
// ============================================================

// === CẤU HÌNH ===
const SHEET_NAMES = {
  CAU_HOI: 'Cau_Hoi',
  HOC_SINH: 'Hoc_Sinh',
  LICH_SU_DIEM: 'Lich_Su_Diem',
  CAI_DAT: 'Cai_Dat'
};

const MAX_SCORES = 100; // Giữ tối đa 100 lượt chơi
const MAX_STUDENTS = 50;
const QUESTION_COLUMNS = ['ID', 'Câu_Hỏi', 'Mã_Code', 'Đáp_A', 'Đáp_B', 'Đáp_C', 'Đáp_D', 'Đáp_Đúng', 'Hình_Anh', 'URL_Emoji', 'Lời_Giải_Thích', 'Tạo_Vào', 'Sửa_Lần_Cuối'];

// ============================================================
// 🚀 ENDPOINT CHÍNH - Xử lý mọi request từ game
// ============================================================

/**
 * Hàm xử lý GET request
 * Trả về trạng thái hệ thống
 */
function doGet(e) {
  const param = (e && e.parameter) ? e.parameter : {};
  const action = param.action || 'status';
  
  try {
    switch (action) {
      case 'status':
        return response({ success: true, message: 'Google Sheet Game API đang hoạt động ✅', timestamp: new Date().toISOString() });
      
      case 'get_questions':
        return response(getAllQuestions());
      
      case 'get_students':
        return response(getAllStudents());
      
      case 'get_scores':
        return response(getAllScores());
      
      case 'get_settings':
        return response(getAllSettings());
      
      default:
        return response({ success: false, error: 'Action không hợp lệ', actions: ['add_score', 'update_question', 'add_student', 'get_questions', 'get_settings'] });
    }
  } catch (err) {
    return response({ success: false, error: err.message });
  }
}

/**
 * Hàm xử lý POST request
 * Tiếp nhận dữ liệu từ game gửi lên
 */
function doPost(e) {
  try {
    let data = {};
    
    // Parse JSON từ body
    if (e.postData && e.postData.contents) {
      data = JSON.parse(e.postData.contents);
    }
    
    const action = data.action || '';
    
    switch (action) {
      // ========== ĐIỂM SỐ ==========
      case 'add_score':
        return response(addScore(data));
      
      case 'update_scores':
        return response(updateScoresBatch(data.scores));
      
      // ========== CÂU HỎI ==========
      case 'add_question':
        return response(addQuestion(data.question));
      
      case 'update_question':
        return response(updateQuestion(data.id, data.question));
      
      case 'delete_question':
        return response(deleteQuestion(data.id));
      
      case 'sync_questions':
        return response(syncQuestions(data.questions));
      
      // ========== HỌC SINH ==========
      case 'add_student':
        return response(addStudent(data.student));
      
      case 'update_student':
        return response(updateStudent(data.id, data.student));
      
      case 'delete_student':
        return response(deleteStudent(data.id));
      
      case 'update_student_score':
        return response(updateStudentScore(data.name, data.avatar, data.score, data.stars, data.combo, data.time));
      
      // ========== CÀI ĐẶT ==========
      case 'update_setting':
        return response(updateSetting(data.key, data.value));
      
      // ========== SYNC TRỌN VẸN ==========
      case 'full_sync':
        return response(fullSync(data));
      
      default:
        return response({ success: false, error: 'Action không hợp lệ', valid_actions: Object.keys(ACTION_MAP) });
    }
  } catch (err) {
    return response({ success: false, error: err.message, stack: err.stack });
  }
}

// Bản đồ action → function
const ACTION_MAP = {
  add_score: addScore,
  update_scores: updateScoresBatch,
  add_question: addQuestion,
  update_question: updateQuestion,
  delete_question: deleteQuestion,
  sync_questions: syncQuestions,
  add_student: addStudent,
  update_student: updateStudent,
  delete_student: deleteStudent,
  update_student_score: updateStudentScore,
  update_setting: updateSetting,
  full_sync: fullSync
};

// ============================================================
// 💾 HÀM CRUD - CÂU HỎI (Questions)
// ============================================================

function getAllQuestions() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_NAMES.CAU_HOI);
  const data = sheet.getDataRange().getValues();
  const headers = data[0];
  const questions = [];
  
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] && String(data[i][0]).trim()) {
      questions.push(buildQuestionObject(headers, data[i]));
    }
  }
  
  return { success: true, count: questions.length, questions: questions.reverse() };
}

function addQuestion(q) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_NAMES.CAU_HOI, QUESTION_COLUMNS);
  
  const now = new Date().toISOString();
  const id = q.id || Date.now();
  
  const row = [
    id,
    q.question || '',
    q.code || '',
    q.options?.[0] || '',
    q.options?.[1] || '',
    q.options?.[2] || '',
    q.options?.[3] || '',
    q.correct != null ? q.correct : 0,
    q.image || '',
    q.emoji || '🐍',
    q.explanation || '',
    now,
    now
  ];
  
  sheet.appendRow(row);
  return { success: true, message: 'Đã thêm câu hỏi', id: id };
}

function updateQuestion(id, q) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_NAMES.CAU_HOI, QUESTION_COLUMNS);
  const data = sheet.getDataRange().getValues();
  const headers = data[0];
  
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(id)) {
      const now = new Date().toISOString();
      sheet.getRange(i + 1, 2).setValue(q.question || '');
      sheet.getRange(i + 1, 3).setValue(q.code || '');
      if (q.options) {
        sheet.getRange(i + 1, 4).setValue(q.options[0] || '');
        sheet.getRange(i + 1, 5).setValue(q.options[1] || '');
        sheet.getRange(i + 1, 6).setValue(q.options[2] || '');
        sheet.getRange(i + 1, 7).setValue(q.options[3] || '');
      }
      sheet.getRange(i + 1, 8).setValue(q.correct != null ? q.correct : 0);
      sheet.getRange(i + 1, 9).setValue(q.image || '');
      sheet.getRange(i + 1, 10).setValue(q.emoji || '🐍');
      sheet.getRange(i + 1, 11).setValue(q.explanation || '');
      sheet.getRange(i + 1, 13).setValue(now);
      return { success: true, message: 'Đã cập nhật câu hỏi', id: id };
    }
  }
  
  return { success: false, error: 'Không tìm thấy câu hỏi với ID: ' + id };
}

function deleteQuestion(id) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_NAMES.CAU_HOI, QUESTION_COLUMNS);
  const data = sheet.getDataRange().getValues();
  
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(id)) {
      sheet.deleteRow(i + 1);
      return { success: true, message: 'Đã xóa câu hỏi', id: id };
    }
  }
  
  return { success: false, error: 'Không tìm thấy câu hỏi' };
}

function syncQuestions(questions) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_NAMES.CAU_HOI, QUESTION_COLUMNS);
  
  // Xóa dữ liệu cũ (giữ header)
  if (sheet.getLastRow() > 1) {
    sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).clearContent();
  }
  
  let added = 0;
  questions.forEach(q => {
    const now = new Date().toISOString();
    sheet.appendRow([
      q.id || Date.now() + Math.random(),
      q.question || '',
      q.code || '',
      q.options?.[0] || '',
      q.options?.[1] || '',
      q.options?.[2] || '',
      q.options?.[3] || '',
      q.correct != null ? q.correct : 0,
      q.image || '',
      q.emoji || '🐍',
      q.explanation || '',
      now,
      now
    ]);
    added++;
  });
  
  return { success: true, message: `Đã đồng bộ ${added} câu hỏi`, count: added };
}

// ============================================================
// 👨‍👩‍👧 HÀM CRUD - HỌC SINH (Students)
// ============================================================

const STUDENT_COLUMNS = ['ID', 'Tên', 'Avatar', 'Điểm_Trung_Bình', 'Sao', 'Tổng_Combo', 'Thời_Gian_Trung_Bình', 'Tham_Gia_Lần_Ngàу', 'Cập_Nhật_Cuối'];

function getAllStudents() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_NAMES.HOC_SINH, STUDENT_COLUMNS);
  const data = sheet.getDataRange().getValues();
  const headers = data[0];
  const students = [];
  
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] && String(data[i][0]).trim()) {
      students.push(buildStudentObject(headers, data[i]));
    }
  }
  
  return { success: true, count: students.length, students: students };
}

function addStudent(s) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_NAMES.HOC_SINH, STUDENT_COLUMNS);
  
  if (sheet.getLastRow() >= MAX_STUDENTS + 1) {
    return { success: false, error: `Đã đạt giới hạn ${MAX_STUDENTS} học sinh` };
  }
  
  const now = new Date().toISOString();
  const id = s.id || 'STU_' + Date.now();
  
  sheet.appendRow([
    id,
    s.name || 'Học sinh mới',
    s.avatar || '🧑‍💻',
    0, 0, 0, '0m 0s', 0, now
  ]);
  
  return { success: true, message: 'Đã thêm học sinh', id: id, name: s.name };
}

function updateStudent(id, s) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_NAMES.HOC_SINH, STUDENT_COLUMNS);
  const data = sheet.getDataRange().getValues();
  
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(id)) {
      const now = new Date().toISOString();
      if (s.name) sheet.getRange(i + 1, 2).setValue(s.name);
      if (s.avatar) sheet.getRange(i + 1, 3).setValue(s.avatar);
      sheet.getRange(i + 1, 9).setValue(now);
      return { success: true, message: 'Đã cập nhật học sinh', id: id };
    }
  }
  
  return { success: false, error: 'Không tìm thấy học sinh' };
}

function deleteStudent(id) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_NAMES.HOC_SINH, STUDENT_COLUMNS);
  const data = sheet.getDataRange().getValues();
  
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(id)) {
      sheet.deleteRow(i + 1);
      return { success: true, message: 'Đã xóa học sinh', id: id };
    }
  }
  
  return { success: false, error: 'Không tìm thấy học sinh' };
}

function updateStudentScore(name, avatar, score, stars, combo, time) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_NAMES.HOC_SINH, STUDENT_COLUMNS);
  const data = sheet.getDataRange().getValues();
  
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][1]).toLowerCase() === name.toLowerCase()) {
      const now = new Date().toISOString();
      sheet.getRange(i + 1, 4).setValue(score);
      sheet.getRange(i + 1, 5).setValue(stars);
      sheet.getRange(i + 1, 6).setValue(combo);
      sheet.getRange(i + 1, 7).setValue(time || '0m 0s');
      sheet.getRange(i + 1, 8).setValue((data[i][7] || 0) + 1);
      sheet.getRange(i + 1, 9).setValue(now);
      return { success: true, message: `Đã cập nhật điểm cho ${name}`, score: score, stars: stars };
    }
  }
  
  // Nếu không tìm thấy, thêm mới
  const newId = 'STU_' + Date.now();
  const now = new Date().toISOString();
  sheet.appendRow([newId, name, avatar || '🧑‍💻', score || 0, stars || 0, combo || 0, time || '0m 0s', 1, now]);
  return { success: true, message: `Đã thêm học sinh mới ${name}`, id: newId };
}

// ============================================================
// 🏆 HÀM CRUD - LỊCH SỬ ĐIỂM (Scores)
// ============================================================

const SCORE_COLUMNS = ['ID', 'Học_Sinh', 'Avatar', 'Sao', 'Combo', 'Điểm', 'Số_Câu_Đúng', 'Thời_Gian', 'Khởi_Đầu', 'Kết_Thúу'];

function getAllScores() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_NAMES.LICH_SU_DIEM, SCORE_COLUMNS);
  const data = sheet.getDataRange().getValues();
  const headers = data[0];
  const scores = [];
  
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] && String(data[i][0]).trim()) {
      scores.push(buildScoreObject(headers, data[i]));
    }
  }
  
  return { success: true, count: scores.length, scores: scores.reverse().slice(0, MAX_SCORES) };
}

function addScore(data) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_NAMES.LICH_SU_DIEM, SCORE_COLUMNS);
  
  const now = new Date();
  const id = data.id || 'SCR_' + Date.now();
  const duration = data.duration || calculateDuration(data.startTime, data.endTime);
  
  sheet.appendRow([
    id,
    data.studentName || 'Ẩn danh',
    data.studentAvatar || '👤',
    data.stars || 0,
    data.combo || 0,
    data.score || 0,
    data.totalQuestions || 5,
    duration,
    data.startTime || now.toISOString(),
    data.endTime || now.toISOString()
  ]);
  
  // Cập nhật bảng xếp hạng học sinh
  updateStudentScore(data.studentName, data.studentAvatar, data.score, data.stars, data.combo, duration);
  
  return { success: true, message: 'Đã lưu điểm số', id: id, stars: data.stars };
}

function updateScoresBatch(scores) {
  if (!scores || !Array.isArray(scores)) {
    return { success: false, error: 'Dữ liệu scores không hợp lệ' };
  }
  
  let added = 0;
  scores.forEach(s => {
    const result = addScore(s);
    if (result.success) added++;
  });
  
  return { success: true, message: `Đã thêm ${added}/${scores.length} điểm`, added: added };
}

// ============================================================
// ⚙️ HÀM CRUD - CÀI ĐẶT (Settings)
// ============================================================

const SETTINGS_COLUMNS = ['Key', 'Value', 'Description'];

function getAllSettings() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_NAMES.CAI_DAT, SETTINGS_COLUMNS);
  const data = sheet.getDataRange().getValues();
  const settings = {};
  
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] && String(data[i][0]).trim()) {
      settings[String(data[i][0]).trim()] = data[i][1];
    }
  }
  
  return { success: true, settings: settings };
}

function updateSetting(key, value) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_NAMES.CAI_DAT, SETTINGS_COLUMNS);
  const data = sheet.getDataRange().getValues();
  
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]).trim() === key) {
      sheet.getRange(i + 1, 2).setValue(value);
      return { success: true, message: `Đã cập nhật ${key}`, key: key, value: value };
    }
  }
  
  // Nếu không có, thêm mới
  sheet.appendRow([key, value, 'Custom setting']);
  return { success: true, message: `Đã thêm setting mới ${key}`, key: key, value: value };
}

// ============================================================
// 🔄 HÀM SYNC TRỌN VẸN
// ============================================================

function fullSync(data) {
  const results = {
    questions: null,
    scores: null,
    students: null,
    settings: null
  };
  
  if (data.questions) results.questions = syncQuestions(data.questions);
  if (data.scores) results.scores = updateScoresBatch(data.scores);
  if (data.students) results.students = syncStudents(data.students);
  if (data.settings) results.settings = syncSettings(data.settings);
  
  return { success: true, message: 'Đồng bộ hoàn tất', results: results };
}

function syncStudents(students) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_NAMES.HOC_SINH, STUDENT_COLUMNS);
  
  if (sheet.getLastRow() > 1) {
    sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).clearContent();
  }
  
  let added = 0;
  students.forEach(s => {
    const now = new Date().toISOString();
    sheet.appendRow([
      s.id || 'STU_' + Date.now(),
      s.name || 'Học sinh',
      s.avatar || '🧑‍💻',
      s.score || 0,
      s.stars || 0,
      s.combo || 0,
      s.time || '0m 0s',
      1,
      now
    ]);
    added++;
  });
  
  return { success: true, added: added };
}

function syncSettings(settings) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_NAMES.CAI_DAT, SETTINGS_COLUMNS);
  
  if (sheet.getLastRow() > 1) {
    sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).clearContent();
  }
  
  let added = 0;
  for (const [key, value] of Object.entries(settings)) {
    sheet.appendRow([key, value, 'Synced from game']);
    added++;
  }
  
  return { success: true, added: added };
}

// ============================================================
// 🔧 HÀM HỖ TRỢ (Helpers)
// ============================================================

function getOrCreateSheet(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
    // Format header row
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#0284C7').setFontColor('white');
  }
  
  return sheet;
}

function buildQuestionObject(headers, row) {
  const obj = {};
  headers.forEach((h, i) => {
    obj[h] = row[i];
  });
  obj.options = [obj['Đáp_A'], obj['Đáp_B'], obj['Đáp_C'], obj['Đáp_D']];
  return obj;
}

function buildStudentObject(headers, row) {
  const obj = {};
  headers.forEach((h, i) => {
    obj[h] = row[i];
  });
  return obj;
}

function buildScoreObject(headers, row) {
  const obj = {};
  headers.forEach((h, i) => {
    obj[h] = row[i];
  });
  return obj;
}

function calculateDuration(startTime, endTime) {
  if (!startTime || !endTime) return '0m 0s';
  const start = new Date(startTime);
  const end = new Date(endTime);
  const totalSeconds = Math.floor((end - start) / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}m ${seconds}s`;
}

function response(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

// ============================================================
// ⏰ KỊCH BẢN TỰ ĐỘNG (Time-driven Triggers)
// ============================================================

/**
 * Chạy mỗi ngày để dọn dẹp điểm cũ (giữ lại 100 điểm mới nhất)
 */
function dailyCleanup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_NAMES.LICH_SU_DIEM);
  
  if (!sheet || sheet.getLastRow() <= 1) return;
  
  const maxRows = MAX_SCORES;
  const currentRows = sheet.getLastRow() - 1;
  
  if (currentRows > maxRows) {
    sheet.deleteRows(2, currentRows - maxRows);
    console.log(`Đã xóa ${currentRows - maxRows} dòng điểm cũ`);
  }
}

/**
 * Chạy mỗi giờ để kiểm tra kết nối
 */
function healthCheck() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const questionCount = ss.getSheetByName(SHEET_NAMES.CAU_HOI)?.getLastRow() || 0;
  const studentCount = ss.getSheetByName(SHEET_NAMES.HOC_SINH)?.getLastRow() || 0;
  const scoreCount = ss.getSheetByName(SHEET_NAMES.LICH_SU_DIEM)?.getLastRow() || 0;
  
  console.log(`Health Check: ${questionCount} câu hỏi, ${studentCount} học sinh, ${scoreCount} điểm`);
}

// ============================================================
// 🧪 HÀM TEST (Dùng để kiểm thử)
// ============================================================

function testSetup() {
  // Tạo dữ liệu mẫu
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  
  // Thêm câu hỏi mẫu
  syncQuestions([
    {
      id: 1,
      question: "Trong ngôn ngữ Python, hàm nào dùng để xuất thông tin ra màn hình?",
      code: "print(\"Hello World\")",
      options: ["print()", "input()", "sum()", "len()"],
      correct: 0,
      explanation: "Hàm print() được sử dụng để in thông tin ra màn hình console.",
      emoji: "🖥️"
    },
    {
      id: 2,
      question: "Cấu trúc rẽ nhánh trong lập trình được biểu diễn bằng từ khóa nào?",
      code: "if diem >= 5:\n    print(\"Đỗ\")",
      options: ["if - else", "for - while", "def - return", "class - object"],
      correct: 0,
      explanation: "Cấu trúc if-else cho phép chương trình rẽ nhánh dựa trên điều kiện.",
      emoji: "🔀"
    },
    {
      id: 3,
      question: "Vòng lặp 'for i in range(5):' sẽ lặp lại bao nhiêu lần?",
      code: "for i in range(5):\n    print(i)",
      options: ["4 lần", "5 lần (0-4)", "6 lần", "Không giới hạn"],
      correct: 1,
      explanation: "range(5) tạo dãy 0,1,2,3,4 - tổng cộng 5 lần lặp.",
      emoji: "🔄"
    },
    {
      id: 4,
      question: "Trong Python, dấu nào dùng để gán giá trị cho một biến?",
      code: "x = 10\nprint(x)",
      options: ["== (bằng)", ": (hai chấm)", "= (dấu bằng)", "-> (mũi tên)"],
      correct: 2,
      explanation: "Dấu = gán giá trị vào biến. Dấu == dùng để so sánh.",
      emoji: "✏️"
    },
    {
      id: 5,
      question: "Thuật toán tìm kiếm nhị phân yêu cầu dãy số đầu vào phải thế nào?",
      code: "day_so = [1, 3, 5, 7, 9, 11]",
      options: ["Ngẫu nhiên", "Đã được sắp xếp", "Chỉ có số chẵn", "Không yêu cầu"],
      correct: 1,
      explanation: "Tìm kiếm nhị phân yêu cầu dãy đã sắp xếp để chia đôi hiệu quả.",
      emoji: "🔍"
    }
  ]);
  
  // Thêm học sinh mẫu
  syncStudents([
    { name: "Nguyễn Văn A", avatar: "🧑‍💻", score: 5, stars: 3, combo: 5, time: "2m 30s" },
    { name: "Trần Thị B", avatar: "👩‍🎓", score: 4, stars: 2, combo: 3, time: "3m 15s" },
    { name: "Lê Minh C", avatar: "🤖", score: 3, stars: 2, combo: 2, time: "4m 00s" }
  ]);
  
  // Thêm cài đặt
  syncSettings({
    "game_name": "Thuật Toán & Lập Trình Python",
    "time_limit": "30",
    "voice_enabled": "true",
    "question_count": "5",
    "version": "1.0.0",
    "max_players": "50"
  });
  
  return { success: true, message: 'Đã tạo dữ liệu mẫu đầy đủ!' };
}

/**
 * Test endpoint - gọi từ browser
 */
function testEndpoint() {
  const testResults = {
    questions: getAllQuestions(),
    students: getAllStudents(),
    scores: getAllScores(),
    settings: getAllSettings()
  };
  return testResults;
}
```

---

## 🚀 BƯỚC 3: Deploy (Triển khai) Web App

### 3.1 Mở Deployment Dialog

1. Trong Apps Script editor
2. Click nút **▶️ Deploy** (phía trên bên phải)
3. Chọn **New deployment**

### 3.2 Cấu hình Deployment

| Thiết lập | Giá trị |
|-----------|---------|
| **Type** | Chọn **Web app** |
| **Description** | `Game Python API v1` |
| **Execute as** | **Me** (tài khoản của bạn) |
| **Who has access** | **Anyone** ⬅️ QUAN TRỌNG |

### 3.3 Lấy URL Web App

1. Click **Deploy**
2. Copy **Web app URL** có dạng:
   ```
   https://script.google.com/macros/s/AKfycbx.../exec
   ```
3. **⚠️ Lưu URL này lại** - bạn sẽ dán vào game!

---

## 🔗 BƯỚC 4: Dán URL Vào Game

### Cách 1: Qua giao diện game (Khuyến nghị)

1. Mở game: `games/55_thcs_tin_hoc_python/game_01_Bat_dau.html`
2. Click nút **⚙️** (Quản trị) trên HUD
3. Chuyển sang tab **🌐 Google Sheet**
4. Dán URL vào ô: `https://script.google.com/macros/s/.../exec`
5. Click **📤 Đẩy Lên Sheet** hoặc **📥 Tải Từ Sheet**

### Cách 2: Sửa trực tiếp file HTML

Mở `game_01_Bat_dau.html` và tìm dòng:
```javascript
this.googleScriptUrl = '';
```
Thay thành:
```javascript
this.googleScriptUrl = 'https://script.google.com/macros/s/YOUR_DEPLOY_ID/exec';
```

---

## ⏰ BƯỚC 5: Cài Đặt Time-driven Triggers (Tùy chọn)

Để tự động dọn dẹp điểm cũ và kiểm tra sức khỏe:

1. Trong Apps Script editor, click **⏰ Triggers** (menu bên trái)
2. Click **+ Add Trigger**
3. Cấu hình:
   - **Choose which function to run**: `dailyCleanup`
   - **Deployment**: Head
   - **Event source**: Time-driven
   - **Type of action**: Day timer → **Midnight to 1am**
4. Click **Save**

Lặp lại cho hàm `healthCheck`:
- **Type of action**: Hour timer → **Every hour**

---

## ✅ KIỂM TRA KẾT NỐI

### Test 1: Gọi GET request
Mở browser, truy cập:
```
https://script.google.com/macros/s/YOUR_ID/exec?action=status
```
Phải hiện: `{"success":true,"message":"Google Sheet Game API đang hoạt động ✅"}`

### Test 2: Lấy dữ liệu mẫu
```
https://script.google.com/macros/s/YOUR_ID/exec?action=get_questions
```
Phải hiện danh sách 5 câu hỏi.

### Test 3: Gửi điểm từ game
1. Mở game → Chơi 1 lượt
2. Hoàn thành → Điểm tự động lưu
3. Quay lại Sheet → Tab `Lich_Su_Diem` sẽ có dữ liệu mới!

---

## 🛡️ BẢO MẬT & GIỚI HẠN

- **Không giới hạn** số lần gọi API
- **Rate limit**: Google giới hạn ~1 request/giây cho free tier
- **Data size**: Giới hạn ~50MB cho spreadsheet
- **Thời gian thực thi**: Tối đa 6 phút/script

---

## 🔧 PHƯƠNG ÁN DỰ PHÒNG (Offline Fallback)

Game vẫn hoạt động hoàn toàn offline! Dữ liệu được lưu tại:
- **LocalStorage**: Trình duyệt cá nhân
- **JSON Export**: Tab 💾 Sao lưu → Xuất file JSON
- **USB Transfer**: Tab 💾 Sao lưu → Tải HTML (standalone)

---

## 📞 HỖ TRỢ

Nếu gặp lỗi:
1. Kiểm tra Console browser (F12)
2. Kiểm tra tab **Execution log** trong Apps Script
3. Đảm bảo **Who has access = Anyone** khi deploy
4. Thử chạy `testSetup()` trong Apps Script để tạo dữ liệu mẫu