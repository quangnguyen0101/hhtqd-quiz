#!/usr/bin/env node
/**
 * Kiểm tra toàn bộ dữ liệu quiz trong assets/data:
 *  - chapters.json, blueprint.json, questions/chXX.json, handbook/chXX.json
 *  - Mọi câu hỏi phải gắn nhãn LO hợp lệ và mỗi ô của ma trận đề phải có đủ câu hỏi dự phòng.
 *
 * Cách dùng: node scripts/validate-data.mjs
 */
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];
const warnings = [];
const err = (msg) => errors.push(msg);
const warn = (msg) => warnings.push(msg);

// Từ ngữ tuyệt đối thường khiến phương án nhiễu dễ bị loại bằng mẹo (không phải kiến thức).
const ABSOLUTE_RE = /(^|[\s(])(luôn|tất cả|mọi|không bao giờ|duy nhất|chắc chắn|hoàn toàn|mãi mãi|không thể|bắt buộc|tuyệt đối|bất kỳ)(?=$|[\s).,;:!?])/iu;
const ONLY_RE = /(^|[\s(])chỉ(?=$|[\s).,;:!?])/iu;
const ALL_NONE_RE = /(tất cả (các )?đáp án trên|không có đáp án nào đúng|tất cả đều đúng|tất cả đều sai|cả [a-d] và [a-d])/iu;

function findAbsolute(text) {
  const direct = text.match(ABSOLUTE_RE);
  if (direct) return direct[2];
  const cleaned = text.replace(/địa chỉ/giu, '').replace(/chỉ số/giu, '');
  const only = cleaned.match(ONLY_RE);
  return only ? only[2] : null;
}

function optionLengthWarning(q) {
  if (q.type !== 'single' || !Array.isArray(q.options) || !Number.isInteger(q.answer)) return null;
  const lengths = q.options.map((o) => String(o).length);
  const correct = lengths[q.answer];
  if (correct == null) return null;
  const others = lengths.filter((_, i) => i !== q.answer);
  if (!others.length) return null;
  const avgOther = others.reduce((a, b) => a + b, 0) / others.length;
  const ratio = avgOther ? correct / avgOther : 1;
  if (ratio >= 1.35) return `đáp án đúng dài hơn trung bình các phương án nhiễu ${ratio.toFixed(2)}× — dễ lộ đáp án`;
  if (ratio <= 0.72) return `đáp án đúng ngắn hơn trung bình các phương án nhiễu ${(1 / ratio).toFixed(2)}× — dễ lộ đáp án`;
  const maxLen = Math.max(...lengths);
  const minLen = Math.max(1, Math.min(...lengths));
  if (maxLen / minLen > 2.1) return `độ dài các phương án chênh lệch quá lớn (${minLen}–${maxLen} ký tự) — nên cân đều`;
  return null;
}

function readJson(relPath) {
  const abs = resolve(ROOT, relPath);
  if (!existsSync(abs)) {
    err(`Không tìm thấy file: ${relPath}`);
    return null;
  }
  try {
    return JSON.parse(readFileSync(abs, 'utf8'));
  } catch (e) {
    err(`JSON không hợp lệ ở ${relPath}: ${e.message}`);
    return null;
  }
}

// ---------------------------------------------------------------------------
// Blueprint (ma trận đề thi cuối kỳ)
// ---------------------------------------------------------------------------
const blueprint = readJson('assets/data/blueprint.json');
const blueprintItems = new Map(); // code -> item
let blueprintTotal = 0;
let blueprintDuration = 0;

if (blueprint) {
  if (!Number.isInteger(blueprint.totalQuestions) || blueprint.totalQuestions <= 0) err('blueprint.json: totalQuestions không hợp lệ.');
  if (!Number.isInteger(blueprint.durationMin) || blueprint.durationMin <= 0) err('blueprint.json: durationMin không hợp lệ.');
  blueprintTotal = blueprint.totalQuestions;
  blueprintDuration = blueprint.durationMin;

  for (const group of blueprint.groups || []) {
    let groupSum = 0;
    for (const item of group.items || []) {
      if (blueprintItems.has(item.code)) err(`blueprint.json: mã LO bị trùng "${item.code}".`);
      blueprintItems.set(item.code, item);
      if (!Number.isInteger(item.count) || item.count < 0) err(`blueprint.json: ${item.code} có count không hợp lệ.`);
      groupSum += item.count || 0;
    }
    if (groupSum !== group.count) err(`blueprint.json: nhóm ${group.code} ghi ${group.count} câu nhưng tổng các mục là ${groupSum}.`);
  }
  const sumAll = [...blueprintItems.values()].reduce((a, it) => a + (it.count || 0), 0);
  if (sumAll !== blueprintTotal) err(`blueprint.json: tổng các mục (${sumAll}) khác totalQuestions (${blueprintTotal}).`);
}

