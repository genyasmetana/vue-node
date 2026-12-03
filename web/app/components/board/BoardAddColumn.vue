<script setup lang="ts">
const store = useBoard();
const toast = useToast();

const adding = ref(false);
const title = ref('');
const saving = ref(false);

async function submit() {
  if (!title.value.trim()) {
    return;
  }
  saving.value = true;
  try {
    await store.createColumn(title.value);
    title.value = '';
  } catch (error) {
    toast.add({ title: 'Could not add column', description: getErrorMessage(error), color: 'error' });
  } finally {
    saving.value = false;
  }
}

function cancel() {
  adding.value = false;
  title.value = '';
}
</script>

<template>
  <div class="w-72 shrink-0">
    <UButton v-if="!adding" icon="i-lucide-plus" variant="soft" color="neutral" block @click="adding = true">
      Add column
    </UButton>
    <form v-else class="space-y-2 rounded-lg bg-elevated p-3" @submit.prevent="submit">
      <UInput v-model="title" placeholder="Column title" autofocus class="w-full" @keydown.esc="cancel" />
      <div class="flex gap-2">
        <UButton type="submit" size="sm" :loading="saving">Add</UButton>
        <UButton size="sm" variant="ghost" color="neutral" @click="cancel">Cancel</UButton>
      </div>
    </form>
  </div>
</template>
