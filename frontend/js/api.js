// Express가 정적 파일도 제공하므로 기본값은 동일 출처의 /api/tasks다.
const BASE = '/api/tasks';
async function request(path = '', options = {}) {
  let response;
  try {
    response = await fetch(`${BASE}${path}`, {
      ...options,
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
      headers: options.body ? {'Content-Type':'application/json', ...options.headers} : options.headers
    });
  } catch (error) {
    throw new Error(error.name === 'TimeoutError' ? '서버 응답 시간이 초과되었습니다.' : '서버에 연결할 수 없습니다. 서버 실행 상태를 확인해 주세요.');
  }
  if (response.status === 204) return null;
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.message || `요청 실패 (HTTP ${response.status})`);
  if (data === null) throw new Error('서버 응답 형식이 올바르지 않습니다.');
  return data;
}
export const api = {
  list: () => request(),
  create: task => request('', {method:'POST', body:JSON.stringify(task)}),
  update: (id, task) => request(`/${encodeURIComponent(id)}`, {method:'PUT', body:JSON.stringify(task)}),
  toggle: (id, completed) => request(`/${encodeURIComponent(id)}`, {method:'PATCH', body:JSON.stringify({completed})}),
  remove: id => request(`/${encodeURIComponent(id)}`, {method:'DELETE'})
};
