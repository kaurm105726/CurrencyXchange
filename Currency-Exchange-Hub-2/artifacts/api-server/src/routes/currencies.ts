import Router from '@koa/router';
import { getPool } from '../models/database';
import { authenticate, requireAdmin, requireScope, requireDeleteConfirmation } from '../middleware/auth';

const router = new Router();

router.get('/currencies', authenticate, requireScope('read:currencies'), async (ctx) => {
  const page = Math.max(1, parseInt(ctx.query.page as string) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(ctx.query.limit as string) || 25));
  const offset = (page - 1) * limit;

  const pool = getPool();
  const [countRows] = await pool.query('SELECT COUNT(*) as total FROM currencies') as any;
  const total = countRows[0].total;

  const [rows] = await pool.query('SELECT * FROM currencies ORDER BY code ASC LIMIT ? OFFSET ?', [limit, offset]);

  const totalPages = Math.ceil(total / limit);
  ctx.set('X-Total-Count', String(total));
  ctx.set('X-Page', String(page));
  ctx.set('X-Per-Page', String(limit));
  ctx.set('X-Total-Pages', String(totalPages));

  const data = (rows as any[]).map((row) => ({
    ...row,
    _links: {
      self: { href: `/api/currencies/${row.id}` },
      rates: { href: `/api/rates?base=${row.code}` },
    },
  }));

  ctx.body = {
    success: true,
    data,
    _links: {
      self: { href: `/api/currencies?page=${page}&limit=${limit}` },
      ...(page > 1 ? { prev: { href: `/api/currencies?page=${page - 1}&limit=${limit}` } } : {}),
      ...(page < totalPages ? { next: { href: `/api/currencies?page=${page + 1}&limit=${limit}` } } : {}),
    },
  };
});

router.get('/currencies/:id', authenticate, requireScope('read:currencies'), async (ctx) => {
  const pool = getPool();
  const [rows] = await pool.query('SELECT * FROM currencies WHERE id = ?', [ctx.params.id]) as any;

  if (rows.length === 0) {
    ctx.status = 404;
    ctx.body = { success: false, message: 'Currency not found' };
    return;
  }

  ctx.body = {
    success: true,
    data: {
      ...rows[0],
      _links: {
        self: { href: `/api/currencies/${rows[0].id}` },
        collection: { href: '/api/currencies' },
        rates: { href: `/api/rates?base=${rows[0].code}` },
      },
    },
  };
});

router.post('/currencies', authenticate, requireAdmin, requireScope('write:currencies'), async (ctx) => {
  const { code, name, symbol } = ctx.request.body as any;

  if (!code || !name || !symbol) {
    ctx.status = 400;
    ctx.body = { success: false, message: 'Missing required fields: code, name, symbol' };
    return;
  }

  const pool = getPool();
  try {
    const [result] = await pool.query(
      'INSERT INTO currencies (code, name, symbol) VALUES (?, ?, ?)',
      [code.toUpperCase(), name, symbol]
    ) as any;

    const [rows] = await pool.query('SELECT * FROM currencies WHERE id = ?', [result.insertId]) as any;
    ctx.status = 201;
    ctx.body = {
      success: true,
      data: {
        ...rows[0],
        _links: {
          self: { href: `/api/currencies/${rows[0].id}` },
          collection: { href: '/api/currencies' },
        },
      },
    };
  } catch (err: any) {
    if (err.code === 'ER_DUP_ENTRY') {
      ctx.status = 409;
      ctx.body = { success: false, message: 'Currency code already exists' };
    } else {
      throw err;
    }
  }
});

router.put('/currencies/:id', authenticate, requireAdmin, requireScope('write:currencies'), async (ctx) => {
  const { code, name, symbol } = ctx.request.body as any;

  if (!code || !name || !symbol) {
    ctx.status = 400;
    ctx.body = { success: false, message: 'Missing required fields: code, name, symbol' };
    return;
  }

  const pool = getPool();
  const [result] = await pool.query(
    'UPDATE currencies SET code = ?, name = ?, symbol = ? WHERE id = ?',
    [code.toUpperCase(), name, symbol, ctx.params.id]
  ) as any;

  if (result.affectedRows === 0) {
    ctx.status = 404;
    ctx.body = { success: false, message: 'Currency not found' };
    return;
  }

  const [rows] = await pool.query('SELECT * FROM currencies WHERE id = ?', [ctx.params.id]) as any;
  ctx.body = {
    success: true,
    data: {
      ...rows[0],
      _links: {
        self: { href: `/api/currencies/${rows[0].id}` },
        collection: { href: '/api/currencies' },
      },
    },
  };
});

router.delete('/currencies/:id', authenticate, requireAdmin, requireScope('write:currencies'), requireDeleteConfirmation, async (ctx) => {
  const pool = getPool();
  const [result] = await pool.query('DELETE FROM currencies WHERE id = ?', [ctx.params.id]) as any;

  if (result.affectedRows === 0) {
    ctx.status = 404;
    ctx.body = { success: false, message: 'Currency not found' };
    return;
  }

  ctx.body = {
    success: true,
    message: 'Currency deleted',
    _links: {
      collection: { href: '/api/currencies' },
    },
  };
});

export default router;
