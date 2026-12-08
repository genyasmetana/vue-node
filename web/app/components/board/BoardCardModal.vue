<script setup lang="ts">
const store = useBoard();
const toast = useToast();

const state = reactive({ title: '', description: '', dueAt: '' });
const form = useTemplateRef('form');
const formError = ref('');
const saving = ref(false);
const deleting = ref(false);

const open = computed({
  get: () => store.openedCard.value !== undefined,
  set: (value) => {
    if (!value) {
      store.closeCard();
    }
  },
});

watch(
  () => store.openedCard.value?.id,
  () => {
    const card = store.openedCard.value;
    if (card) {
      state.title = card.title;
      state.description = card.description ?? '';
      state.dueAt = toDateTimeInput(card.dueAt);
      formError.value = '';
    }
  },
  { immediate: true },
);

async function onSubmit() {
  const card = store.openedCard.value;
  if (!card) {
    return;
  }
  saving.value = true;
  formError.value = '';
  try {
    await store.saveCard(card.id, {
      title: state.title,
      description: state.description,
      dueAt: fromDateTimeInput(state.dueAt),
    });
    store.closeCard();
  } catch (error) {
    const fieldErrors = getFieldErrors(error);
    if (fieldErrors.length) {
      form.value?.setErrors(fieldErrors);
    } else {
      formError.value = getErrorMessage(error);
    }
  } finally {
    saving.value = false;
  }
}

async function onDelete() {
  const card = store.openedCard.value;
  if (!card) {
    return;
  }
  deleting.value = true;
  try {
    await store.deleteCard(card.id);
    store.closeCard();
  } catch (error) {
    toast.add({ title: 'Could not delete card', description: getErrorMessage(error), color: 'error' });
  } finally {
    deleting.value = false;
  }
}
</script>

<template>
  <UModal v-model:open="open" title="Card" :ui="{ content: 'max-w-lg' }">
    <template #body>
      <UForm ref="form" :state="state" :disabled="!store.canEdit.value" class="space-y-4" @submit="onSubmit">
        <UFormField label="Title" name="title">
          <UInput v-model="state.title" class="w-full" />
        </UFormField>
        <UFormField label="Description" name="description">
          <UTextarea v-model="state.description" :rows="5" autoresize class="w-full" />
        </UFormField>
        <UFormField label="Due date" name="dueAt">
          <div class="flex gap-2">
            <UInput v-model="state.dueAt" type="datetime-local" class="flex-1" />
            <UButton v-if="state.dueAt && store.canEdit.value" variant="ghost" color="neutral" icon="i-lucide-x" @click="state.dueAt = ''">
              Clear
            </UButton>
          </div>
        </UFormField>

        <UAlert v-if="formError" color="error" variant="subtle" :description="formError" />

        <div v-if="!store.canEdit.value" class="flex justify-end">
          <UButton variant="ghost" color="neutral" @click="store.closeCard()">Close</UButton>
        </div>
        <div v-else class="flex justify-between gap-2">
          <UButton color="error" variant="ghost" icon="i-lucide-trash-2" :loading="deleting" @click="onDelete">
            Delete
          </UButton>
          <div class="flex gap-2">
            <UButton variant="ghost" color="neutral" @click="store.closeCard()">Cancel</UButton>
            <UButton type="submit" :loading="saving">Save</UButton>
          </div>
        </div>
      </UForm>
    </template>
  </UModal>
</template>
