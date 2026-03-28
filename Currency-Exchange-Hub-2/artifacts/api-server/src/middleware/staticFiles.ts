import path from 'path';
import fs from 'fs';
import type { Middleware } from 'koa';

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.eot': 'application/vnd.ms-fontobject',
  '.webp': 'image/webp',
  '.map': 'application/json',
};

export function createStaticMiddleware(root: string): Middleware {
  const resolvedRoot = path.resolve(root);

  return async (ctx, next) => {
    if (ctx.method !== 'GET' && ctx.method !== 'HEAD') {
      return next();
    }

    if (ctx.path.startsWith('/api')) {
      return next();
    }

    const decodedPath = decodeURIComponent(ctx.path);
    const normalizedPath = path.normalize(decodedPath).replace(/^(\.\.[/\\])+/, '');
    let filePath = path.resolve(resolvedRoot, '.' + path.sep + normalizedPath);

    if (!filePath.startsWith(resolvedRoot + path.sep) && filePath !== resolvedRoot) {
      return next();
    }

    try {
      const stat = fs.statSync(filePath);
      if (stat.isDirectory()) {
        filePath = path.join(filePath, 'index.html');
      }
    } catch {
      filePath = path.join(resolvedRoot, 'index.html');
    }

    try {
      if (!filePath.startsWith(resolvedRoot + path.sep) && filePath !== resolvedRoot) {
        return next();
      }
      const stat = fs.statSync(filePath);
      if (stat.isFile()) {
        const ext = path.extname(filePath).toLowerCase();
        ctx.type = MIME_TYPES[ext] || 'application/octet-stream';
        ctx.body = fs.createReadStream(filePath);
        return;
      }
    } catch {
      // fall through
    }

    return next();
  };
}
