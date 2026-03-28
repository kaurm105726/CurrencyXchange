import Router from '@koa/router';
import { getPool } from '../models/database';
import { authenticate, requireAdmin } from '../middleware/auth';

const router = new Router();

router.get('/security-logs', authenticate, requireAdmin, async (ctx) => {
  const page = Math.max(1, parseInt(ctx.query.page as string) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(ctx.query.limit as string) || 25));
  const offset = (page - 1) * limit;

  const pool = getPool();
  const [countRows] = await pool.query('SELECT COUNT(*) as total FROM security_logs') as any;
  const total = countRows[0].total;

  const [rows] = await pool.query(
    'SELECT * FROM security_logs ORDER BY created_at DESC LIMIT ? OFFSET ?',
    [limit, offset]
  ) as any;

  const totalPages = Math.ceil(total / limit);
  ctx.set('X-Total-Count', String(total));
  ctx.set('X-Page', String(page));
  ctx.set('X-Per-Page', String(limit));
  ctx.set('X-Total-Pages', String(totalPages));

  const data = rows.map((row: any) => ({
    ...row,
    _links: {
      self: { href: `/api/security-logs/${row.id}` },
      collection: { href: '/api/security-logs' },
    },
  }));

  ctx.body = {
    success: true,
    data,
    _links: {
      self: { href: `/api/security-logs?page=${page}&limit=${limit}` },
      ...(page > 1 ? { prev: { href: `/api/security-logs?page=${page - 1}&limit=${limit}` } } : {}),
      ...(page < totalPages ? { next: { href: `/api/security-logs?page=${page + 1}&limit=${limit}` } } : {}),
    },
  };
});

router.get('/security-logs/:id', authenticate, requireAdmin, async (ctx) => {
  const pool = getPool();
  const [rows] = await pool.query('SELECT * FROM security_logs WHERE id = ?', [ctx.params.id]) as any;

  if (rows.length === 0) {
    ctx.status = 404;
    ctx.body = { success: false, message: 'Security log not found' };
    return;
  }

  ctx.body = {
    success: true,
    data: {
      ...rows[0],
      _links: {
        self: { href: `/api/security-logs/${rows[0].id}` },
        collection: { href: '/api/security-logs' },
      },
    },
  };
});

export default router;
