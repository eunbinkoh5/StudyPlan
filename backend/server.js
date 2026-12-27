import express from 'express';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createStore } from './store.js';
import { routes, corsHeaders, errorResponse } from './http.js';

export function createApp(store = createStore()) {
const app = express();
const frontend = fileURLToPath(new URL('../frontend/', import.meta.url));
app.disable('x-powered-by');
app.use('/api', (req, res, next) => {
  try {
    res.set(corsHeaders(req.get('Origin')));
    res.set('Cache-Control', 'no-store');
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
  } catch (error) { next(error); }
});
app.use(express.json({limit: '32kb'}));
for (const [method, route, handler] of routes) {
  app[method.toLowerCase()](route, (req, res, next) => {
    try {
      const [status, data] = handler(store, req.params.id, req.body);
      if (status === 204) return res.status(204).end();
      res.status(status).json(data);
    } catch (error) { next(error); }
  });
}
app.use('/api', (req, res) => res.status(404).json({message:'API 경로를 찾을 수 없습니다.'}));
app.use(express.static(frontend));
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  const [status, data] = errorResponse(error);
  res.status(status).json(data);
});
return app;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 3000);
  const host = '127.0.0.1';
  createApp().listen(port, host, () => console.log(`StudyPlan (Express): http://${host}:${port}`));
}
