import Router from '@koa/router';
import bcrypt from 'bcryptjs';
import { getPool } from '../models/database';
import { generateToken, verifyToken, getScopesForRole } from '../middleware/auth';

const router = new Router();

router.post('/auth/register', async (ctx) => {
  const { username, password } = ctx.request.body as any;

  if (!username || !password) {
    ctx.status = 400;
    ctx.body = { success: false, message: 'Missing required fields: username, password' };
    return;
  }

  if (password.length < 6) {
    ctx.status = 400;
    ctx.body = { success: false, message: 'Password must be at least 6 characters' };
    return;
  }

  if (username.length < 3) {
    ctx.status = 400;
    ctx.body = { success: false, message: 'Username must be at least 3 characters' };
    return;
  }

  const pool = getPool();
  const [existing] = await pool.query('SELECT id FROM users WHERE username = ?', [username]) as any;

  if (existing.length > 0) {
    ctx.status = 409;
    ctx.body = { success: false, message: 'Username already exists' };
    return;
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const [result] = await pool.query(
    'INSERT INTO users (username, password, role) VALUES (?, ?, ?)',
    [username, hashedPassword, 'user']
  ) as any;

  const userId = result.insertId;
  const role = 'user' as const;
  const token = generateToken({ id: userId, username, role });
  const scopes = getScopesForRole(role);

  ctx.status = 201;
  ctx.body = {
    success: true,
    data: {
      token,
      user: { id: userId, username, role, scopes },
      _links: {
        self: { href: '/api/auth/me' },
        currencies: { href: '/api/currencies' },
        rates: { href: '/api/rates' },
        convert: { href: '/api/convert', method: 'POST' },
      },
    },
  };
});

router.post('/auth/login', async (ctx) => {
  const { username, password } = ctx.request.body as any;

  if (!username || !password) {
    ctx.status = 400;
    ctx.body = { success: false, message: 'Missing required fields' };
    return;
  }

  const pool = getPool();
  const [rows] = await pool.query('SELECT * FROM users WHERE username = ?', [username]) as any;

  if (rows.length === 0) {
    ctx.status = 401;
    ctx.body = { success: false, message: 'Invalid credentials' };
    return;
  }

  const user = rows[0];
  const validPassword = await bcrypt.compare(password, user.password);

  if (!validPassword) {
    ctx.status = 401;
    ctx.body = { success: false, message: 'Invalid credentials' };
    return;
  }

  const token = generateToken({ id: user.id, username: user.username, role: user.role });
  const scopes = getScopesForRole(user.role);

  ctx.body = {
    success: true,
    data: {
      token,
      user: { id: user.id, username: user.username, role: user.role, scopes },
      _links: {
        self: { href: '/api/auth/me' },
        currencies: { href: '/api/currencies' },
        rates: { href: '/api/rates' },
        convert: { href: '/api/convert', method: 'POST' },
        ...(user.role === 'admin' ? { securityLogs: { href: '/api/security-logs' } } : {}),
      },
    },
  };
});

router.get('/auth/me', async (ctx) => {
  const authHeader = ctx.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    ctx.status = 401;
    ctx.body = { success: false, message: 'Not authenticated' };
    return;
  }

  try {
    const decoded = verifyToken(authHeader.split(' ')[1]);
    const pool = getPool();
    const [rows] = await pool.query('SELECT id, username, role, created_at FROM users WHERE id = ?', [decoded.id]) as any;

    if (rows.length === 0) {
      ctx.status = 401;
      ctx.body = { success: false, message: 'User not found' };
      return;
    }

    const user = rows[0];
    const scopes = getScopesForRole(user.role);
    ctx.body = {
      success: true,
      data: {
        id: user.id, username: user.username, role: user.role, scopes, created_at: user.created_at,
        _links: {
          self: { href: '/api/auth/me' },
          currencies: { href: '/api/currencies' },
          rates: { href: '/api/rates' },
          conversions: { href: '/api/conversions' },
          convert: { href: '/api/convert', method: 'POST' },
        },
      },
    };
  } catch {
    ctx.status = 401;
    ctx.body = { success: false, message: 'Invalid token' };
  }
});

export default router;
