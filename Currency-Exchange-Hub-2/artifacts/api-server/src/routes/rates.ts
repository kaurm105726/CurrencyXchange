import Router from '@koa/router';
import { getPool } from '../models/database';
import { authenticate, requireAdmin, requireScope, requireDeleteConfirmation } from '../middleware/auth';

const router = new Router();

router.get('/rates', authenticate, requireScope('read:rates'), async (ctx) => {
  const page = Math.max(1, parseInt(ctx.query.page as string) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(ctx.query.limit as string) || 25));
  const offset = (page - 1) * limit;

  const pool = getPool();
  const [countRows] = await pool.query('SELECT COUNT(*) as total FROM exchange_rates') as any;
  const total = countRows[0].total;

  const [rows] = await pool.query(`
    SELECT er.*, 
      bc.name AS base_currency_name, bc.symbol AS base_currency_symbol,
      tc.name AS target_currency_name, tc.symbol AS target_currency_symbol
    FROM exchange_rates er
    LEFT JOIN currencies bc ON er.base_currency_code = bc.code
    LEFT JOIN currencies tc ON er.target_currency_code = tc.code
    ORDER BY er.base_currency_code ASC, er.target_currency_code ASC
    LIMIT ? OFFSET ?
  `, [limit, offset]);

  const totalPages = Math.ceil(total / limit);
  ctx.set('X-Total-Count', String(total));
  ctx.set('X-Page', String(page));
  ctx.set('X-Per-Page', String(limit));
  ctx.set('X-Total-Pages', String(totalPages));

  const data = (rows as any[]).map((row) => ({
    ...row,
    _links: {
      self: { href: `/api/rates/${row.base_currency_code}/${row.target_currency_code}` },
      baseCurrency: { href: `/api/currencies?code=${row.base_currency_code}` },
      targetCurrency: { href: `/api/currencies?code=${row.target_currency_code}` },
      convert: { href: '/api/convert', method: 'POST' },
    },
  }));

  ctx.body = {
    success: true,
    data,
    _links: {
      self: { href: `/api/rates?page=${page}&limit=${limit}` },
      ...(page > 1 ? { prev: { href: `/api/rates?page=${page - 1}&limit=${limit}` } } : {}),
      ...(page < totalPages ? { next: { href: `/api/rates?page=${page + 1}&limit=${limit}` } } : {}),
    },
  };
});

router.get('/rates/:base/:target', authenticate, requireScope('read:rates'), async (ctx) => {
  const base = ctx.params.base.toUpperCase();
  const target = ctx.params.target.toUpperCase();

  const pool = getPool();
  const [rows] = await pool.query(
    'SELECT * FROM exchange_rates WHERE base_currency_code = ? AND target_currency_code = ?',
    [base, target]
  ) as any;

  if (rows.length === 0) {
    ctx.status = 404;
    ctx.body = { success: false, message: 'Exchange rate not found' };
    return;
  }

  ctx.body = {
    success: true,
    data: {
      ...rows[0],
      _links: {
        self: { href: `/api/rates/${base}/${target}` },
        collection: { href: '/api/rates' },
        inverse: { href: `/api/rates/${target}/${base}` },
        convert: { href: '/api/convert', method: 'POST' },
      },
    },
  };
});

router.post('/rates', authenticate, requireAdmin, requireScope('write:rates'), async (ctx) => {
  const { base_currency_code, target_currency_code, rate } = ctx.request.body as any;

  if (!base_currency_code || !target_currency_code || rate === undefined) {
    ctx.status = 400;
    ctx.body = { success: false, message: 'Missing required fields: base_currency_code, target_currency_code, rate' };
    return;
  }

  if (rate <= 0) {
    ctx.status = 400;
    ctx.body = { success: false, message: 'Rate must be a positive number' };
    return;
  }

  const baseCode = base_currency_code.toUpperCase();
  const targetCode = target_currency_code.toUpperCase();

  if (baseCode === targetCode) {
    ctx.status = 400;
    ctx.body = { success: false, message: 'Base and target currencies must be different' };
    return;
  }

  const pool = getPool();

  const [baseCur] = await pool.query('SELECT id FROM currencies WHERE code = ?', [baseCode]) as any;
  const [targetCur] = await pool.query('SELECT id FROM currencies WHERE code = ?', [targetCode]) as any;

  if (baseCur.length === 0 || targetCur.length === 0) {
    ctx.status = 400;
    ctx.body = { success: false, message: 'One or both currencies do not exist' };
    return;
  }

  await pool.query(
    `INSERT INTO exchange_rates (base_currency_code, target_currency_code, rate) 
     VALUES (?, ?, ?) 
     ON DUPLICATE KEY UPDATE rate = ?, updated_at = CURRENT_TIMESTAMP`,
    [baseCode, targetCode, rate, rate]
  );

  const [rows] = await pool.query(
    'SELECT * FROM exchange_rates WHERE base_currency_code = ? AND target_currency_code = ?',
    [baseCode, targetCode]
  ) as any;

  ctx.status = 201;
  ctx.body = {
    success: true,
    data: {
      ...rows[0],
      _links: {
        self: { href: `/api/rates/${baseCode}/${targetCode}` },
        collection: { href: '/api/rates' },
      },
    },
  };
});

router.put('/rates/:id', authenticate, requireAdmin, requireScope('write:rates'), async (ctx) => {
  const { rate } = ctx.request.body as any;

  if (rate === undefined || rate <= 0) {
    ctx.status = 400;
    ctx.body = { success: false, message: 'Rate must be a positive number' };
    return;
  }

  const pool = getPool();
  const [result] = await pool.query(
    'UPDATE exchange_rates SET rate = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
    [rate, ctx.params.id]
  ) as any;

  if (result.affectedRows === 0) {
    ctx.status = 404;
    ctx.body = { success: false, message: 'Exchange rate not found' };
    return;
  }

  const [rows] = await pool.query('SELECT * FROM exchange_rates WHERE id = ?', [ctx.params.id]) as any;
  ctx.body = {
    success: true,
    message: 'Rate updated successfully',
    data: {
      ...rows[0],
      _links: {
        self: { href: `/api/rates/${rows[0].base_currency_code}/${rows[0].target_currency_code}` },
        collection: { href: '/api/rates' },
      },
    },
  };
});

router.delete('/rates/:id', authenticate, requireAdmin, requireScope('write:rates'), requireDeleteConfirmation, async (ctx) => {
  const pool = getPool();
  const [result] = await pool.query('DELETE FROM exchange_rates WHERE id = ?', [ctx.params.id]) as any;

  if (result.affectedRows === 0) {
    ctx.status = 404;
    ctx.body = { success: false, message: 'Exchange rate not found' };
    return;
  }

  ctx.body = {
    success: true,
    message: 'Exchange rate deleted',
    _links: {
      collection: { href: '/api/rates' },
    },
  };
});

export default router;
