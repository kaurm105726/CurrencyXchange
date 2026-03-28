import Koa from 'koa';
import crypto from 'crypto';

export async function etagMiddleware(ctx: Koa.Context, next: Koa.Next) {
  await next();

  if (ctx.method === 'GET' && ctx.body && ctx.status === 200) {
    const bodyStr = JSON.stringify(ctx.body);
    const hash = crypto.createHash('md5').update(bodyStr).digest('hex');
    const etag = `"${hash}"`;

    ctx.set('ETag', etag);
    ctx.set('Cache-Control', 'no-cache');

    const ifNoneMatch = ctx.headers['if-none-match'];
    if (ifNoneMatch && ifNoneMatch === etag) {
      ctx.status = 304;
      ctx.body = null;
    }
  }
}
