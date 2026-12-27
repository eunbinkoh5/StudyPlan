import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { once } from 'node:events';
import { createStore } from '../backend/store.js';
import { createOfflineServer } from '../backend/offline-server.js';
const useExpress = process.argv.includes('--express');
const createApp = useExpress ? (await import('../backend/server.js')).createApp : null;
const sample = {subject:'웹개발',title:'최종 검증',dueDate:'2026-12-30',completed:false,memo:'테스트'};

test('최종 API 경계값 및 저장 무결성', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'studyplan-final-'));
  const file = path.join(dir,'tasks.json');
  let server, base;
  async function start() {
    const store=createStore(file);
    server=useExpress ? http.createServer(createApp(store)) : createOfflineServer(store);
    server.listen(0,'127.0.0.1'); await once(server,'listening');
    base=`http://127.0.0.1:${server.address().port}/api/tasks`;
  }
  async function stop() { if(server?.listening) await new Promise(resolve=>server.close(resolve)); }
  t.after(async()=>{await stop();fs.rmSync(dir,{recursive:true,force:true});});
  async function req(method='GET',suffix='',body,headers={}) {
    const r=await fetch(base+suffix,{method,headers:{...(body!==undefined?{'Content-Type':'application/json'}:{}),...headers},body:body===undefined?undefined:JSON.stringify(body)});
    return {status:r.status,data:r.status===204?null:await r.json()};
  }
  await start();
  let id;
  await t.test('등록, 조회, 수정, 완료 변경, 재시작 및 삭제',async()=>{
    const created=await req('POST','',sample); assert.equal(created.status,201); id=created.data.id;
    assert.equal((await req('GET','/'+id)).data.title,sample.title);
    assert.equal((await req('PUT','/'+id,{...sample,title:'수정'})).data.title,'수정');
    assert.equal((await req('PATCH','/'+id,{completed:true})).data.completed,true);
    await stop(); await start(); assert.equal((await req('GET','/'+id)).data.completed,true);
    assert.equal((await req('DELETE','/'+id)).status,204); assert.deepEqual((await req()).data,[]);
  });
  await t.test('빈 PATCH, 잘못된 항목, 날짜 및 길이 제한',async()=>{
    id=(await req('POST','',sample)).data.id;
    for(const body of [{},{id:'other'},{completed:'true'},{dueDate:'2026-02-30'},{title:'a'.repeat(101)}]) assert.equal((await req('PATCH','/'+id,body)).status,400);
    assert.equal((await req('GET','/missing')).status,404);
    assert.equal((await req('GET','/%')).status,400);
    assert.equal((await req('POST','',sample,{'Content-Type':'text/plain'})).status,400);
  });
  await t.test('32KB 초과 요청은 413 응답',async()=>{
    assert.equal((await req('POST','',{...sample,memo:'a'.repeat(33000)})).status,413);
  });
  await t.test('외부 Origin 거부 및 로컬 Origin 허용',async()=>{
    assert.equal((await req('GET','',undefined,{Origin:'https://example.com'})).status,403);
    assert.equal((await req('OPTIONS','',undefined,{Origin:'http://localhost:5500'})).status,204);
  });
  await t.test('손상된 JSON 및 중복 ID를 발견하면 원본을 보존',async()=>{
    const original=fs.readFileSync(file,'utf8');
    for(const invalid of ['{',JSON.stringify([null]),JSON.stringify([{id,...sample},{id,...sample}]),JSON.stringify([{id,subject:'누락'}])]) {
      fs.writeFileSync(file,invalid);
      assert.equal((await req()).status,500);
      assert.equal((await req('POST','',sample)).status,500);
      assert.equal(fs.readFileSync(file,'utf8'),invalid);
    }
    fs.writeFileSync(file,original); assert.equal((await req()).status,200);
  });
  await t.test('데이터 파일 읽기 실패를 구분하고 복구 후 정상 조회',async()=>{
    const backup=file+'.bak';fs.renameSync(file,backup);fs.mkdirSync(file);
    try {const r=await req();assert.equal(r.status,500);assert.match(r.data.message,/읽을 수 없습니다/);}
    finally {fs.rmdirSync(file);fs.renameSync(backup,file);}
    assert.equal((await req()).status,200);
  });
});
