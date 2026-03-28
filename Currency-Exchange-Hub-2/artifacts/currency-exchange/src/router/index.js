import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '../stores/auth';

import Login from '../views/Login.vue';
import Register from '../views/Register.vue';
import Dashboard from '../views/Dashboard.vue';
import Converter from '../views/Converter.vue';
import ExchangeRates from '../views/ExchangeRates.vue';
import History from '../views/History.vue';
import Currencies from '../views/Currencies.vue';
import SecurityLogs from '../views/SecurityLogs.vue';

const routes = [
  { path: '/', redirect: '/dashboard' },
  { path: '/login', name: 'Login', component: Login, meta: { guest: true } },
  { path: '/register', name: 'Register', component: Register, meta: { guest: true } },
  { path: '/dashboard', name: 'Dashboard', component: Dashboard, meta: { requiresAuth: true } },
  { path: '/converter', name: 'Converter', component: Converter, meta: { requiresAuth: true } },
  { path: '/rates', name: 'ExchangeRates', component: ExchangeRates, meta: { requiresAuth: true } },
  { path: '/history', name: 'History', component: History, meta: { requiresAuth: true } },
  { path: '/currencies', name: 'Currencies', component: Currencies, meta: { requiresAuth: true, requiresAdmin: true } },
  { path: '/security-logs', name: 'SecurityLogs', component: SecurityLogs, meta: { requiresAuth: true, requiresAdmin: true } },
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});

router.beforeEach((to, from, next) => {
  const auth = useAuthStore();

  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    next('/login');
  } else if (to.meta.guest && auth.isAuthenticated) {
    next('/dashboard');
  } else if (to.meta.requiresAdmin && !auth.isAdmin) {
    next('/dashboard');
  } else {
    next();
  }
});

export default router;
