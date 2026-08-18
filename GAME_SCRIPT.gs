// ============================================================
// 🔥 GOOGLE APPS SCRIPT - DATABASE GAME PYTHON THCS
// 🔗 Copy toàn bộ code này dán vào Apps Script editor
// ============================================================

const SHEET_NAMES = {
  CAU_HOI: 'Cau_Hoi',
  HOC_SINH: 'Hoc_Sinh',
  LICH_SU_DIEM: 'Lich_Su_Diem',
  CAI_DAT: 'Cai_Dat'
};

const MAX_SCORES = 100;
const MAX_STUDENTS = 50;
const QUESTION_COLUMNS = ['ID','Câu_Hỏi','Mã_Code','Đáp_A','Đáp_B','Đáp_C','Đáp_D','Đáp_Đúng','Hình_Anh','URL_Emoji','Lời_Giải_Thích','Tạo_Vào','Sửa_Lần_Cuối'];
const STUDENT_COLUMNS = ['ID','Tên','Avatar','Điểm_Trung_Bình','Sao','Tổng_Combo','Thời_Gian_Trung_Bình','Tham_Gia_Lần_Ngàу','Cập_Nhật_Cuối'];
const SCORE_COLUMNS = ['ID','Học_Sinh','Avatar','Sao','Combo','Điểm','Số_Câu_Đúng','Thời_Gian','Khởi_Đầu','Kết_Thúу'];
const SETTINGS_COLUMNS = ['Key','Value','Description'];

function doGet(e) {
  const param = (e && e.parameter) ? e.parameter : {};
  const action = param.action || 'status';
  try {
    switch (action) {
      case 'status': return response({ success: true, message: '✅ Game API hoạt động', timestamp: new Date().toISOString() });
      case 'get_questions': return response(getAllQuestions());
      case 'get_students': return response(getAllStudents());
      case 'get_scores': return response(getAllScores());
      case 'get_settings': return response(getAllSettings());
      default: return response({ success: false, error: 'Action không hợp lệ', actions: ['add_score','update_question','add_student','get_questions','get_settings'] });
    }
  } catch (err) { return response({ success: false, error: err.message }); }
}

function doPost(e) {
  try {
    let data = {};
    if (e.postData && e.postData.contents) data = JSON.parse(e.postData.contents);
    const action = data.action || '';
    
    switch (action) {
      case 'add_score': return response(addScore(data));
      case 'update_scores': return response(updateScoresBatch(data.scores));
      case 'add_question': return response(addQuestion(data.question));
      case 'update_question': return response(updateQuestion(data.id, data.question));
      case 'delete_question': return response(deleteQuestion(data.id));
      case 'sync_questions': return response(syncQuestions(data.questions));
      case 'add_student': return response(addStudent(data.student));
      case 'update_student': return response(updateStudent(data.id, data.student));
      case 'delete_student': return response(deleteStudent(data.id));
      case 'update_student_score': return response(updateStudentScore(data.name, data.avatar, data.score, data.stars, data.combo, data.time));
      case 'update_setting': return response(updateSetting(data.key, data.value));
      case 'full_sync': return response(fullSync(data));
      default: return response({ success: false, error: 'Action không hợp lệ', valid_actions: Object.keys(ACTION_MAP) });
    }
  } catch (err) { return response({ success: false, error: err.message, stack: err.stack }); }
}

const ACTION_MAP = {
  add_score: addScore, update_scores: updateScoresBatch,
  add_question: addQuestion, update_question: updateQuestion,
  delete_question: deleteQuestion, sync_questions: syncQuestions,
  add_student: addStudent, update_student: updateStudent,
  delete_student: deleteStudent, update_student_score: updateStudentScore,
  update_setting: updateSetting, full_sync: fullSync
};

// === QUESTIONS CRUD ===
function getAllQuestions() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_NAMES.CAU_HOI, QUESTION_COLUMNS);
  const data = sheet.getDataRange().getValues();
  const headers = data[0];
  const questions = [];
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] && String(data[i][0]).trim()) questions.push(buildQuestionObject(headers, data[i]));
  }
  return { success: true, count: questions.length, questions: questions.reverse() };
}

function addQuestion(q) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_NAMES.CAU_HOI, QUESTION_COLUMNS);
  const now = new Date().toISOString();
  const id = q.id || Date.now();
  sheet.appendRow([id, q.question||'', q.code||'', q.options?.[0]||'', q.options?.[1]||'', q.options?.[2]||'', q.options?.[3]||'', q.correct!=null?q.correct:0, q.image||'', q.emoji||'🐍', q.explanation||'', now, now]);
  return { success: true, message: 'Đã thêm câu hỏi', id: id };
}

