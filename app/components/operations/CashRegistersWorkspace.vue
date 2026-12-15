<script setup lang="ts">
import { computed, ref } from "vue"
import { isAdministration } from "@/utils/administration"

const { t } = useI18n()
const session = useCachedSession()
const canViewTransactions = computed(() => isAdministration(session.value?.roles))
const activeTab = ref<"transactions" | "reconciliation">("transactions")
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <div v-if="canViewTransactions" class="shrink-0 border-t border-border px-4 py-2 sm:px-6 lg:px-10">
      <div class="flex gap-2" role="tablist" :aria-label="t('caisse.tabs.label')">
        <button
          v-for="tab in ['transactions', 'reconciliation'] as const"
          :key="tab"
          type="button"
          role="tab"
          :aria-selected="activeTab === tab"
          class="rounded-md px-3 py-2 text-sm font-medium"
          :class="activeTab === tab ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'"
          :data-testid="`cash-register-tab-${tab}`"
          @click="activeTab = tab"
        >
          {{ t(`caisse.tabs.${tab}`) }}
        </button>
      </div>
    </div>
    <OperationsCashTransactionRegister v-if="canViewTransactions && activeTab === 'transactions'" />
    <OperationsCashReconciliationWorkspace v-else />
  </div>
</template>
