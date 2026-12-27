import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApi } from '../frontend/js/api.js';
import { listStateMessage, connectionAfterError, mutationErrorMessage } from '../frontend/js/view-state.js';
const response = (status, data) => ({status, ok: status >= 200 && status < 300, json: async () => data});
const make = fn => createApi(fn, () => undefined);
test('초기 로딩과 오류 상태는 구분된다', () => {
  assert.match(listStateMessage('loading')[0], /불러오는 중/);
  assert.match(listStateMessage('error')[0], /불러오지 못/);
  assert.equal(listStateMessage('ready'), null);
});
test('성공 응답 및 요청 형식', async () => {
  const api = make(async (url, options) => {
    assert.equal(url, '/api/tasks');
    assert.equal(options.method, 'POST');
    assert.equal(options.headers['Content-Type'], 'application/json');
    assert.deepEqual(JSON.parse(options.body), {title:'과제'});
    return response(201, {id:'1'});
  });
  assert.deepEqual(await api.create({title:'과제'}), {id:'1'});
});
test('204 응답은 본문 파싱 없이 처리한다', async () => {
  assert.equal(await make(async () => ({status:204})).remove('1'), null);
});
test('HTTP 오류와 연결 실패를 구분한다', async () => {
  await assert.rejects(make(async () => response(400,{message:'입력 오류'})).list(), error => error.kind === 'http' && error.status === 400 && connectionAfterError(error) === 'online');
  await assert.rejects(make(async () => {throw new TypeError('offline');}).list(), error => error.kind === 'network' && connectionAfterError(error) === 'offline' && /저장되었는지/.test(mutationErrorMessage(error)));
});
test('응답 시간 초과 및 비정상 응답', async () => {
  await assert.rejects(make(async () => {const error = new Error(); error.name='TimeoutError'; throw error;}).list(), /초과/);
  await assert.rejects(make(async () => ({status:200,ok:true,json:async()=>{throw new Error();}})).list(), error => error.kind === 'protocol' && connectionAfterError(error) === 'online');
});
test('알 수 없는 오류와 HTTP 검증 실패 안내', () => {
  assert.equal(connectionAfterError(new Error()), 'unknown');
  assert.equal(mutationErrorMessage({kind:'http',message:'입력 오류'}), '입력 오류');
});
