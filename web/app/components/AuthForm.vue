<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui';

interface Field {
  name: string;
  label: string;
  type?: string;
  autocomplete?: string;
  help?: string;
}

const props = defineProps<{
  title: string;
  submitLabel: string;
  fields: Field[];
  submit: (values: Record<string, string>) => Promise<void>;
}>();

const state = reactive<Record<string, string>>(Object.fromEntries(props.fields.map((f) => [f.name, ''])));
const form = useTemplateRef('form');
const formError = ref('');
const submitting = ref(false);

async function onSubmit(event: FormSubmitEvent<Record<string, string>>) {
  submitting.value = true;
  formError.value = '';
  try {
    await props.submit(event.data);
  } catch (error) {
    const fieldErrors = getFieldErrors(error);
    if (fieldErrors.length) {
      form.value?.setErrors(fieldErrors);
    } else {
      formError.value = getErrorMessage(error);
    }
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <UContainer class="flex justify-center py-16">
    <UCard class="w-full max-w-sm">
      <template #header>
        <h1 class="text-xl font-semibold">{{ title }}</h1>
      </template>

      <UForm ref="form" :state="state" class="space-y-4" @submit="onSubmit">
        <UFormField v-for="field in fields" :key="field.name" :label="field.label" :name="field.name" :help="field.help">
          <UInput
            v-model="state[field.name]"
            :type="field.type ?? 'text'"
            :autocomplete="field.autocomplete"
            class="w-full"
          />
        </UFormField>

        <UAlert v-if="formError" color="error" variant="subtle" :description="formError" />

        <UButton type="submit" block :loading="submitting">{{ submitLabel }}</UButton>
      </UForm>

      <template #footer>
        <slot name="footer" />
      </template>
    </UCard>
  </UContainer>
</template>
