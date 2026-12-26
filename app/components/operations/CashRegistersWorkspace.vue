<script setup lang="ts">
import { computed, ref } from "vue"
import { isAdministration } from "@/utils/administration"

const { t } = useI18n()
const session = useCachedSession()
const canViewTransactions = computed(() => isAdministration(session.value?.roles))
const canManageLots = computed(
  () => session.value?.roles.some(role => role === "direction" || role === "comptoir") ?? false,
)
const activeTab = ref<"transactions" | "sellerPayouts" | "reconciliation" | "lots">("transactions")
const tabs = computed<Array<"transactions" | "sellerPayouts" | "reconciliation" | "lots">>(() => [
  ...(canViewTransactions.value ? (["transactions", "sellerPayouts"] as const) : []),
  "reconciliation",
  ...(canManageLots.value ? (["lots"] as const) : []),
])
const visibleTab = computed(() =>
  (activeTab.value === "transactions" || activeTab.value === "sellerPayouts") && !canViewTransactions.value
    ? "reconciliation"
    : activeTab.value,
)
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <div v-if="canViewTransactions || canManageLots" class="shrink-0 border-t border-border px-4 py-2 sm:px-6 lg:px-10">
      <div class="flex gap-2" role="tablist" :aria-label="t('caisse.tabs.label')">
        <button
          v-for="tab in tabs"
          :key="tab"
          type="button"
          role="tab"
          :aria-selected="visibleTab === tab"
          class="rounded-md px-3 py-2 text-sm font-medium"
          :class="visibleTab === tab ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'"
          :data-testid="`cash-register-tab-${tab}`"
          @click="activeTab = tab"
        >
          {{ t(`caisse.tabs.${tab}`) }}
        </button>
      </div>
    </div>
    <OperationsCashTransactionRegister v-if="canViewTransactions && visibleTab === 'transactions'" />
    <OperationsCashSellerPayoutHistory v-else-if="canViewTransactions && visibleTab === 'sellerPayouts'" />
    <OperationsCashReconciliationWorkspace
      v-else-if="visibleTab === 'reconciliation' || (!canViewTransactions && !canManageLots)"
    />
    <OperationsCashLotsWorkspace v-else-if="canManageLots && visibleTab === 'lots'" />
  </div>
</template>
