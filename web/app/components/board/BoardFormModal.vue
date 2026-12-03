<script setup lang="ts">
import type { Board } from '~/types/models';

const props = defineProps<{ board?: Board }>();
const emit = defineEmits<{ saved: [board: Board] }>();
const open = defineModel<boolean>('open', { required: true });

const { $api } = useNuxtApp();
const state = reactive({ title: '' });
const form = useTemplateRef('form');
const formError = ref('');
const saving = ref(false);

watch(open, (isOpen) => {
  if (isOpen) {
    state.title = props.board?.title ?? '';
    formError.value = '';
  }
});

async function onSubmit() {
  saving.value = true;
  formError.value = '';
  try {
    const board = props.board
      ? await $api<Board>(`/api/boards/${props.board.id}`, { method: 'PATCH', body: state })
      : await $api<Board>('/api/boards', { method: 'POST', body: state });
    emit('saved', board);
    open.value = false;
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
</script>

<template>
  <UModal v-model:open="open" :title="board ? 'Rename board' : 'New board'">
    <template #body>
      <UForm ref="form" :state="state" class="space-y-4" @submit="onSubmit">
        <UFormField label="Title" name="title">
          <UInput v-model="state.title" autofocus class="w-full" />
        </UFormField>

        <UAlert v-if="formError" color="error" variant="subtle" :description="formError" />

        <div class="flex justify-end gap-2">
          <UButton variant="ghost" color="neutral" @click="open = false">Cancel</UButton>
          <UButton type="submit" :loading="saving">{{ board ? 'Save' : 'Create' }}</UButton>
        </div>
      </UForm>
    </template>
  </UModal>
</template>
