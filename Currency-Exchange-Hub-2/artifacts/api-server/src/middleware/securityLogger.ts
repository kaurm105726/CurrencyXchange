import Koa from 'koa';
import { getPool } from '../models/database';

export async function securityLogger(ctx: Koa.Context, next: Koa.Next) {
  await next();

  const shouldLog =
    ctx.path.includes('/auth/login') ||
    ctx.path.includes('/auth/register') ||
    ctx.status === 401 ||
    ctx.status === 403 ||
    ctx.method === 'DELETE';

  if (shouldLog) {
    try {
      const pool = getPool();
      let eventType = 'access';
      if (ctx.path.includes('/auth/login')) eventType = 'login';
      else if (ctx.path.includes('/auth/register')) eventType = 'register';
      else if (ctx.status === 401) eventType = 'unauthorised';
      else if (ctx.status === 403) eventType = 'forbidden';
      else if (ctx.method === 'DELETE') eventType = 'delete';

      await pool.query(
        'INSERT INTO security_logs (event_type, ip_address, method, path, status_code, user_id, username, detail) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [
          eventType,
          ctx.ip,
          ctx.method,
          ctx.path,
          ctx.status,
          ctx.state.user?.id || null,
          ctx.state.user?.username || null,
          `${ctx.method} ${ctx.path} - ${ctx.status}`,
        ]
      );
    } catch (err) {
      console.error('Security log error:', err);
    }
  }
}