function updateQuestion(id, q) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_NAMES.CAU_HOI, QUESTION_COLUMNS);
  const data = sheet.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(id)) {
      const now = new Date().toISOString();
      sheet.getRange(i+1, 2).setValue(q.question||'');
      sheet.getRange(i+1, 3).setValue(q.code||'');
      if (q.options) {
        sheet.getRange(i+1, 4).setValue(q.options[0]||'');
        sheet.getRange(i+1, 5).setValue(q.options[1]||'');
        sheet.getRange(i+1, 6).setValue(q.options[2]||'');
        sheet.getRange(i+1, 7).setValue(q.options[3]||'');
      }
      sheet.getRange(i+1, 8).setValue(q.correct!=null?q.correct:0);
      sheet.getRange(i+1, 9).setValue(q.image||'');
      sheet.getRange(i+1, 10).setValue(q.emoji||'🐍');
      sheet.getRange(i+1, 11).setValue(q.explanation||'');
      sheet.getRange(i+1, 13).setValue(now);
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
    if (String(data[i][0]) === String(id)) { sheet.deleteRow(i+1); return { success: true, message: 'Đã xóa câu hỏi', id: id }; }
  }
  return { success: false, error: 'Không tìm thấy câu hỏi' };
}

function syncQuestions(questions) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_NAMES.CAU_HOI, QUESTION_COLUMNS);
  if (sheet.getLastRow() > 1) sheet.getRange(2, 1, sheet.getLastRow()-1, sheet.getLastColumn()).clearContent();
  let added = 0;
  questions.forEach(q => {
    const now = new Date().toISOString();
    sheet.appendRow([q.id||Date.now()+Math.random(), q.question||'', q.code||'', q.options?.[0]||'', q.options?.[1]||'', q.options?.[2]||'', q.options?.[3]||'', q.correct!=null?q.correct:0, q.image||'', q.emoji||'🐍', q.explanation||'', now, now]);
    added++;
  });
  return { success: true, message: `Đã đồng bộ ${added} câu hỏi`, count: added };
}

// === STUDENTS CRUD ===
function getAllStudents() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_NAMES.HOC_SINH, STUDENT_COLUMNS);
  const data = sheet.getDataRange().getValues();
  const headers = data[0];
  const students = [];
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] && String(data[i][0]).trim()) students.push(buildStudentObject(headers, data[i]));
  }
  return { success: true, count: students.length, students: students };
}

function addStudent(s) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_NAMES.HOC_SINH, STUDENT_COLUMNS);
  if (sheet.getLastRow() >= MAX_STUDENTS + 1) return { success: false, error: `Đã đạt giới hạn ${MAX_STUDENTS} học sinh` };
  const now = new Date().toISOString();
  const id = s.id || 'STU_' + Date.now();
  sheet.appendRow([id, s.name||'Học sinh mới', s.avatar||'🧑‍💻', 0, 0, 0, '0m 0s', 0, now]);
  return { success: true, message: 'Đã thêm học sinh', id: id, name: s.name };
}

function updateStudent(id, s) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_NAMES.HOC_SINH, STUDENT_COLUMNS);
  const data = sheet.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(id)) {
      const now = new Date().toISOString();
      if (s.name) sheet.getRange(i+1, 2).setValue(s.name);
      if (s.avatar) sheet.getRange(i+1, 3).setValue(s.avatar);
      sheet.getRange(i+1, 9).setValue(now);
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
    if (String(data[i][0]) === String(id)) { sheet.deleteRow(i+1); return { success: true, message: 'Đã xóa học sinh', id: id }; }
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
      sheet.getRange(i+1, 4).setValue(score);
      sheet.getRange(i+1, 5).setValue(stars);
      sheet.getRange(i+1, 6).setValue(combo);
      sheet.getRange(i+1, 7).setValue(time||'0m 0s');
      sheet.getRange(i+1, 8).setValue((data[i][7]||0) + 1);
      sheet.getRange(i+1, 9).setValue(now);
      return { success: true, message: `Đã cập nhật điểm cho ${name}`, score: score, stars: stars };
    }
  }
  const newId = 'STU_' + Date.now();
  const now = new Date().toISOString();
  sheet.appendRow([newId, name, avatar||'🧑‍💻', score||0, stars||0, combo||0, time||'0m 0s', 1, now]);
  return { success: true, message: `Đã thêm học sinh mới ${name}`, id: newId };
}

