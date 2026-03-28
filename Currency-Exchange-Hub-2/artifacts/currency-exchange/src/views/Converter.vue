<template>
  <AppLayout>
    <div class="max-w-2xl mx-auto">
      <div class="mb-8">
        <h1 class="text-3xl font-bold text-foreground">Currency Converter</h1>
        <p class="text-muted-foreground mt-2">Convert between currencies using live exchange rates</p>
      </div>

      <div class="bg-card border border-card-border rounded-2xl p-8 shadow-sm">
        <div class="space-y-6">
          <div class="space-y-2">
            <label class="text-sm font-semibold text-foreground">Amount</label>
            <input v-model.number="amount" type="number" placeholder="Enter amount" class="w-full h-14 px-5 text-2xl rounded-xl border-2 border-border bg-background text-foreground focus:outline-none focus:border-primary transition-all" data-testid="input-amount" min="0" step="0.01" />
          </div>

          <div class="grid grid-cols-[1fr,auto,1fr] gap-4 items-end">
            <div class="space-y-2">
              <label class="text-sm font-semibold text-foreground">From</label>
              <select v-model="fromCurrency" class="input-field cursor-pointer" data-testid="select-from">
                <option v-for="c in currencies" :key="c.code" :value="c.code">{{ c.code }} - {{ c.name }}</option>
              </select>
            </div>
            <button @click="swapCurrencies" class="w-12 h-12 rounded-xl border-2 border-border bg-muted flex items-center justify-center hover:bg-accent transition-colors" data-testid="button-swap">
              ⇄
            </button>
            <div class="space-y-2">
              <label class="text-sm font-semibold text-foreground">To</label>
              <select v-model="toCurrency" class="input-field cursor-pointer" data-testid="select-to">
                <option v-for="c in currencies" :key="c.code" :value="c.code">{{ c.code }} - {{ c.name }}</option>
              </select>
            </div>
          </div>

          <button @click="handleConvert" :disabled="!amount || amount <= 0 || converting" class="w-full h-14 bg-primary text-primary-foreground rounded-xl text-lg font-semibold hover:opacity-90 disabled:opacity-50 transition-all" data-testid="button-convert">
            {{ converting ? 'Converting...' : 'Convert' }}
          </button>

          <div v-if="error" class="text-sm text-destructive bg-destructive/10 px-4 py-3 rounded-xl border border-destructive/20">{{ error }}</div>

          <div v-if="result" class="bg-muted/50 rounded-xl p-8 text-center border border-border/50" data-testid="text-result">
            <p class="text-lg text-muted-foreground mb-3">
              {{ result.amount }} <span class="font-bold text-foreground">{{ result.from }}</span> =
            </p>
            <p class="text-5xl font-bold tracking-tight text-primary mb-3">
              {{ formatRate(result.result) }} <span class="text-3xl">{{ result.to }}</span>
            </p>
            <p class="text-sm text-muted-foreground">
              Exchange Rate: 1 {{ result.from }} = {{ formatRate(result.rate) }} {{ result.to }}
            </p>
          </div>
        </div>
      </div>
    </div>
  </AppLayout>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import AppLayout from '../components/AppLayout.vue';
import api from '../services/api';

const currencies = ref([]);
const amount = ref(null);
const fromCurrency = ref('USD');
const toCurrency = ref('EUR');
const result = ref(null);
const error = ref('');
const converting = ref(false);

function formatRate(val) {
  if (!val) return '0.00';
  const num = Number(val);
  if (num >= 100) return num.toFixed(2);
  if (num >= 1) return num.toFixed(4);
  return num.toFixed(6);
}

function swapCurrencies() {
  const temp = fromCurrency.value;
  fromCurrency.value = toCurrency.value;
  toCurrency.value = temp;
}

async function handleConvert() {
  error.value = '';
  result.value = null;
  converting.value = true;
  try {
    const { data } = await api.post('/convert', { from: fromCurrency.value, to: toCurrency.value, amount: Number(amount.value) });
    result.value = data.data;
  } catch (err) {
    error.value = err.response?.data?.message || 'Conversion failed';
  } finally {
    converting.value = false;
  }
}

onMounted(async () => {
  try {
    const { data } = await api.get('/currencies', { params: { limit: 100 } });
    currencies.value = data.data || [];
  } catch (err) {
    console.error('Failed to load currencies:', err);
  }
});
</script>

<style scoped>
@reference "../index.css";
.input-field {
  @apply w-full h-12 px-4 rounded-xl border-2 border-border bg-background text-foreground focus:outline-none focus:border-primary transition-all;
}
</style>
