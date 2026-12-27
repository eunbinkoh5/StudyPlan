import { test } from 'node:test';
import assert from 'node:assert/strict';
import { daysUntil, taskStatus, summarizeTasks, selectTasks } from '../frontend/js/task-view.js';
const today='2026-12-27';
const tasks=[
  {id:'1',subject:'웹개발',title:'완료 과제',dueDate:'2026-12-26',completed:true},
  {id:'2',subject:'자료구조',title:'기한 초과',dueDate:'2026-12-26',completed:false},
  {id:'3',subject:'웹개발',title:'당일 마감',dueDate:'2026-12-27',completed:false},
  {id:'4',subject:'AI',title:'실습',dueDate:'2026-12-30',completed:false},
  {id:'5',subject:'AI',title:'다음 과제',dueDate:'2026-12-31',completed:false}
];
const ids=items=>items.map(t=>t.id);
test('마감일 경계: 기한 초과, 당일, 3일, 4일 및 완료',()=>{
  assert.deepEqual(tasks.map(t=>taskStatus(t,today)),['done','overdue','soon','soon','pending']);
  assert.equal(daysUntil('2027-01-01','2026-12-31'),1);
});
test('대시보드 통계 및 빈 목록 완료율',()=>{
  assert.deepEqual(summarizeTasks(tasks,today),{total:5,done:1,pending:4,rate:20,soon:2,overdue:1});
  assert.equal(summarizeTasks([],today).rate,0);
});
test('상태 필터와 검색을 동시에 적용',()=>{
  assert.deepEqual(ids(selectTasks(tasks,{today,filter:'soon',query:' ai '})),['4']);
  assert.deepEqual(ids(selectTasks(tasks,{today,filter:'overdue'})),['2']);
  assert.deepEqual(ids(selectTasks(tasks,{today,filter:'pending'})),['2','3','4','5']);
  assert.deepEqual(ids(selectTasks(tasks,{today,filter:'done'})),['1']);
});
test('정렬은 원본 목록을 변경하지 않는다',()=>{
  assert.deepEqual(ids(selectTasks(tasks,{today,sort:'latest'})),['5','4','3','2','1']);
  assert.deepEqual(ids(tasks),['1','2','3','4','5']);
});
test('대시보드는 완료 과제 제외 및 최대 5개',()=>{
  assert.deepEqual(ids(selectTasks(tasks,{page:'dashboard',today,query:'없는 검색어',filter:'done'})),['2','3','4','5']);
  assert.equal(selectTasks([...tasks,...tasks],{page:'dashboard',today}).length,5);
});
