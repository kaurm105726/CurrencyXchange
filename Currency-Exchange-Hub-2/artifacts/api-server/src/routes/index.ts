import Router from '@koa/router';
import authRoutes from './auth';
import currencyRoutes from './currencies';
import rateRoutes from './rates';
import conversionRoutes from './conversions';
import securityLogRoutes from './securityLogs';

const router = new Router({ prefix: '/api' });

router.get('/healthz', async (ctx) => {
  ctx.body = {
    status: 'ok',
    _links: {
      currencies: { href: '/api/currencies' },
      rates: { href: '/api/rates' },
      convert: { href: '/api/convert', method: 'POST' },
      auth: { href: '/api/auth/login', method: 'POST' },
    },
  };
});

router.use(authRoutes.routes(), authRoutes.allowedMethods());
router.use(currencyRoutes.routes(), currencyRoutes.allowedMethods());
router.use(rateRoutes.routes(), rateRoutes.allowedMethods());
router.use(conversionRoutes.routes(), conversionRoutes.allowedMethods());
router.use(securityLogRoutes.routes(), securityLogRoutes.allowedMethods());

export default router;
