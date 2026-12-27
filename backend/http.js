// 공통 API 응답과 CORS 정책. Express 및 오프라인 테스트 서버에서 동일하게 사용한다.
import { ApiError } from './store.js';
export const routes = [
  ['GET', '/api/tasks', (store) => [200, store.list()]],
  ['GET', '/api/tasks/:id', (store, id) => [200, store.get(id)]],
  ['POST', '/api/tasks', (store, id, body) => [201, store.create(body)]],
  ['PUT', '/api/tasks/:id', (store, id, body) => [200, store.update(id, body)]],
  ['PATCH', '/api/tasks/:id', (store, id, body) => [200, store.update(id, body, true)]],
  ['DELETE', '/api/tasks/:id', (store, id) => { store.remove(id); return [204]; }]
];
export function errorResponse(error) {
  if (error instanceof ApiError) return [error.status, {message: error.message}];
  if (error instanceof URIError) return [400, {message:'요청 경로의 인코딩이 올바르지 않습니다.'}];
  if (error.type === 'entity.parse.failed') return [400, {message:'올바른 JSON 형식이 아닙니다.'}];
  if (error.type === 'entity.too.large') return [413, {message:'요청 데이터가 너무 큽니다.'}];
  console.error(error);
  return [500, {message:'서버에서 데이터를 처리하지 못했습니다.'}];
}
export function corsHeaders(origin) {
  if (!origin) return {};
  try {
    const url = new URL(origin);
    if (['http:', 'https:'].includes(url.protocol) && ['localhost','127.0.0.1','[::1]'].includes(url.hostname)) {
      return {'Access-Control-Allow-Origin': origin, 'Vary': 'Origin', 'Access-Control-Allow-Methods':'GET, POST, PUT, PATCH, DELETE, OPTIONS', 'Access-Control-Allow-Headers':'Content-Type'};
    }
  } catch { /* invalid origin */ }
  throw new ApiError(403, '허용되지 않은 출처입니다.');
}
