<template>
  <nav class="bg-card border-b border-border sticky top-0 z-50" data-testid="navbar">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div class="flex items-center justify-between h-16">
        <div class="flex items-center gap-8">
          <router-link to="/dashboard" class="flex items-center gap-2 text-primary font-bold text-xl" data-testid="text-brand">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            CurrencyXchange
          </router-link>
          <div class="hidden md:flex items-center gap-1">
            <router-link to="/dashboard" class="nav-link" data-testid="nav-dashboard" active-class="nav-link-active">Dashboard</router-link>
            <router-link to="/converter" class="nav-link" data-testid="nav-converter" active-class="nav-link-active">Converter</router-link>
            <router-link to="/rates" class="nav-link" data-testid="nav-rates" active-class="nav-link-active">Exchange Rates</router-link>
            <router-link to="/history" class="nav-link" data-testid="nav-history" active-class="nav-link-active">History</router-link>
            <router-link v-if="auth.isAdmin" to="/currencies" class="nav-link" data-testid="nav-currencies" active-class="nav-link-active">Manage Currencies</router-link>
            <router-link v-if="auth.isAdmin" to="/security-logs" class="nav-link" data-testid="nav-security-logs" active-class="nav-link-active">Security Logs</router-link>
          </div>
        </div>
        <div class="flex items-center gap-4">
          <span class="text-sm text-foreground font-medium" data-testid="text-username">{{ auth.user?.username }}</span>
          <span v-if="auth.isAdmin" class="text-xs font-semibold px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20" data-testid="badge-admin">Admin</span>
          <button @click="handleLogout" class="text-sm text-muted-foreground hover:text-foreground transition-colors px-3 py-1.5 rounded-lg hover:bg-muted" data-testid="button-logout">
            Logout
          </button>
        </div>
      </div>
    </div>
  </nav>
</template>

<script setup>
import { useAuthStore } from '../stores/auth';
import { useRouter } from 'vue-router';

const auth = useAuthStore();
const router = useRouter();

function handleLogout() {
  auth.clearAuth();
  router.push('/login');
}
</script>

<style scoped>
@reference "../index.css";
.nav-link {
  @apply px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted transition-colors;
}
.nav-link-active {
  @apply text-primary bg-primary/5;
}
</style>
