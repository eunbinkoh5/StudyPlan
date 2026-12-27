// Express가 정적 파일도 제공하므로 동일 출처의 /api/tasks를 사용한다.
const BASE = '/api/tasks';
export class ApiError extends Error {
  constructor(kind, message, status = null) {
    super(message);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = status;
  }
}
export function createApi(fetchImpl = (...args) => fetch(...args), timeoutSignal = () => AbortSignal.timeout(8000)) {
  async function request(path = '', options = {}) {
    let response;
    try {
      response = await fetchImpl(`${BASE}${path}`, {
        ...options,
        cache: 'no-store',
        signal: timeoutSignal(),
        headers: options.body ? {'Content-Type':'application/json', ...options.headers} : options.headers
      });
    } catch (error) {
      throw new ApiError('network', error.name === 'TimeoutError' ? '서버 응답 시간이 초과되었습니다.' : '서버에 연결할 수 없습니다. 서버 실행 상태를 확인해 주세요.');
    }
    if (response.status === 204) return null;
    const data = await response.json().catch(() => null);
    if (!response.ok) throw new ApiError('http', data?.message || `요청 실패 (HTTP ${response.status})`, response.status);
    if (data === null) throw new ApiError('protocol', '서버 응답 형식이 올바르지 않습니다.');
    return data;
  }
  return {
    list: () => request(),
    create: task => request('', {method:'POST', body:JSON.stringify(task)}),
    update: (id, task) => request(`/${encodeURIComponent(id)}`, {method:'PUT', body:JSON.stringify(task)}),
    toggle: (id, completed) => request(`/${encodeURIComponent(id)}`, {method:'PATCH', body:JSON.stringify({completed})}),
    remove: id => request(`/${encodeURIComponent(id)}`, {method:'DELETE'})
  };
}
export const api = createApi();
