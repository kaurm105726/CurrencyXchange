<template>
  <AppLayout>
    <div class="mb-8">
      <h1 class="text-3xl font-bold text-foreground">Conversion History</h1>
      <p class="text-muted-foreground mt-2">View your past currency conversions</p>
    </div>

    <div class="bg-card border border-card-border rounded-2xl shadow-sm overflow-hidden">
      <div v-if="conversions.length > 0" class="overflow-x-auto">
        <table class="w-full" data-testid="history-table">
          <thead>
            <tr class="border-b border-border bg-muted/30">
              <th class="text-left px-6 py-4 text-sm font-semibold text-muted-foreground">From</th>
              <th class="text-left px-6 py-4 text-sm font-semibold text-muted-foreground">To</th>
              <th class="text-right px-6 py-4 text-sm font-semibold text-muted-foreground">Amount</th>
              <th class="text-right px-6 py-4 text-sm font-semibold text-muted-foreground">Result</th>
              <th class="text-right px-6 py-4 text-sm font-semibold text-muted-foreground">Rate Used</th>
              <th class="text-right px-6 py-4 text-sm font-semibold text-muted-foreground">Date</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="conv in conversions" :key="conv.id" class="border-b border-border/50 hover:bg-muted/20 transition-colors">
              <td class="px-6 py-4 font-semibold text-foreground">{{ conv.from_currency }}</td>
              <td class="px-6 py-4 font-semibold text-foreground">{{ conv.to_currency }}</td>
              <td class="px-6 py-4 text-right font-mono">{{ Number(conv.amount).toLocaleString() }}</td>
              <td class="px-6 py-4 text-right font-mono font-bold text-primary">{{ Number(conv.result).toLocaleString() }}</td>
              <td class="px-6 py-4 text-right font-mono text-muted-foreground">{{ formatRate(conv.rate_used) }}</td>
              <td class="px-6 py-4 text-right text-sm text-muted-foreground">{{ formatDate(conv.created_at) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-else class="p-12 text-center">
        <p class="text-muted-foreground mb-4">No conversion history yet</p>
        <router-link to="/converter" class="text-primary font-semibold hover:underline">Make your first conversion →</router-link>
      </div>
    </div>
  </AppLayout>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import AppLayout from '../components/AppLayout.vue';
import api from '../services/api';

const conversions = ref([]);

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

onMounted(async () => {
  try {
    const { data } = await api.get('/conversions', { params: { limit: 100 } });
    conversions.value = data.data || [];
  } catch (err) {
    console.error('Failed to load history:', err);
  }
});
</script>
