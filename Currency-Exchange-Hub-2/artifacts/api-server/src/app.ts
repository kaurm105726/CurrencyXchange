import path from 'path';
import Koa from 'koa';
import cors from '@koa/cors';
import bodyParser from 'koa-bodyparser';
import router from './routes/index';
import { contentTypeMiddleware } from './middleware/contentType';
import { securityLogger } from './middleware/securityLogger';
import { etagMiddleware } from './middleware/etag';
import { createStaticMiddleware } from './middleware/staticFiles';

const app = new Koa();

app.use(cors());

app.use(bodyParser({
  enableTypes: ['json'],
  onerror: (err, ctx) => {
    ctx.throw(422, 'Invalid JSON in request body');
  }
}));

app.use(contentTypeMiddleware);
app.use(securityLogger);
app.use(etagMiddleware);

app.use(router.routes());
app.use(router.allowedMethods());

if (process.env.NODE_ENV === 'production') {
  const frontendDist = path.resolve(__dirname, '../../currency-exchange/dist/public');
  app.use(createStaticMiddleware(frontendDist));
}

export default app;
