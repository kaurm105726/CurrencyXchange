import Koa from 'koa';

export async function contentTypeMiddleware(ctx: Koa.Context, next: Koa.Next) {
  if (['POST', 'PUT', 'PATCH'].includes(ctx.method)) {
    const contentType = ctx.headers['content-type'];
    if (ctx.path.startsWith('/api/') && contentType && !contentType.includes('application/json')) {
      ctx.status = 415;
      ctx.body = { success: false, message: 'Content-Type must be application/json' };
      return;
    }
  }
  await next();
}
