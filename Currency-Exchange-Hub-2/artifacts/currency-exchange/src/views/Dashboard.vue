<template>
  <AppLayout>
    <div class="mb-10">
      <h1 class="text-3xl font-bold text-foreground" data-testid="text-dashboard-title">Dashboard</h1>
      <p class="text-muted-foreground mt-2 text-lg">Overview of your currency exchange workspace</p>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
      <div v-for="stat in statCards" :key="stat.title" class="bg-card border border-card-border rounded-2xl p-6 flex items-center gap-5 shadow-sm" :data-testid="stat.testId">
        <div :class="['w-14 h-14 rounded-2xl flex items-center justify-center shrink-0', stat.bg]">
          <component :is="stat.icon" :class="['w-7 h-7', stat.color]" />
        </div>
        <div>
          <p class="text-sm font-medium text-muted-foreground mb-1">{{ stat.title }}</p>
          <p class="text-2xl font-bold tracking-tight text-foreground">{{ stat.isString ? stat.value : stat.value }}</p>
        </div>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
      <div class="bg-card border border-card-border rounded-2xl shadow-sm flex flex-col">
        <div class="p-6 border-b border-border/50 flex items-center justify-between">
          <h2 class="text-lg font-bold">Popular Rates (USD Base)</h2>
          <router-link to="/rates" class="text-sm font-semibold text-primary hover:text-primary/80 transition-colors" data-testid="link-view-all-rates">View All →</router-link>
        </div>
        <div class="flex-1 p-2">
          <div v-if="loading" class="h-48 flex items-center justify-center text-muted-foreground">Loading...</div>
          <div v-else-if="usdRates.length === 0" class="h-48 flex items-center justify-center text-muted-foreground">No rates available</div>
          <div v-else class="divide-y divide-border/50">
            <div v-for="rate in usdRates" :key="rate.id" class="flex items-center justify-between p-4 hover:bg-muted/30 transition-colors rounded-xl mx-2" :data-testid="'rate-row-' + rate.target_currency_code">
              <div class="flex items-center gap-4">
                <div class="w-10 h-10 rounded-full bg-muted flex items-center justify-center text-xs font-bold text-foreground">
                  {{ rate.target_currency_code?.slice(0, 2) }}
                </div>
                <div>
                  <p class="font-semibold text-foreground">{{ rate.base_currency_code }} → {{ rate.target_currency_code }}</p>
                  <p class="text-xs text-muted-foreground mt-0.5">{{ rate.target_currency_name }}</p>
                </div>
              </div>
              <span class="font-mono text-lg font-bold text-foreground bg-muted/50 px-3 py-1 rounded-lg border border-border/50">
                {{ formatRate(rate.rate) }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div class="bg-card border border-card-border rounded-2xl shadow-sm flex flex-col">
        <div class="p-6 border-b border-border/50 flex items-center justify-between">
          <h2 class="text-lg font-bold">Quick Convert</h2>
          <router-link to="/converter" class="text-sm font-semibold text-primary hover:text-primary/80 transition-colors" data-testid="link-full-converter">Full Converter →</router-link>
        </div>
        <div class="p-6 space-y-6">
          <div class="space-y-2">
            <label class="text-sm font-semibold text-foreground">Amount</label>
            <input v-model.number="quickAmount" type="number" placeholder="Enter amount" class="input-field" data-testid="input-quick-amount" min="0" step="0.01" />
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div class="space-y-2">
              <label class="text-sm font-semibold text-foreground">From</label>
              <select v-model="quickFrom" class="input-field cursor-pointer" data-testid="select-quick-from">
                <option v-for="c in currencies" :key="c.code" :value="c.code">{{ c.code }} - {{ c.symbol }}</option>
              </select>
            </div>
            <div class="space-y-2">
              <label class="text-sm font-semibold text-foreground">To</label>
              <select v-model="quickTo" class="input-field cursor-pointer" data-testid="select-quick-to">
                <option v-for="c in currencies" :key="c.code" :value="c.code">{{ c.code }} - {{ c.symbol }}</option>
              </select>
            </div>
          </div>
          <button @click="handleQuickConvert" :disabled="!quickAmount || quickAmount <= 0" class="w-full h-12 bg-primary text-primary-foreground rounded-xl font-semibold hover:opacity-90 disabled:opacity-50 transition-all" data-testid="button-quick-convert">
            Convert Now
          </button>
          <div v-if="quickResult" class="bg-muted/50 rounded-xl p-6 text-center border border-border/50" data-testid="text-quick-result">
            <p class="text-sm font-medium text-muted-foreground mb-2">
              {{ quickResult.amount }} <span class="font-bold text-foreground">{{ quickResult.from }}</span> equals
            </p>
            <p class="text-4xl font-bold tracking-tight text-primary">
              {{ formatRate(quickResult.result) }} <span class="text-2xl">{{ quickResult.to }}</span>
            </p>
            <p class="text-xs font-medium text-muted-foreground mt-3">
              Rate: 1 {{ quickResult.from }} = {{ formatRate(quickResult.rate) }} {{ quickResult.to }}
            </p>
          </div>
        </div>
      </div>
    </div>
  </AppLayout>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import AppLayout from '../components/AppLayout.vue';
import { useAuthStore } from '../stores/auth';
import api from '../services/api';

const auth = useAuthStore();
const currencies = ref([]);
const rates = ref([]);
const conversions = ref([]);
const loading = ref(true);
const quickAmount = ref(null);
const quickFrom = ref('USD');
const quickTo = ref('EUR');
const quickResult = ref(null);

const usdRates = computed(() => rates.value.filter(r => r.base_currency_code === 'USD').slice(0, 8));

const statCards = computed(() => [
  { title: 'Currencies', value: currencies.value.length, icon: 'div', color: 'text-primary', bg: 'bg-primary/10', testId: 'stat-currencies' },
  { title: 'Exchange Rates', value: rates.value.length, icon: 'div', color: 'text-chart-2', bg: 'bg-chart-2/10', testId: 'stat-rates' },
  { title: 'Your Conversions', value: conversions.value.length, icon: 'div', color: 'text-chart-3', bg: 'bg-chart-3/10', testId: 'stat-conversions' },
  { title: 'Account', value: auth.user?.role || 'user', icon: 'div', color: 'text-chart-4', bg: 'bg-chart-4/10', isString: true, testId: 'stat-role' },
]);

function formatRate(val) {
  if (!val) return '0.00';
  const num = Number(val);
  if (num >= 100) return num.toFixed(2);
  if (num >= 1) return num.toFixed(4);
  return num.toFixed(6);
}

async function loadData() {
  loading.value = true;
  try {
    const [curRes, rateRes, convRes] = await Promise.all([
      api.get('/currencies', { params: { limit: 100 } }),
      api.get('/rates', { params: { limit: 100 } }),
      api.get('/conversions', { params: { limit: 100 } }),
    ]);
    currencies.value = curRes.data.data || [];
    rates.value = rateRes.data.data || [];
    conversions.value = convRes.data.data || [];
  } catch (err) {
    console.error('Failed to load dashboard data:', err);
  } finally {
    loading.value = false;
  }
}

async function handleQuickConvert() {
  try {
    const { data } = await api.post('/convert', { from: quickFrom.value, to: quickTo.value, amount: Number(quickAmount.value) });
    quickResult.value = data.data;
  } catch (err) {
    console.error('Conversion failed:', err);
  }
}

onMounted(loadData);
</script>

<style scoped>
@reference "../index.css";
.input-field {
  @apply w-full h-12 px-4 rounded-xl border-2 border-border bg-background text-foreground focus:outline-none focus:border-primary transition-all;
}
</style>
