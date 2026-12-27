// 날짜 비교는 로컬 달력 기준으로 수행하고 일광절약시간의 영향을 피한다.
export function localDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
}
export function daysUntil(date, today = localDate()) {
  return Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`))/86400000);
}
export function taskStatus(task, today = localDate()) {
  if (task.completed) return 'done';
  const remaining = daysUntil(task.dueDate, today);
  return remaining < 0 ? 'overdue' : remaining <= 3 ? 'soon' : 'pending';
}
export function summarizeTasks(tasks, today = localDate()) {
  const total = tasks.length;
  const done = tasks.filter(task => task.completed).length;
  return {total, done, pending:total-done, rate:total ? Math.round(done/total*100) : 0,
    soon:tasks.filter(task => taskStatus(task,today) === 'soon').length,
    overdue:tasks.filter(task => taskStatus(task,today) === 'overdue').length};
}
export function selectTasks(tasks, {page='tasks', filter='all', query='', sort='due', today=localDate()} = {}) {
  const term = query.trim().toLowerCase();
  const items = tasks.filter(task => {
    const status = taskStatus(task,today);
    return (page === 'dashboard' ? !task.completed : filter === 'all' || (filter === 'pending' ? !task.completed : status === filter))
      && (page === 'dashboard' || `${task.subject} ${task.title}`.toLowerCase().includes(term));
  });
  if (page === 'dashboard' || sort === 'due') items.sort((a,b)=>Number(a.completed)-Number(b.completed)||a.dueDate.localeCompare(b.dueDate));
  else if (sort === 'latest') items.reverse();
  else items.sort((a,b)=>a.subject.localeCompare(b.subject,'ko'));
  return page === 'dashboard' ? items.slice(0,5) : items;
}
