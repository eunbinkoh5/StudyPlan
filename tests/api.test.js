import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createStore } from '../backend/store.js';
import { createOfflineServer } from '../backend/offline-server.js';
import { once } from 'node:events';
import http from 'node:http';
const useExpress = process.argv.includes('--express') || process.env.TEST_EXPRESS === '1';
const makeServer = useExpress ? (await import('../backend/server.js')).createApp : null;

test('공통 REST API: CRUD, 저장 지속성, 입력 검증 및 CORS', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'studyplan-'));
  const file = path.join(dir,'tasks.json');
  let server, base, id;
  async function start() { server=useExpress ? http.createServer(makeServer(createStore(file))) : createOfflineServer(createStore(file)); server.listen(0,'127.0.0.1'); await once(server,'listening'); base=`http://127.0.0.1:${server.address().port}`; }
  async function stop(){ if(server?.listening) await new Promise(resolve=>server.close(resolve)); }
  t.after(async()=>{await stop();fs.rmSync(dir,{recursive:true,force:true});});
  async function req(method, suffix='', body, headers={}) {
    const r=await fetch(base+'/api/tasks'+suffix,{method,headers:{...(body!==undefined?{'Content-Type':'application/json'}:{}),...headers},body:body===undefined?undefined:JSON.stringify(body)});
    return {status:r.status,data:r.status===204?null:await r.json(),headers:r.headers};
  }
  const sample={subject:'기초웹개발론',title:'연동 실습',dueDate:'2026-12-30',completed:false,memo:'테스트'};
  await start();
  await t.test('정적 HTML, CSS 및 JS 제공',async()=>{for(const [url,type] of [['/','text/html'],['/css/style.css','text/css'],['/js/app.js','javascript'],['/js/api.js','javascript']]){const r=await fetch(base+url);assert.equal(r.status,200);assert.ok(r.headers.get('content-type').includes(type));assert.ok((await r.text()).length>0);}});
  await t.test('빈 목록',async()=>assert.deepEqual((await req('GET')).data,[]));
  await t.test('등록 및 단일 조회',async()=>{const r=await req('POST','',sample);assert.equal(r.status,201);id=r.data.id;assert.equal((await req('GET','/'+id)).data.title,sample.title);});
  await t.test('전체 수정',async()=>{const r=await req('PUT','/'+id,{...sample,title:'수정된 과제'});assert.equal(r.status,200);assert.equal(r.data.title,'수정된 과제');});
  await t.test('부분 수정(완료 상태)',async()=>{const r=await req('PATCH','/'+id,{completed:true});assert.equal(r.status,200);assert.equal(r.data.completed,true);assert.equal(r.data.title,'수정된 과제');});
  await t.test('파일 저장 및 서버 재시작',async()=>{await stop();await start();assert.equal((await req('GET','/'+id)).data.completed,true);assert.equal(JSON.parse(fs.readFileSync(file,'utf8'))[0].id,id);});
  await t.test('필수값 누락, 공백, 잘못된 날짜/자료형',async()=>{for(const body of [{...sample,title:''},{...sample,subject:'  '},{...sample,dueDate:'2026-02-30'},{...sample,completed:'true'}]) assert.equal((await req('POST','',body)).status,400);});
  await t.test('잘못된 JSON',async()=>{const r=await fetch(base+'/api/tasks',{method:'POST',headers:{'Content-Type':'application/json'},body:'{'});assert.equal(r.status,400);});
  await t.test('존재하지 않는 과제',async()=>assert.equal((await req('PATCH','/missing',{completed:true})).status,404));
  await t.test('CORS 프리플라이트 및 외부 출처 거부',async()=>{const r=await req('OPTIONS','',undefined,{Origin:'http://localhost:5500'});assert.equal(r.status,204);assert.equal(r.headers.get('access-control-allow-origin'),'http://localhost:5500');assert.equal((await req('GET','',undefined,{Origin:'https://example.com'})).status,403);});
  await t.test('삭제 및 빈 목록',async()=>{assert.equal((await req('DELETE','/'+id)).status,204);assert.deepEqual((await req('GET')).data,[]);});
});