// ---------------------------------------------------------------------------
// Chapters + questions + handbook
// ---------------------------------------------------------------------------
const manifest = readJson('assets/data/chapters.json');
if (!manifest) process.exit(report());

if (!Array.isArray(manifest.chapters) || manifest.chapters.length === 0) {
  err('chapters.json: "chapters" phải là mảng không rỗng.');
}

const ids = new Set();
const allQuestionIds = new Set();
const bankByLo = new Map();
const bankByChapter = new Map();
const typeCount = { single: 0, multi: 0 };
const difficultyCount = { easy: 0, medium: 0, hard: 0 };
const answerPositions = [0, 0, 0, 0, 0];
let availableChapters = 0;

for (const ch of manifest.chapters ?? []) {
  const label = `Chương ${ch.id}`;
  if (!Number.isInteger(ch.id)) err(`${label}: "id" phải là số nguyên.`);
  if (ids.has(ch.id)) err(`${label}: id bị trùng.`);
  ids.add(ch.id);

  for (const key of ['number', 'slug', 'title', 'fullTitle', 'description', 'status', 'pdf']) {
    if (typeof ch[key] !== 'string' || !ch[key].trim()) err(`${label}: thiếu trường "${key}".`);
  }
  if (!['available', 'planned'].includes(ch.status)) {
    err(`${label}: "status" phải là "available" hoặc "planned".`);
  }
  if (ch.pdf && !existsSync(resolve(ROOT, ch.pdf))) err(`${label}: không tìm thấy PDF ${ch.pdf}`);

  if (ch.status === 'planned') {
    if (ch.questionsFile || ch.handbookFile) {
      warn(`${label}: đang ở trạng thái "planned" nhưng vẫn khai báo questionsFile/handbookFile.`);
    }
    continue;
  }

  availableChapters += 1;
  const qFile = readJson(ch.questionsFile);
  const hFile = readJson(ch.handbookFile);

  if (qFile) {
    if (qFile.chapter !== ch.id) err(`${label}: questions.chapter (${qFile.chapter}) khác id chương (${ch.id}).`);
    if (!Array.isArray(qFile.questions) || qFile.questions.length === 0) {
      err(`${label}: danh sách câu hỏi rỗng.`);
    }

    const prompts = new Map();
    const chapterDifficulties = { easy: 0, medium: 0, hard: 0 };
    const chapterTypes = { single: 0, multi: 0 };
    const chapterLos = new Map();

    for (const [i, q] of (qFile.questions ?? []).entries()) {
      const at = `${label} · câu #${i + 1} (${q.id ?? 'không có id'})`;
      if (typeof q.id !== 'string' || !/^c\d{2}-\d{2,}$/.test(q.id)) err(`${at}: id phải có dạng c01-01.`);
      if (allQuestionIds.has(q.id)) err(`${at}: id câu hỏi bị trùng toàn cục.`);
      allQuestionIds.add(q.id);

      if (!q.id?.startsWith(`c${String(ch.id).padStart(2, '0')}-`)) {
        warn(`${at}: tiền tố id không khớp chương ${ch.id}.`);
      }
      if (typeof q.topic !== 'string' || !q.topic.trim()) err(`${at}: thiếu "topic".`);
      if (!['easy', 'medium', 'hard'].includes(q.difficulty)) err(`${at}: "difficulty" không hợp lệ.`);
      if (!['single', 'multi'].includes(q.type)) err(`${at}: "type" phải là "single" hoặc "multi".`);

      // ---- Kiểm tra gắn nhãn LO theo blueprint ----
      if (typeof q.lo !== 'string' || !q.lo.trim()) {
        err(`${at}: thiếu nhãn "lo" (mã LO trong blueprint.json).`);
      } else {
        const item = blueprintItems.get(q.lo);
        if (!item) {
          err(`${at}: mã LO "${q.lo}" không tồn tại trong blueprint.json.`);
        } else {
          if (item.assessed === false || (item.count || 0) === 0) warn(`${at}: gắn vào LO "${q.lo}" vốn không được kiểm tra trên đề (count = 0).`);
          if (Array.isArray(item.chapters) && item.chapters.length && !item.chapters.includes(ch.id)) {
            warn(`${at}: LO "${q.lo}" thuộc chương ${item.chapters.join(', ')} nhưng câu hỏi nằm ở chương ${ch.id}.`);
          }
          bankByLo.set(q.lo, (bankByLo.get(q.lo) || 0) + 1);
          chapterLos.set(q.lo, (chapterLos.get(q.lo) || 0) + 1);
        }
      }

      if (typeof q.prompt !== 'string' || q.prompt.trim().length < 12) err(`${at}: prompt quá ngắn.`);
      if (prompts.has(q.prompt)) err(`${at}: prompt trùng với ${prompts.get(q.prompt)}.`);
      prompts.set(q.prompt, q.id);

      if (!Array.isArray(q.options) || q.options.length < 2 || q.options.length > 5) {
        err(`${at}: cần từ 2 đến 5 lựa chọn.`);
        continue;
      }
      if (q.options.some((o) => typeof o !== 'string' || !o.trim())) err(`${at}: có lựa chọn rỗng.`);
      if (new Set(q.options).size !== q.options.length) err(`${at}: có lựa chọn bị trùng.`);
      if (typeof q.explanation !== 'string' || q.explanation.trim().length < 12) err(`${at}: thiếu "explanation".`);

      // Cảnh báo chất lượng phương án theo nguyên tắc viết câu hỏi trắc nghiệm
      for (const opt of q.options) {
        if (typeof opt !== 'string') continue;
        const abs = findAbsolute(opt);
        if (abs) warn(`${at}: phương án chứa từ tuyệt đối "${abs}" — nên diễn đạt trung tính, tránh lộ đáp án.`);
        if (ALL_NONE_RE.test(opt)) warn(`${at}: phương án dạng "tất cả/không có đáp án nào đúng" — nên tránh.`);
      }
      if (ALL_NONE_RE.test(q.prompt)) warn(`${at}: đề bài dạng "tất cả/không có đáp án nào đúng" — nên tránh.`);
      const lenWarn = optionLengthWarning(q);
      if (lenWarn) warn(`${at}: ${lenWarn}.`);

      if (q.type === 'single') {
        if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.options.length) {
          err(`${at}: "answer" phải là chỉ số hợp lệ trong options.`);
        } else {
          answerPositions[q.answer] += 1;
        }
      } else if (q.type === 'multi') {
        if (!Array.isArray(q.answer) || q.answer.length < 2) {
          err(`${at}: câu "multi" cần mảng "answer" có ít nhất 2 đáp án đúng.`);
        } else {
          const uniq = new Set(q.answer);
          if (uniq.size !== q.answer.length) err(`${at}: "answer" bị trùng chỉ số.`);
          for (const a of q.answer) {
            if (!Number.isInteger(a) || a < 0 || a >= q.options.length) err(`${at}: chỉ số đáp án ${a} không hợp lệ.`);
            else answerPositions[a] += 1;
          }
          if (q.answer.length === q.options.length) warn(`${at}: mọi lựa chọn đều đúng.`);
        }
      }
      if (difficultyCount[q.difficulty] != null) { difficultyCount[q.difficulty] += 1; chapterDifficulties[q.difficulty] += 1; }
      if (typeCount[q.type] != null) { typeCount[q.type] += 1; chapterTypes[q.type] += 1; }
    }

    bankByChapter.set(ch.id, (qFile.questions ?? []).length);
    console.log(`\nChương ${ch.id} · ${qFile.questions.length} câu hỏi — độ khó: dễ ${chapterDifficulties.easy} / TB ${chapterDifficulties.medium} / khó ${chapterDifficulties.hard} — single ${chapterTypes.single} / multi ${chapterTypes.multi}`);
    console.log(`  Phân bổ theo LO: ${[...chapterLos.entries()].map(([lo, n]) => `${lo}: ${n}`).join(' | ')}`);
  }

  if (hFile) {
    if (hFile.chapter !== ch.id) err(`${label}: handbook.chapter khác id chương.`);
    if (!Array.isArray(hFile.summary) || hFile.summary.length === 0) err(`${label}: handbook.summary rỗng.`);
    if (!Array.isArray(hFile.quickRules) || hFile.quickRules.length === 0) err(`${label}: handbook.quickRules rỗng.`);
    for (const [i, rule] of (hFile.quickRules ?? []).entries()) {
      if (!rule.title || !Array.isArray(rule.items) || rule.items.length === 0) {
        err(`${label}: quickRules[${i}] thiếu title/items.`);
      }
    }
    if (!Array.isArray(hFile.glossary) || hFile.glossary.length === 0) err(`${label}: handbook.glossary rỗng.`);
    for (const [i, g] of (hFile.glossary ?? []).entries()) {
      if (!g.term || !g.definition) err(`${label}: glossary[${i}] thiếu term/definition.`);
    }
    if (errors.length === 0) {
      console.log(`  Sổ tay: ${hFile.summary.length} ý chính, ${hFile.quickRules.length} nhóm quy tắc, ${hFile.glossary.length} thuật ngữ.`);
    }
  }
}

