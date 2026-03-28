<template>
  <div class="min-h-screen flex items-center justify-center p-4 bg-background">
    <div class="w-full max-w-md">
      <div class="text-center mb-8">
        <div class="w-16 h-16 rounded-2xl bg-primary flex items-center justify-center mx-auto mb-6">
          <svg class="w-8 h-8 text-primary-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <h1 class="text-3xl font-bold text-foreground" data-testid="text-login-title">Welcome Back</h1>
        <p class="text-muted-foreground mt-2">Sign in to your CurrencyXchange account</p>
      </div>

      <div class="bg-card border border-card-border rounded-2xl p-8 shadow-lg">
        <form @submit.prevent="handleLogin" class="space-y-5">
          <div class="space-y-1.5">
            <label class="text-sm font-semibold text-foreground">Username</label>
            <input v-model="username" type="text" class="input-field" placeholder="Enter your username" required data-testid="input-username" />
          </div>
          <div class="space-y-1.5">
            <label class="text-sm font-semibold text-foreground">Password</label>
            <input v-model="password" type="password" class="input-field" placeholder="Enter your password" required data-testid="input-password" />
          </div>

          <div v-if="errorMsg" class="flex items-center gap-2 text-sm text-destructive bg-destructive/10 px-4 py-3 rounded-xl border border-destructive/20" data-testid="text-error">
            <p>{{ errorMsg }}</p>
          </div>

          <button type="submit" :disabled="loading" class="w-full h-12 bg-primary text-primary-foreground rounded-xl font-semibold hover:opacity-90 disabled:opacity-50 transition-all flex items-center justify-center" data-testid="button-login">
            {{ loading ? 'Signing in...' : 'Sign In' }}
          </button>
        </form>

        <div class="mt-6 text-center text-sm text-muted-foreground">
          Don't have an account?
          <router-link to="/register" class="text-primary font-semibold hover:underline" data-testid="link-register">Create one</router-link>
        </div>

        <div class="mt-8 pt-6 border-t border-border/50 relative">
          <span class="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-card px-3 text-xs font-medium text-muted-foreground uppercase tracking-widest">Demo Accounts</span>
          <div class="grid grid-cols-2 gap-3">
            <button type="button" @click="fillDemo('admin', 'admin123')" class="h-10 text-xs font-semibold rounded-lg bg-muted/50 border border-border/50 text-foreground hover:bg-muted transition-colors" data-testid="button-demo-admin">
              Admin Demo
            </button>
            <button type="button" @click="fillDemo('demo', 'user123')" class="h-10 text-xs font-semibold rounded-lg bg-muted/50 border border-border/50 text-foreground hover:bg-muted transition-colors" data-testid="button-demo-user">
              User Demo
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth';
import api from '../services/api';

const router = useRouter();
const auth = useAuthStore();

const username = ref('');
const password = ref('');
const errorMsg = ref('');
const loading = ref(false);

function fillDemo(u, p) {
  username.value = u;
  password.value = p;
}

async function handleLogin() {
  errorMsg.value = '';
  loading.value = true;
  try {
    const { data } = await api.post('/auth/login', { username: username.value, password: password.value });
    if (data.success) {
      auth.setAuth(data.data.token, data.data.user);
      router.push('/dashboard');
    }
  } catch (err) {
    errorMsg.value = err.response?.data?.message || 'Invalid credentials';
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
@reference "../index.css";
.input-field {
  @apply w-full h-12 px-4 rounded-xl border-2 border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-all;
}
</style>
