import { api } from './api.js';
import { listStateMessage, connectionAfterError, mutationErrorMessage } from './view-state.js';
import { localDate, daysUntil, taskStatus, summarizeTasks, selectTasks } from './task-view.js';
const $ = selector => document.querySelector(selector);
const dialog = $('#task-dialog'), form = $('#task-form'), list = $('#task-list');
let tasks = [], page = 'dashboard', filter = 'all', loadState = 'loading', busy = false, editing = null;
function connection(state) {
  $('#connection-dot').className = `connection-dot ${state === 'online' || state === 'offline' ? state : ''}`;
  $('#connection-text').textContent = ({online:'서버 연결됨', offline:'서버 연결 확인 필요', checking:'서버 연결 확인 중', unknown:'서버 상태 확인 필요'})[state];
}
function notice(message = '', error = false) {
  const el = $('#notice'); el.hidden = !message; el.classList.toggle('error', error); el.textContent = message;
}
function setBusy(value) {
  busy = value;
  list.setAttribute('aria-busy',String(value));
  for (const el of document.querySelectorAll('#add-task,#reload,.task-actions button,.task-check,#save-task')) el.disabled = value;
}
// 목록을 다시 렌더링한 뒤 키보드 사용자가 작업을 이어갈 수 있도록 한다.
function restoreFocus(target) {
  if (!target) return;
  const active = document.activeElement;
  if (dialog.open) {
    if (!dialog.contains(active) || active === dialog) $('#save-task').focus();
    return;
  }
  if (active && active !== document.body && active !== document.documentElement && active.isConnected && !active.disabled) return;
  const row = target.id && [...list.querySelectorAll('[data-task-id]')].find(el=>el.dataset.taskId === target.id);
  (row?.querySelector(target.control) || $(target.fallback)).focus();
}
function empty(title, description) {
  const div = document.createElement('div'); div.className='empty';
  const icon = document.createElement('div'); icon.className='empty-icon'; icon.textContent='▤'; icon.setAttribute('aria-hidden','true');
  const strong = document.createElement('strong'); strong.textContent=title;
  const p = document.createElement('p'); p.textContent=description; div.append(icon,strong,p); list.replaceChildren(div);
}
function render() {
  const ready = loadState === 'ready';
  const summary = summarizeTasks(ready ? tasks : []);
  for (const [id,key] of [['total-count','total'],['pending-count','pending'],['done-count','done'],['soon-count','soon'],['overdue-count','overdue']]) {
    $('#'+id).textContent = ready ? summary[key] : '—';
  }
  $('#progress-rate').textContent = ready ? `${summary.rate}%` : '—';
  $('#progress-detail').textContent = ready ? `전체 ${summary.total}개 중 ${summary.done}개 완료` : '과제 조회 후 표시됩니다.';
  $('#completion-progress').value = summary.rate;
  $('#completion-progress').hidden = !ready;
  const stateMessage = listStateMessage(loadState);
  if (stateMessage) { $('#result-count').textContent = ''; empty(...stateMessage); return; }
  const query = $('#search').value;
  const items = selectTasks(tasks,{page,filter,query,sort:$('#sort').value});
  $('#result-count').textContent = page === 'tasks' ? `총 ${items.length}개의 과제` : '';
  if (!items.length) {
    if (!tasks.length) empty('등록된 과제가 없습니다.','과제 등록 버튼을 눌러 첫 학습 일정을 추가하세요.');
    else if (page === 'dashboard') empty('진행 중인 과제가 없습니다.','일정 관리에서 완료한 과제를 확인하세요.');
    else empty('검색 조건에 맞는 과제가 없습니다.','초기화 버튼으로 전체 과제를 확인하세요.');
    return;
  }
  const fragment = document.createDocumentFragment();
  for (const task of items) {
    const row = $('#task-template').content.firstElementChild.cloneNode(true);
    row.dataset.taskId = task.id;
    row.classList.toggle('done', task.completed);
    row.querySelector('.subject').textContent = task.subject;
    row.querySelector('.task-title').textContent = task.title;
    row.querySelector('.memo').textContent = task.memo || '';
    const remaining = daysUntil(task.dueDate), status = row.querySelector('.status'), state = taskStatus(task);
    status.textContent = ({done:'완료',overdue:'기한 초과',soon:'마감 임박',pending:'진행 중'})[state];
    if (!task.completed) status.classList.add(state === 'pending' ? 'normal' : state);
    row.querySelector('.due-date').textContent = `마감일 ${task.dueDate} · ${remaining===0?'D-Day':remaining>0?`D-${remaining}`:`D+${-remaining}`}`;
    const check = row.querySelector('.task-check'); check.setAttribute('aria-pressed', String(task.completed)); check.setAttribute('aria-label', `${task.title} ${task.completed?'완료 취소':'완료 처리'}`);
    check.addEventListener('click',()=>mutate(()=>api.toggle(task.id,!task.completed),'완료 상태를 변경했습니다.',false,{id:task.id,control:'.task-check',fallback:'#reload'}));
    row.querySelector('.edit').setAttribute('aria-label', `${task.title} 수정`);
    row.querySelector('.delete').setAttribute('aria-label', `${task.title} 삭제`);
    row.querySelector('.edit').addEventListener('click',()=>openForm(task));
    row.querySelector('.delete').addEventListener('click',()=>{if(confirm(`‘${task.title}’ 과제를 삭제할까요?`)) mutate(()=>api.remove(task.id),'과제를 삭제했습니다.',false,{id:task.id,control:'.delete',fallback:'#reload'});});
    fragment.append(row);
  }
  list.replaceChildren(fragment);
}
async function load() {
  const data = await api.list();
  if (!Array.isArray(data)) throw new Error('과제 목록 응답이 올바르지 않습니다.');
  tasks = data; loadState = 'ready'; connection('online'); render(); setBusy(busy);
}
async function refresh() {
  if (busy) return;
  const focusTarget = document.activeElement === $('#reload') ? {fallback:'#reload'} : null;
  loadState = 'loading'; connection('checking'); notice(); render(); setBusy(true);
  try { await load(); } catch (error) { loadState='error'; connection(connectionAfterError(error)); notice(error.message,true); render(); }
  finally {setBusy(false);restoreFocus(focusTarget);}
}
// 변경 요청과 이후 조회는 분리해, 저장 성공 후 조회만 실패한 경우 중복 등록을 방지한다.
async function mutate(action, message, fromForm = false, focusTarget = null) {
  if (busy) return; setBusy(true); notice(); $('#form-error').hidden = true;
  try {
    await action();
    if (fromForm) dialog.close();
    try { await load(); notice(message); }
    catch (error) { loadState='error'; connection(connectionAfterError(error)); render(); notice(`변경은 저장되었지만 목록 갱신에 실패했습니다. 새로고침해 주세요. (${error.message})`,true); }
  } catch (error) {
    connection(connectionAfterError(error));
    const message = mutationErrorMessage(error);
    if (fromForm) { $('#form-error').textContent=message; $('#form-error').hidden=false; }
    else notice(message,true);
  } finally { setBusy(false); restoreFocus(focusTarget); }
}
function openForm(task = null) {
  if (busy) return; editing = task; form.reset(); $('#form-error').hidden = true;
  $('#dialog-title').textContent = task ? '과제 수정' : '과제 등록'; $('#save-task').textContent = task ? '수정하기' : '등록하기';
  const e = form.elements; e.dueDate.value = localDate();
  if (task) { for (const key of ['subject','title','dueDate','memo']) e[key].value = task[key] ?? ''; e.completed.checked = task.completed; }
  dialog.showModal(); e.subject.focus();
}
form.addEventListener('submit', event => {
  event.preventDefault(); const e=form.elements;
  const task={subject:e.subject.value.trim(),title:e.title.value.trim(),dueDate:e.dueDate.value,memo:e.memo.value.trim(),completed:e.completed.checked};
  if (!task.subject || !task.title || !task.dueDate) { $('#form-error').textContent='과목명, 과제명, 마감일을 입력해 주세요.'; $('#form-error').hidden=false; return; }
  const target=editing;
  mutate(()=>target?api.update(target.id,task):api.create(task),target?'과제 정보를 수정했습니다.':'새 과제를 등록했습니다. 일정 관리에서 확인할 수 있습니다.',true,target ? {id:target.id,control:'.edit',fallback:'#reload'} : {fallback:'#add-task'});
});
function changePage() {
  page = location.hash === '#tasks' ? 'tasks' : 'dashboard'; const dashboard=page==='dashboard';
  document.querySelectorAll('[data-page]').forEach(a=>{const active=a.dataset.page===page; a.classList.toggle('active',active); if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
  $('#page-title').textContent=dashboard?'대시보드':'일정 관리'; $('#breadcrumb').textContent=$('#page-title').textContent;
  $('#page-description').textContent=dashboard?'오늘의 학습 일정과 마감 예정 과제를 확인하세요.':'과목별 과제를 등록하고 진행 상태를 관리하세요.';
  $('#list-title').textContent=dashboard?'마감 예정 과제':'전체 과제 목록'; $('#list-description').textContent=dashboard?'미완료 과제 중 마감일이 가까운 5개를 표시합니다.':'등록한 과제를 검색하고 수정하거나 완료 처리할 수 있어요.';
  $('#toolbar').hidden=dashboard; $('#result-bar').hidden=dashboard; filter='all'; $('#search').value=''; $('#sort').value='due';
  document.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===filter))); render(); setBusy(busy);
}
$('#add-task').addEventListener('click',()=>openForm()); $('#reload').addEventListener('click',refresh);
for(const id of ['#close-dialog','#cancel-dialog']) $(id).addEventListener('click',()=>{if(!busy)dialog.close();});
dialog.addEventListener('cancel',event=>{if(busy)event.preventDefault();});
document.querySelectorAll('[data-filter]').forEach(button=>button.addEventListener('click',()=>{filter=button.dataset.filter; document.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));render();setBusy(busy);}));
$('#reset-filters').addEventListener('click',()=>{filter='all'; $('#search').value=''; $('#sort').value='due'; document.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===filter))); render();setBusy(busy);});
$('#search').addEventListener('input',()=>{render();setBusy(busy);}); $('#sort').addEventListener('change',()=>{render();setBusy(busy);});
window.addEventListener('hashchange',changePage); $('#today').textContent=new Intl.DateTimeFormat('ko-KR',{dateStyle:'long'}).format(new Date());
changePage(); refresh();