// === SCORES CRUD ===
function getAllScores() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_NAMES.LICH_SU_DIEM, SCORE_COLUMNS);
  const data = sheet.getDataRange().getValues();
  const headers = data[0];
  const scores = [];
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] && String(data[i][0]).trim()) scores.push(buildScoreObject(headers, data[i]));
  }
  return { success: true, count: scores.length, scores: scores.reverse().slice(0, MAX_SCORES) };
}

function addScore(data) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_NAMES.LICH_SU_DIEM, SCORE_COLUMNS);
  const now = new Date();
  const id = data.id || 'SCR_' + Date.now();
  const duration = data.duration || calculateDuration(data.startTime, data.endTime);
  sheet.appendRow([id, data.studentName||'Ẩn danh', data.studentAvatar||'👤', data.stars||0, data.combo||0, data.score||0, data.totalQuestions||5, duration, data.startTime||now.toISOString(), data.endTime||now.toISOString()]);
  updateStudentScore(data.studentName, data.studentAvatar, data.score, data.stars, data.combo, duration);
  return { success: true, message: 'Đã lưu điểm số', id: id, stars: data.stars };
}

function updateScoresBatch(scores) {
  if (!scores || !Array.isArray(scores)) return { success: false, error: 'Dữ liệu scores không hợp lệ' };
  let added = 0;
  scores.forEach(s => { const r = addScore(s); if (r.success) added++; });
  return { success: true, message: `Đã thêm ${added}/${scores.length} điểm`, added: added };
}

// === SETTINGS CRUD ===
function getAllSettings() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_NAMES.CAI_DAT, SETTINGS_COLUMNS);
  const data = sheet.getDataRange().getValues();
  const settings = {};
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] && String(data[i][0]).trim()) settings[String(data[i][0]).trim()] = data[i][1];
  }
  return { success: true, settings: settings };
}

function updateSetting(key, value) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_NAMES.CAI_DAT, SETTINGS_COLUMNS);
  const data = sheet.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]).trim() === key) { sheet.getRange(i+1, 2).setValue(value); return { success: true, message: `Đã cập nhật ${key}`, key: key, value: value }; }
  }
  sheet.appendRow([key, value, 'Custom setting']);
  return { success: true, message: `Đã thêm setting mới ${key}`, key: key, value: value };
}

// === SYNC FUNCTIONS ===
function fullSync(data) {
  const results = { questions: null, scores: null, students: null, settings: null };
  if (data.questions) results.questions = syncQuestions(data.questions);
  if (data.scores) results.scores = updateScoresBatch(data.scores);
  if (data.students) results.students = syncStudents(data.students);
  if (data.settings) results.settings = syncSettings(data.settings);
  return { success: true, message: 'Đồng bộ hoàn tất', results: results };
}

function syncStudents(students) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_NAMES.HOC_SINH, STUDENT_COLUMNS);
  if (sheet.getLastRow() > 1) sheet.getRange(2, 1, sheet.getLastRow()-1, sheet.getLastColumn()).clearContent();
  let added = 0;
  students.forEach(s => {
    const now = new Date().toISOString();
    sheet.appendRow([s.id||'STU_'+Date.now(), s.name||'Học sinh', s.avatar||'🧑‍💻', s.score||0, s.stars||0, s.combo||0, s.time||'0m 0s', 1, now]);
    added++;
  });
  return { success: true, added: added };
}

function syncSettings(settings) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateSheet(ss, SHEET_NAMES.CAI_DAT, SETTINGS_COLUMNS);
  if (sheet.getLastRow() > 1) sheet.getRange(2, 1, sheet.getLastRow()-1, sheet.getLastColumn()).clearContent();
  let added = 0;
  for (const [key, value] of Object.entries(settings)) { sheet.appendRow([key, value, 'Synced from game']); added++; }
  return { success: true, added: added };
}

// === HELPERS ===
function getOrCreateSheet(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#0284C7').setFontColor('white');
  }
  return sheet;
}

