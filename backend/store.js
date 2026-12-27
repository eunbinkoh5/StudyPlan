import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const defaultFile = fileURLToPath(new URL('./data/tasks.json', import.meta.url));
export class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const fields = ['subject', 'title', 'dueDate', 'completed', 'memo'];
function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}
function validate(body, partial = false) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new ApiError(400, 'JSON 객체를 입력해 주세요.');
  if (Object.keys(body).some(key => !fields.includes(key))) throw new ApiError(400, '지원하지 않는 데이터 항목입니다.');
  const result = {};
  for (const key of ['subject', 'title', 'dueDate']) {
    if (partial && !Object.hasOwn(body, key)) continue;
    if (typeof body[key] !== 'string' || !body[key].trim()) throw new ApiError(400, `${{subject:'과목명',title:'과제명',dueDate:'마감일'}[key]}을(를) 입력해 주세요.`);
    const value = body[key].trim();
    if (key === 'dueDate' && !validDate(value)) throw new ApiError(400, '마감일은 유효한 YYYY-MM-DD 날짜여야 합니다.');
    if (key !== 'dueDate' && value.length > 100) throw new ApiError(400, '과목명과 과제명은 100자 이하여야 합니다.');
    result[key] = value;
  }
  if (!partial || Object.hasOwn(body, 'completed')) {
    const value = Object.hasOwn(body, 'completed') ? body.completed : false;
    if (typeof value !== 'boolean') throw new ApiError(400, '완료 상태는 boolean이어야 합니다.');
    result.completed = value;
  }
  if (!partial || Object.hasOwn(body, 'memo')) {
    const value = Object.hasOwn(body, 'memo') ? body.memo : '';
    if (typeof value !== 'string' || value.length > 1000) throw new ApiError(400, '메모는 1000자 이내의 문자열이어야 합니다.');
    result.memo = value.trim();
  }
  if (partial && !Object.keys(result).length) throw new ApiError(400, '변경할 항목이 없습니다.');
  return result;
}
export function createStore(file = process.env.DATA_FILE || defaultFile) {
  const filename = path.resolve(file);
  fs.mkdirSync(path.dirname(filename), { recursive: true });
  if (!fs.existsSync(filename)) fs.writeFileSync(filename, '[]\n', 'utf8');
  function read() {
    let raw, data;
    try { raw = fs.readFileSync(filename, 'utf8'); }
    catch { throw new ApiError(500, '과제 데이터 파일을 읽을 수 없습니다. 파일 및 접근 권한을 확인해 주세요.'); }
    try { data = JSON.parse(raw); }
    catch { throw new ApiError(500, '과제 데이터 파일의 JSON 형식이 손상되었습니다. 원본을 백업한 후 복구해 주세요.'); }
    try {
      if (!Array.isArray(data)) throw new Error();
      const ids = new Set();
      for (const task of data) {
        if (!task || typeof task !== 'object' || Array.isArray(task)) throw new Error();
        const {id, ...body} = task;
        if (typeof id !== 'string' || !id.trim() || ids.has(id) || !fields.every(key => Object.hasOwn(body,key))) throw new Error();
        validate(body);
        ids.add(id);
      }
    } catch { throw new ApiError(500, '저장된 과제 데이터의 형식 또는 식별자가 올바르지 않습니다. 원본을 백업한 후 복구해 주세요.'); }
    return data;
  }
  // 단일 Node.js 프로세스에서 읽기-수정-쓰기를 동기적으로 수행하고 임시 파일을 교체한다.
  function save(tasks) {
    const temp = `${filename}.${randomUUID()}.tmp`;
    try { fs.writeFileSync(temp, JSON.stringify(tasks, null, 2) + '\n', 'utf8'); fs.renameSync(temp, filename); }
    catch { throw new ApiError(500, '과제 데이터를 저장하지 못했습니다. 저장 공간 및 파일 접근 권한을 확인해 주세요.'); }
    finally {
      try { if (fs.existsSync(temp)) fs.unlinkSync(temp); }
      catch (error) { console.error('임시 파일 정리 실패:', error.code || error.message); }
    }
  }
  function locate(tasks, id) {
    const index = tasks.findIndex(task => task.id === id);
    if (index < 0) throw new ApiError(404, '해당 과제를 찾을 수 없습니다.');
    return index;
  }
  return {
    list: read,
    get(id) { const tasks = read(); return tasks[locate(tasks, id)]; },
    create(body) { const task = {id: randomUUID(), ...validate(body)}; const tasks = read(); tasks.push(task); save(tasks); return task; },
    update(id, body, partial = false) { const tasks = read(); const i = locate(tasks, id); tasks[i] = {id, ...(partial ? tasks[i] : {}), ...validate(body, partial)}; save(tasks); return tasks[i]; },
    remove(id) { const tasks = read(); tasks.splice(locate(tasks, id), 1); save(tasks); }
  };
}
