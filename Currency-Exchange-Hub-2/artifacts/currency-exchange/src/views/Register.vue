<template>
  <div class="min-h-screen flex items-center justify-center p-4 bg-background">
    <div class="w-full max-w-md">
      <div class="text-center mb-8">
        <h1 class="text-3xl font-bold text-foreground" data-testid="text-register-title">Create Account</h1>
        <p class="text-muted-foreground mt-2">Sign up for CurrencyXchange</p>
      </div>

      <div class="bg-card border border-card-border rounded-2xl p-8 shadow-lg">
        <form @submit.prevent="handleRegister" class="space-y-5">
          <div class="space-y-1.5">
            <label class="text-sm font-semibold text-foreground">Username</label>
            <input v-model="username" type="text" class="input-field" placeholder="Choose a username" required data-testid="input-username" />
          </div>
          <div class="space-y-1.5">
            <label class="text-sm font-semibold text-foreground">Password</label>
            <input v-model="password" type="password" class="input-field" placeholder="Create a password" required data-testid="input-password" />
          </div>
          <div class="space-y-1.5">
            <label class="text-sm font-semibold text-foreground">Confirm Password</label>
            <input v-model="confirmPassword" type="password" class="input-field" placeholder="Confirm your password" required data-testid="input-confirm-password" />
          </div>

          <div v-if="errorMsg" class="flex items-center gap-2 text-sm text-destructive bg-destructive/10 px-4 py-3 rounded-xl border border-destructive/20">
            <p>{{ errorMsg }}</p>
          </div>

          <button type="submit" :disabled="loading" class="w-full h-12 bg-primary text-primary-foreground rounded-xl font-semibold hover:opacity-90 disabled:opacity-50 transition-all" data-testid="button-register">
            {{ loading ? 'Creating account...' : 'Create Account' }}
          </button>
        </form>

        <div class="mt-6 text-center text-sm text-muted-foreground">
          Already have an account?
          <router-link to="/login" class="text-primary font-semibold hover:underline">Sign in</router-link>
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
const confirmPassword = ref('');
const errorMsg = ref('');
const loading = ref(false);

async function handleRegister() {
  errorMsg.value = '';

  if (password.value !== confirmPassword.value) {
    errorMsg.value = 'Passwords do not match';
    return;
  }

  loading.value = true;
  try {
    const { data } = await api.post('/auth/register', { username: username.value, password: password.value });
    if (data.success) {
      auth.setAuth(data.data.token, data.data.user);
      router.push('/dashboard');
    }
  } catch (err) {
    errorMsg.value = err.response?.data?.message || 'Registration failed';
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