function buildQuestionObject(headers, row) { const obj = {}; headers.forEach((h, i) => obj[h] = row[i]); obj.options = [obj['Đáp_A'], obj['Đáp_B'], obj['Đáp_C'], obj['Đáp_D']]; return obj; }
function buildStudentObject(headers, row) { const obj = {}; headers.forEach((h, i) => obj[h] = row[i]); return obj; }
function buildScoreObject(headers, row) { const obj = {}; headers.forEach((h, i) => obj[h] = row[i]); return obj; }
function calculateDuration(startTime, endTime) {
  if (!startTime || !endTime) return '0m 0s';
  const totalSeconds = Math.floor((new Date(endTime) - new Date(startTime)) / 1000);
  return `${Math.floor(totalSeconds/60)}m ${totalSeconds%60}s`;
}
function response(data) { return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON); }

// === TRIGGERS ===
function dailyCleanup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_NAMES.LICH_SU_DIEM);
  if (!sheet || sheet.getLastRow() <= 1) return;
  const currentRows = sheet.getLastRow() - 1;
  if (currentRows > MAX_SCORES) sheet.deleteRows(2, currentRows - MAX_SCORES);
}

function healthCheck() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const questionCount = ss.getSheetByName(SHEET_NAMES.CAU_HOI)?.getLastRow() || 0;
  const studentCount = ss.getSheetByName(SHEET_NAMES.HOC_SINH)?.getLastRow() || 0;
  const scoreCount = ss.getSheetByName(SHEET_NAMES.LICH_SU_DIEM)?.getLastRow() || 0;
  console.log(`Health Check: ${questionCount} câu hỏi, ${studentCount} học sinh, ${scoreCount} điểm`);
}

// === TEST FUNCTIONS ===
function testSetup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  syncQuestions([
    { id: 1, question: "Trong ngôn ngữ Python, hàm nào dùng để xuất thông tin ra màn hình?", code: 'print("Hello World")', options: ["print()", "input()", "sum()", "len()"], correct: 0, explanation: "Hàm print() được sử dụng để in thông tin ra màn hình console.", emoji: "🖥️" },
    { id: 2, question: "Cấu trúc rẽ nhánh trong lập trình được biểu diễn bằng từ khóa nào?", code: 'if diem >= 5:\n    print("Đỗ")', options: ["if - else", "for - while", "def - return", "class - object"], correct: 0, explanation: "Cấu trúc if-else cho phép chương trình rẽ nhánh dựa trên điều kiện.", emoji: "🔀" },
    { id: 3, question: "Vòng lặp 'for i in range(5):' sẽ lặp lại bao nhiêu lần?", code: 'for i in range(5):\n    print(i)', options: ["4 lần", "5 lần (0-4)", "6 lần", "Không giới hạn"], correct: 1, explanation: "range(5) tạo dãy 0,1,2,3,4 - tổng cộng 5 lần lặp.", emoji: "🔄" },
    { id: 4, question: "Trong Python, dấu nào dùng để gán giá trị cho một biến?", code: "x = 10\nprint(x)", options: ["== (bằng)", ": (hai chấm)", "= (dấu bằng)", "-> (mũi tên)"], correct: 2, explanation: "Dấu = gán giá trị vào biến. Dấu == dùng để so sánh.", emoji: "✏️" },
    { id: 5, question: "Thuật toán tìm kiếm nhị phân yêu cầu dãy số đầu vào phải thế nào?", code: "day_so = [1, 3, 5, 7, 9, 11]", options: ["Ngẫu nhiên", "Đã được sắp xếp", "Chỉ có số chẵn", "Không yêu cầu"], correct: 1, explanation: "Tìm kiếm nhị phân yêu cầu dãy đã sắp xếp để chia đôi hiệu quả.", emoji: "🔍" }
  ]);
  syncStudents([
    { name: "Nguyễn Văn A", avatar: "🧑‍💻", score: 5, stars: 3, combo: 5, time: "2m 30s" },
    { name: "Trần Thị B", avatar: "👩‍🎓", score: 4, stars: 2, combo: 3, time: "3m 15s" },
    { name: "Lê Minh C", avatar: "🤖", score: 3, stars: 2, combo: 2, time: "4m 00s" }
  ]);
  syncSettings({ game_name: "Thuật Toán & Lập Trình Python", time_limit: "30", voice_enabled: "true", question_count: "5", version: "1.0.0", max_players: "50" });
  return { success: true, message: 'Đã tạo dữ liệu mẫu đầy đủ!' };
}

function testEndpoint() {
  return {
    questions: getAllQuestions(),
    students: getAllStudents(),
    scores: getAllScores(),
    settings: getAllSettings()
  };
}
