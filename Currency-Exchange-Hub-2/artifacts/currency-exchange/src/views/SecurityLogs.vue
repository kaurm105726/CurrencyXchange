<template>
  <AppLayout>
    <div class="mb-8">
      <h1 class="text-3xl font-bold text-foreground">Security Logs</h1>
      <p class="text-muted-foreground mt-2">Monitor authentication and access events</p>
    </div>

    <div class="bg-card border border-card-border rounded-2xl shadow-sm overflow-hidden">
      <div v-if="logs.length > 0" class="overflow-x-auto">
        <table class="w-full" data-testid="security-logs-table">
          <thead>
            <tr class="border-b border-border bg-muted/30">
              <th class="text-left px-6 py-4 text-sm font-semibold text-muted-foreground">Event</th>
              <th class="text-left px-6 py-4 text-sm font-semibold text-muted-foreground">User</th>
              <th class="text-left px-6 py-4 text-sm font-semibold text-muted-foreground">Method</th>
              <th class="text-left px-6 py-4 text-sm font-semibold text-muted-foreground">Path</th>
              <th class="text-center px-6 py-4 text-sm font-semibold text-muted-foreground">Status</th>
              <th class="text-left px-6 py-4 text-sm font-semibold text-muted-foreground">IP</th>
              <th class="text-right px-6 py-4 text-sm font-semibold text-muted-foreground">Date</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="log in logs" :key="log.id" class="border-b border-border/50 hover:bg-muted/20 transition-colors">
              <td class="px-6 py-4">
                <span :class="eventClass(log.event_type)" class="text-xs font-semibold px-2.5 py-1 rounded-full">
                  {{ log.event_type }}
                </span>
              </td>
              <td class="px-6 py-4 font-medium text-foreground">{{ log.username || '—' }}</td>
              <td class="px-6 py-4 font-mono text-sm text-muted-foreground">{{ log.method }}</td>
              <td class="px-6 py-4 font-mono text-sm text-muted-foreground">{{ log.path }}</td>
              <td class="px-6 py-4 text-center">
                <span :class="statusClass(log.status_code)" class="font-mono text-sm font-semibold">
                  {{ log.status_code }}
                </span>
              </td>
              <td class="px-6 py-4 text-sm text-muted-foreground">{{ log.ip_address }}</td>
              <td class="px-6 py-4 text-right text-sm text-muted-foreground">{{ formatDate(log.created_at) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-else class="p-12 text-center">
        <p class="text-muted-foreground">No security events recorded yet</p>
      </div>
    </div>
  </AppLayout>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import AppLayout from '../components/AppLayout.vue';
import api from '../services/api';

const logs = ref([]);

function eventClass(type) {
  const classes = {
    login: 'bg-green-100 text-green-800',
    register: 'bg-blue-100 text-blue-800',
    unauthorised: 'bg-red-100 text-red-800',
    forbidden: 'bg-orange-100 text-orange-800',
    delete: 'bg-red-100 text-red-700',
  };
  return classes[type] || 'bg-gray-100 text-gray-800';
}

function statusClass(code) {
  if (code >= 200 && code < 300) return 'text-green-600';
  if (code >= 400 && code < 500) return 'text-red-500';
  return 'text-muted-foreground';
}

function formatDate(d) {
  if (!d) return '';
  return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

onMounted(async () => {
  try {
    const { data } = await api.get('/security-logs', { params: { limit: 100 } });
    logs.value = data.data || [];
  } catch (err) {
    console.error('Failed to load security logs:', err);
  }
});
</script>
