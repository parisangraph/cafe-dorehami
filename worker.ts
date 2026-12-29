import { onRequest } from './functions/api/[[route]].ts';
// @ts-ignore
import schemaSql from './migrations/0001_initial.sql';
// @ts-ignore
import seedSql from './migrations/0002_seed.sql';

type ApiEnv = Parameters<typeof onRequest>[0]['env'];
interface Env extends ApiEnv {
  ASSETS: { fetch(request: Request): Promise<Response> };
}

function statements(sql: string): string[] {
  return sql
    .replace(/^\s*--.*$/gm, '')
    .split(/;\s*(?:\r?\n|$)/)
    .map((s) => s.trim())
    .filter(Boolean);
}

let ready: Promise<void> | null = null;

// Creates the tables and the starter menu once, when the database is empty.
async function prepareDatabase(env: Env): Promise<void> {
  const exists = await env.DB.prepare(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'settings'"
  ).first();
  if (exists) return;
  await env.DB.batch(
    [...statements(schemaSql), ...statements(seedSql)].map((s) => env.DB.prepare(s))
  );
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname !== '/api' && !pathname.startsWith('/api/')) {
      return env.ASSETS.fetch(request);
    }

    try {
      ready ??= prepareDatabase(env);
      await ready;
    } catch (err) {
      ready = null;
      console.error('Database setup failed', err);
      return json({ error: 'دیتابیس آماده نیست.' }, 500);
    }

    const route = pathname.split('/').slice(2).filter(Boolean).map(decodeURIComponent);

    // The order list is only returned to a logged-in admin.
    if (request.method === 'GET' && route.join('/') === 'orders') {
      const me = await onRequest({
        request: new Request(request.url, { headers: request.headers }),
        env,
        params: { route: ['auth', 'me'] },
      });
      const status = (await me.json()) as { authenticated?: boolean };
      if (!status.authenticated) return json([]);
    }

    return onRequest({ request, env, params: { route } });
  },
};
