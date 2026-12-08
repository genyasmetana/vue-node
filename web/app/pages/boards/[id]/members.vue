<script setup lang="ts">
import type { SelectItem } from '@nuxt/ui';
import type { AddMemberInput, BoardDetail, Member, UpdateMemberInput } from '~/types/models';

const route = useRoute();
const boardId = route.params.id as string;
const { $api } = useNuxtApp();
const toast = useToast();
const auth = useAuthStore();

const [{ data: board, error }, { data: members, refresh: refreshMembers }] = await Promise.all([
  useAsyncData(`board-info:${boardId}`, () => $api<BoardDetail>(`/api/boards/${boardId}`)),
  useAsyncData(`members:${boardId}`, () => $api<Member[]>(`/api/boards/${boardId}/members`), { default: (): Member[] => [] }),
]);

useHead(() => ({ title: board.value ? `Members · ${board.value.title}` : 'Members' }));

const isOwner = computed(() => board.value?.role === 'owner');

const roleItems: SelectItem[] = [
  { label: ROLE_LABELS.editor, value: 'editor' },
  { label: ROLE_LABELS.viewer, value: 'viewer' },
];

const addState = reactive<AddMemberInput>({ email: '', role: 'editor' });
const addForm = useTemplateRef('addForm');
const addError = ref('');
const adding = ref(false);

async function addMember() {
  adding.value = true;
  addError.value = '';
  try {
    const member = await $api<Member>(`/api/boards/${boardId}/members`, { method: 'POST', body: addState });
    members.value.push(member);
    addState.email = '';
    toast.add({ title: `${member.name} added as ${ROLE_LABELS[member.role]}`, color: 'success' });
  } catch (e) {
    const fieldErrors = getFieldErrors(e);
    if (fieldErrors.length) {
      addForm.value?.setErrors(fieldErrors);
    } else {
      addError.value = getErrorMessage(e);
    }
  } finally {
    adding.value = false;
  }
}

async function changeRole(member: Member, role: UpdateMemberInput['role']) {
  if (role === member.role) {
    return;
  }
  try {
    const updated = await $api<Member>(`/api/boards/${boardId}/members/${member.userId}`, {
      method: 'PATCH',
      body: { role } satisfies UpdateMemberInput,
    });
    Object.assign(member, updated);
  } catch (e) {
    toast.add({ title: 'Could not change role', description: getErrorMessage(e), color: 'error' });
    await refreshMembers();
  }
}

const removeOpen = ref(false);
const removing = ref<Member>();
const removeLoading = ref(false);
const isLeaving = computed(() => removing.value?.userId === auth.user?.id);

function askRemove(member: Member) {
  removing.value = member;
  removeOpen.value = true;
}

async function confirmRemove() {
  const member = removing.value;
  if (!member) {
    return;
  }
  removeLoading.value = true;
  try {
    await $api(`/api/boards/${boardId}/members/${member.userId}`, { method: 'DELETE' });
    removeOpen.value = false;
    if (isLeaving.value) {
      toast.add({ title: `You left “${board.value?.title}”`, color: 'success' });
      await navigateTo('/boards');
      return;
    }
    members.value = members.value.filter((m) => m.userId !== member.userId);
  } catch (e) {
    toast.add({ title: 'Could not remove member', description: getErrorMessage(e), color: 'error' });
  } finally {
    removeLoading.value = false;
  }
}
</script>

<template>
  <UContainer class="max-w-3xl py-10">
    <UEmpty
      v-if="error"
      icon="i-lucide-search-x"
      title="Board not found"
      description="It may have been deleted, or you are not a member."
      :actions="[{ label: 'Back to boards', to: '/boards' }]"
    />

    <template v-else-if="board">
      <div class="mb-6 flex items-center gap-3">
        <UButton :to="`/boards/${boardId}`" icon="i-lucide-arrow-left" variant="ghost" color="neutral" size="sm" />
        <div>
          <h1 class="text-2xl font-bold">Members</h1>
          <p class="text-sm text-muted">{{ board.title }}</p>
        </div>
      </div>

      <UCard v-if="isOwner" class="mb-6">
        <UForm ref="addForm" :state="addState" class="flex flex-wrap items-start gap-2" @submit="addMember">
          <UFormField name="email" class="min-w-60 flex-1">
            <UInput v-model="addState.email" type="email" placeholder="Email of a registered user" class="w-full" />
          </UFormField>
          <UFormField name="role">
            <USelect v-model="addState.role" :items="roleItems" class="w-32" />
          </UFormField>
          <UButton type="submit" icon="i-lucide-user-plus" :loading="adding">Add</UButton>
        </UForm>
        <UAlert v-if="addError" class="mt-3" color="error" variant="subtle" :description="addError" />
      </UCard>

      <ul class="divide-y divide-default rounded-lg border border-default">
        <li v-for="member in members" :key="member.userId" class="flex items-center gap-3 p-3">
          <UAvatar :alt="member.name" size="sm" />
          <div class="min-w-0 flex-1">
            <p class="truncate font-medium">
              {{ member.name }}
              <span v-if="member.userId === auth.user?.id" class="text-sm font-normal text-muted">(you)</span>
            </p>
            <p class="truncate text-sm text-muted">{{ member.email }}</p>
          </div>

          <USelect
            v-if="isOwner && member.role !== 'owner'"
            :model-value="member.role"
            :items="roleItems"
            class="w-32"
            @update:model-value="(role) => changeRole(member, role as UpdateMemberInput['role'])"
          />
          <UBadge v-else color="neutral" variant="subtle">{{ ROLE_LABELS[member.role] }}</UBadge>

          <UButton
            v-if="member.role !== 'owner' && (isOwner || member.userId === auth.user?.id)"
            :icon="member.userId === auth.user?.id ? 'i-lucide-log-out' : 'i-lucide-user-minus'"
            :aria-label="member.userId === auth.user?.id ? 'Leave board' : 'Remove member'"
            variant="ghost"
            color="error"
            size="sm"
            @click="askRemove(member)"
          />
        </li>
      </ul>

      <ConfirmModal
        v-model:open="removeOpen"
        :title="isLeaving ? 'Leave board?' : 'Remove member?'"
        :description="
          isLeaving
            ? `You will lose access to “${board.title}”.`
            : `${removing?.name} will lose access to “${board.title}”.`
        "
        :confirm-label="isLeaving ? 'Leave' : 'Remove'"
        :loading="removeLoading"
        @confirm="confirmRemove"
      />
    </template>
  </UContainer>
</template>