// ---------------------------------------------------------------------------
// Đối chiếu blueprint với ngân hàng câu hỏi
// ---------------------------------------------------------------------------
if (blueprint && blueprintItems.size) {
  console.log('\n=== Ma trận đề thi cuối kỳ (blueprint.json) ===');
  console.log(`Đề: ${blueprintTotal} câu / ${blueprintDuration} phút — ngân hàng hiện có: ${allQuestionIds.size} câu.`);
  console.log('Mã LO       | Câu trên đề | Ngân hàng | Dự phòng | Chương | Nội dung');
  for (const group of blueprint.groups || []) {
    let groupBank = 0;
    for (const item of group.items || []) {
      const bank = bankByLo.get(item.code) || 0;
      groupBank += bank;
      const CH = (item.chapters || []).join(', ') || '—';
      console.log(
        `${item.code.padEnd(11)} | ${String(item.count).padStart(12)} | ${String(bank).padStart(9)} | ${String(Math.max(0, bank - item.count)).padStart(8)} | ${CH.padEnd(6)} | ${item.short || item.title}`,
      );
      if ((item.count || 0) > 0) {
        if (bank < item.count) err(`blueprint: ${item.code} cần ${item.count} câu trên đề nhưng ngân hàng chỉ có ${bank} câu.`);
        else if (bank < item.count * 1.5) warn(`blueprint: ${item.code} chỉ có ${bank} câu cho ${item.count} câu trên đề (dự phòng < 1.5×).`);
      }
    }
    if (groupBank < group.count) err(`blueprint: nhóm ${group.code} cần ${group.count} câu trên đề nhưng ngân hàng chỉ có ${groupBank} câu trong các LO con.`);
    else if (groupBank < group.count * 1.5) warn(`blueprint: nhóm ${group.code} chỉ có ${groupBank} câu cho ${group.count} câu trên đề.`);
    console.log(`  → ${group.code} (${group.count} câu trên đề): ngân hàng có ${groupBank} câu.`);
  }
}

console.log(`\nTổng: ${availableChapters}/${manifest.chapters.length} chương đã mở · ${allQuestionIds.size} câu hỏi · độ khó: dễ ${difficultyCount.easy} / TB ${difficultyCount.medium} / khó ${difficultyCount.hard} · single ${typeCount.single} / multi ${typeCount.multi}`);
console.log(`Đáp án đúng rơi vào vị trí A/B/C/D/E: ${answerPositions.join(' / ')}`);
const totalSlots = answerPositions.reduce((a, b) => a + b, 0);
const maxShare = Math.max(...answerPositions) / Math.max(1, totalSlots);
if (maxShare > 0.42) warn(`Đáp án đúng tập trung quá nhiều vào một vị trí (${(maxShare * 100).toFixed(0)}%).`);
for (const w of warnings) console.log(`  ⚠ ${w}`);
if (errors.length) {
  console.error(`\n✗ ${errors.length} lỗi dữ liệu:`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log('\n✓ Dữ liệu hợp lệ.');

function report() {
  console.error('Không đọc được dữ liệu.');
  process.exit(1);
}
