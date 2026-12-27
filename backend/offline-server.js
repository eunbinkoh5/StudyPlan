// npm 패키지를 설치할 수 없는 환경을 위한 별도 로컬 실행/검증 모드.
// 실제 학습용 서버는 server.js(Express)이며, 데이터 처리와 API 명세를 공유한다.
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createStore, ApiError } from './store.js';
import { routes, corsHeaders, errorResponse } from './http.js';
const root = fileURLToPath(new URL('../frontend/', import.meta.url));
const mime = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8'};
export function createOfflineServer(store = createStore()) {
  return http.createServer(async (req, res) => {
    function respond(status, data) {
      res.writeHead(status, {'Content-Type':'application/json; charset=utf-8'});
      res.end(status === 204 ? undefined : JSON.stringify(data));
    }
    try {
      const pathname = new URL(req.url, 'http://localhost').pathname;
      if (pathname === '/api' || pathname.startsWith('/api/')) {
        for (const [key, value] of Object.entries(corsHeaders(req.headers.origin))) res.setHeader(key, value);
        res.setHeader('Cache-Control', 'no-store');
        if (req.method === 'OPTIONS') return respond(204);
        for (const [method, route, handler] of routes) {
          const match = pathname.match(new RegExp(`^${route.replace(':id','([^/]+)')}/?$`));
          if (method !== req.method || !match) continue;
          let body;
          if (['POST','PUT','PATCH'].includes(method)) {
            if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || '')) throw new ApiError(400,'JSON 객체를 입력해 주세요.');
            let length = 0; const chunks = [];
            for await (const chunk of req) {
              length += chunk.length;
              if (length <= 32768) chunks.push(chunk);
            }
            if (length > 32768) throw new ApiError(413,'요청 데이터가 너무 큽니다.');
            try { body = JSON.parse(Buffer.concat(chunks).toString()); } catch { throw new ApiError(400,'올바른 JSON 형식이 아닙니다.'); }
          }
          return respond(...handler(store, match[1] ? decodeURIComponent(match[1]) : undefined, body));
        }
        return respond(404, {message:'API 경로를 찾을 수 없습니다.'});
      }
      if (!['GET','HEAD'].includes(req.method)) return respond(405,{message:'지원하지 않는 요청입니다.'});
      const file = path.resolve(root, '.' + (pathname === '/' ? '/index.html' : decodeURIComponent(pathname)));
      if (!file.startsWith(root) || !mime[path.extname(file)]) return respond(404,{message:'파일을 찾을 수 없습니다.'});
      try { const data = await fs.readFile(file); res.writeHead(200, {'Content-Type':mime[path.extname(file)]}); res.end(req.method === 'HEAD' ? undefined : data); }
      catch { respond(404,{message:'파일을 찾을 수 없습니다.'}); }
    } catch (error) { if (!res.headersSent) respond(...errorResponse(error)); else res.end(); }
  });
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 3000);
  createOfflineServer().listen(port,'127.0.0.1',() => console.log(`StudyPlan (offline): http://127.0.0.1:${port}`));
}
