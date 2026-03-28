<template>
  <AppLayout>
    <div class="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h1 class="text-3xl font-bold text-foreground">Exchange Rates</h1>
        <p class="text-muted-foreground mt-2">Browse and manage exchange rates</p>
      </div>
      <input v-model="search" type="search" placeholder="Search rates..." class="w-full sm:w-72 h-10 px-4 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:border-primary transition-all" data-testid="input-search" />
    </div>

    <div v-if="auth.isAdmin" class="bg-card border border-card-border rounded-2xl p-6 mb-8 shadow-sm">
      <h2 class="text-lg font-bold mb-4">Add Exchange Rate</h2>
      <div class="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <select v-model="newRate.base" class="h-10 px-3 rounded-lg border border-border bg-background text-foreground" data-testid="select-new-base">
          <option value="">Base Currency</option>
          <option v-for="c in currencies" :key="c.code" :value="c.code">{{ c.code }}</option>
        </select>
        <select v-model="newRate.target" class="h-10 px-3 rounded-lg border border-border bg-background text-foreground" data-testid="select-new-target">
          <option value="">Target Currency</option>
          <option v-for="c in currencies" :key="c.code" :value="c.code">{{ c.code }}</option>
        </select>
        <input v-model.number="newRate.rate" type="number" step="0.0001" min="0" placeholder="Rate" class="h-10 px-3 rounded-lg border border-border bg-background text-foreground" data-testid="input-new-rate" />
        <button @click="addRate" class="h-10 bg-primary text-primary-foreground rounded-lg font-semibold hover:opacity-90 transition-all" data-testid="button-add-rate">Add Rate</button>
      </div>
    </div>

    <div class="bg-card border border-card-border rounded-2xl shadow-sm overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full" data-testid="rates-table">
          <thead>
            <tr class="border-b border-border bg-muted/30">
              <th class="text-left px-6 py-4 text-sm font-semibold text-muted-foreground">Base</th>
              <th class="text-left px-6 py-4 text-sm font-semibold text-muted-foreground">Target</th>
              <th class="text-right px-6 py-4 text-sm font-semibold text-muted-foreground">Rate</th>
              <th class="text-right px-6 py-4 text-sm font-semibold text-muted-foreground">Inverse</th>
              <th class="text-right px-6 py-4 text-sm font-semibold text-muted-foreground">Updated</th>
              <th v-if="auth.isAdmin" class="text-right px-6 py-4 text-sm font-semibold text-muted-foreground">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="rate in filteredRates" :key="rate.id" class="border-b border-border/50 hover:bg-muted/20 transition-colors" :data-testid="'rate-row-' + rate.id">
              <td class="px-6 py-4">
                <div class="font-semibold text-foreground">{{ rate.base_currency_code }}</div>
                <div class="text-xs text-muted-foreground">{{ rate.base_currency_name }}</div>
              </td>
              <td class="px-6 py-4">
                <div class="font-semibold text-foreground">{{ rate.target_currency_code }}</div>
                <div class="text-xs text-muted-foreground">{{ rate.target_currency_name }}</div>
              </td>
              <td class="px-6 py-4 text-right font-mono font-bold text-foreground">{{ formatRate(rate.rate) }}</td>
              <td class="px-6 py-4 text-right font-mono text-muted-foreground">{{ formatRate(1 / Number(rate.rate)) }}</td>
              <td class="px-6 py-4 text-right text-sm text-muted-foreground">{{ formatDate(rate.updated_at) }}</td>
              <td v-if="auth.isAdmin" class="px-6 py-4 text-right">
                <button @click="deleteRate(rate.id)" class="text-sm text-destructive hover:underline" :data-testid="'button-delete-rate-' + rate.id">Delete</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-if="filteredRates.length === 0" class="p-12 text-center text-muted-foreground">No exchange rates found</div>
    </div>
  </AppLayout>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import AppLayout from '../components/AppLayout.vue';
import { useAuthStore } from '../stores/auth';
import api from '../services/api';

const auth = useAuthStore();
const rates = ref([]);
const currencies = ref([]);
const search = ref('');
const newRate = ref({ base: '', target: '', rate: null });

const filteredRates = computed(() => {
  if (!search.value) return rates.value;
  const s = search.value.toUpperCase();
  return rates.value.filter(r =>
    r.base_currency_code?.includes(s) || r.target_currency_code?.includes(s) ||
    r.base_currency_name?.toUpperCase().includes(s) || r.target_currency_name?.toUpperCase().includes(s)
  );
});

function formatRate(val) {
  if (!val) return '0.00';
  const num = Number(val);
  if (num >= 100) return num.toFixed(2);
  if (num >= 1) return num.toFixed(4);
  return num.toFixed(6);
}

function formatDate(d) {
  if (!d) return '';
  return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

async function loadData() {
  try {
    const [rateRes, curRes] = await Promise.all([
      api.get('/rates', { params: { limit: 100 } }),
      api.get('/currencies', { params: { limit: 100 } }),
    ]);
    rates.value = rateRes.data.data || [];
    currencies.value = curRes.data.data || [];
  } catch (err) {
    console.error('Failed to load rates:', err);
  }
}

async function addRate() {
  if (!newRate.value.base || !newRate.value.target || !newRate.value.rate) return;
  try {
    await api.post('/rates', {
      base_currency_code: newRate.value.base,
      target_currency_code: newRate.value.target,
      rate: newRate.value.rate,
    });
    newRate.value = { base: '', target: '', rate: null };
    await loadData();
  } catch (err) {
    alert(err.response?.data?.message || 'Failed to add rate');
  }
}

async function deleteRate(id) {
  if (!confirm('Are you sure you want to delete this exchange rate?')) return;
  try {
    await api.delete(`/rates/${id}`, { headers: { 'X-Confirm-Delete': 'true' } });
    await loadData();
  } catch (err) {
    alert(err.response?.data?.message || 'Failed to delete rate');
  }
}

onMounted(loadData);
</script>
