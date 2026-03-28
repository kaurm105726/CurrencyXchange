<template>
  <AppLayout>
    <div class="mb-8 flex items-center justify-between">
      <div>
        <h1 class="text-3xl font-bold text-foreground">Manage Currencies</h1>
        <p class="text-muted-foreground mt-2">Add, edit, and remove currencies</p>
      </div>
      <button @click="showAddModal = true" class="h-10 px-5 bg-primary text-primary-foreground rounded-lg font-semibold hover:opacity-90 transition-all" data-testid="button-add-currency">
        + Add Currency
      </button>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      <div v-for="currency in currencies" :key="currency.id" class="bg-card border border-card-border rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow" :data-testid="'currency-card-' + currency.code">
        <div class="flex items-center justify-between mb-4">
          <div class="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center text-2xl font-bold text-primary">
            {{ currency.symbol }}
          </div>
          <div class="flex gap-2">
            <button @click="editCurrency(currency)" class="text-sm text-primary hover:underline" :data-testid="'button-edit-' + currency.code">Edit</button>
            <button @click="deleteCurrency(currency.id)" class="text-sm text-destructive hover:underline" :data-testid="'button-delete-' + currency.code">Delete</button>
          </div>
        </div>
        <h3 class="text-xl font-bold text-foreground">{{ currency.code }}</h3>
        <p class="text-sm text-muted-foreground mt-1">{{ currency.name }}</p>
      </div>
    </div>

    <div v-if="currencies.length === 0" class="text-center py-12 text-muted-foreground">No currencies found</div>

    <div v-if="showAddModal || showEditModal" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" @click.self="closeModal">
      <div class="bg-card border border-card-border rounded-2xl p-8 w-full max-w-md shadow-xl">
        <h2 class="text-xl font-bold text-foreground mb-6">{{ showEditModal ? 'Edit Currency' : 'Add Currency' }}</h2>
        <form @submit.prevent="showEditModal ? updateCurrency() : addCurrency()" class="space-y-4">
          <div class="space-y-1.5">
            <label class="text-sm font-semibold text-foreground">Code</label>
            <input v-model="form.code" type="text" class="input-field" placeholder="e.g. USD" required maxlength="10" data-testid="input-currency-code" />
          </div>
          <div class="space-y-1.5">
            <label class="text-sm font-semibold text-foreground">Name</label>
            <input v-model="form.name" type="text" class="input-field" placeholder="e.g. US Dollar" required data-testid="input-currency-name" />
          </div>
          <div class="space-y-1.5">
            <label class="text-sm font-semibold text-foreground">Symbol</label>
            <input v-model="form.symbol" type="text" class="input-field" placeholder="e.g. $" required maxlength="10" data-testid="input-currency-symbol" />
          </div>
          <div class="flex gap-3 pt-2">
            <button type="button" @click="closeModal" class="flex-1 h-10 rounded-lg border border-border text-foreground font-semibold hover:bg-muted transition-colors">Cancel</button>
            <button type="submit" class="flex-1 h-10 bg-primary text-primary-foreground rounded-lg font-semibold hover:opacity-90 transition-all" data-testid="button-save-currency">Save</button>
          </div>
        </form>
      </div>
    </div>
  </AppLayout>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import AppLayout from '../components/AppLayout.vue';
import api from '../services/api';

const currencies = ref([]);
const showAddModal = ref(false);
const showEditModal = ref(false);
const editingId = ref(null);
const form = ref({ code: '', name: '', symbol: '' });

function closeModal() {
  showAddModal.value = false;
  showEditModal.value = false;
  editingId.value = null;
  form.value = { code: '', name: '', symbol: '' };
}

function editCurrency(currency) {
  form.value = { code: currency.code, name: currency.name, symbol: currency.symbol };
  editingId.value = currency.id;
  showEditModal.value = true;
}

async function loadCurrencies() {
  try {
    const { data } = await api.get('/currencies', { params: { limit: 100 } });
    currencies.value = data.data || [];
  } catch (err) {
    console.error('Failed to load currencies:', err);
  }
}

async function addCurrency() {
  try {
    await api.post('/currencies', form.value);
    closeModal();
    await loadCurrencies();
  } catch (err) {
    alert(err.response?.data?.message || 'Failed to add currency');
  }
}

async function updateCurrency() {
  try {
    await api.put(`/currencies/${editingId.value}`, form.value);
    closeModal();
    await loadCurrencies();
  } catch (err) {
    alert(err.response?.data?.message || 'Failed to update currency');
  }
}

async function deleteCurrency(id) {
  if (!confirm('Are you sure you want to delete this currency?')) return;
  try {
    await api.delete(`/currencies/${id}`, { headers: { 'X-Confirm-Delete': 'true' } });
    await loadCurrencies();
  } catch (err) {
    alert(err.response?.data?.message || 'Failed to delete currency');
  }
}

onMounted(loadCurrencies);
</script>

<style scoped>
@reference "../index.css";
.input-field {
  @apply w-full h-10 px-4 rounded-lg border border-border bg-background text-foreground focus:outline-none focus:border-primary transition-all;
}
</style>
