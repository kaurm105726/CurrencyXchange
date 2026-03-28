import Router from '@koa/router';
import { getPool } from '../models/database';
import { authenticate, requireScope } from '../middleware/auth';

const router = new Router();

router.post('/convert', authenticate, requireScope('write:conversions'), async (ctx) => {
  const { from, to, amount } = ctx.request.body as any;

  if (!from || !to || amount === undefined) {
    ctx.status = 400;
    ctx.body = { success: false, message: 'Missing required fields: from, to, amount' };
    return;
  }

  if (amount <= 0) {
    ctx.status = 400;
    ctx.body = { success: false, message: 'Amount must be a positive number' };
    return;
  }

  const fromCode = from.toUpperCase();
  const toCode = to.toUpperCase();
  const user = ctx.state.user;
  const pool = getPool();

  if (fromCode === toCode) {
    await pool.query(
      'INSERT INTO conversions (user_id, from_currency, to_currency, amount, result, rate_used) VALUES (?, ?, ?, ?, ?, ?)',
      [user.id, fromCode, toCode, amount, amount, 1]
    );
    ctx.body = {
      success: true,
      data: {
        from: fromCode, to: toCode, amount, result: amount, rate: 1,
        _links: {
          self: { href: '/api/conversions' },
          rate: { href: `/api/rates/${fromCode}/${toCode}` },
        },
      },
    };
    return;
  }

  const [direct] = await pool.query(
    'SELECT rate FROM exchange_rates WHERE base_currency_code = ? AND target_currency_code = ?',
    [fromCode, toCode]
  ) as any;

  let rate: number;

  if (direct.length > 0) {
    rate = Number(direct[0].rate);
  } else {
    const [reverse] = await pool.query(
      'SELECT rate FROM exchange_rates WHERE base_currency_code = ? AND target_currency_code = ?',
      [toCode, fromCode]
    ) as any;

    if (reverse.length === 0) {
      ctx.status = 404;
      ctx.body = { success: false, message: 'Exchange rate not available for this currency pair' };
      return;
    }

    rate = 1 / Number(reverse[0].rate);
  }

  const result = Math.round(amount * rate * 10000) / 10000;

  await pool.query(
    'INSERT INTO conversions (user_id, from_currency, to_currency, amount, result, rate_used) VALUES (?, ?, ?, ?, ?, ?)',
    [user.id, fromCode, toCode, amount, result, rate]
  );

  ctx.body = {
    success: true,
    data: {
      from: fromCode, to: toCode, amount, result, rate,
      _links: {
        self: { href: '/api/conversions' },
        rate: { href: `/api/rates/${fromCode}/${toCode}` },
        fromCurrency: { href: `/api/currencies?code=${fromCode}` },
        toCurrency: { href: `/api/currencies?code=${toCode}` },
      },
    },
  };
});

router.get('/conversions', authenticate, requireScope('read:conversions'), async (ctx) => {
  const page = Math.max(1, parseInt(ctx.query.page as string) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(ctx.query.limit as string) || 25));
  const offset = (page - 1) * limit;
  const user = ctx.state.user;
  const pool = getPool();

  const [countRows] = await pool.query('SELECT COUNT(*) as total FROM conversions WHERE user_id = ?', [user.id]) as any;
  const total = countRows[0].total;

  const [rows] = await pool.query(
    'SELECT * FROM conversions WHERE user_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?',
    [user.id, limit, offset]
  );

  const totalPages = Math.ceil(total / limit);
  ctx.set('X-Total-Count', String(total));
  ctx.set('X-Page', String(page));
  ctx.set('X-Per-Page', String(limit));
  ctx.set('X-Total-Pages', String(totalPages));

  const data = (rows as any[]).map((row) => ({
    ...row,
    _links: {
      self: { href: `/api/conversions` },
      rate: { href: `/api/rates/${row.from_currency}/${row.to_currency}` },
    },
  }));

  ctx.body = {
    success: true,
    data,
    _links: {
      self: { href: `/api/conversions?page=${page}&limit=${limit}` },
      ...(page > 1 ? { prev: { href: `/api/conversions?page=${page - 1}&limit=${limit}` } } : {}),
      ...(page < totalPages ? { next: { href: `/api/conversions?page=${page + 1}&limit=${limit}` } } : {}),
      convert: { href: '/api/convert', method: 'POST' },
    },
  };
});

export default router;
