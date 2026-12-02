<script setup lang="ts">
import { computed } from "vue"
import { Button } from "@/components/ui/button"
import { formatMontant } from "@/utils/money"

const { remaining, canCollect = false } = defineProps<{
  remaining: number
  canCollect?: boolean
}>()

const emit = defineEmits<{
  collect: []
}>()

const { locale, t } = useI18n()
const tone = computed(() => ({
  box: remaining > 0 ? "bg-amber-500/10" : "bg-success/10",
  label: remaining > 0 ? "text-amber-700 dark:text-amber-400" : "text-success",
  amount: remaining > 0 ? "text-amber-600 dark:text-amber-400" : "text-success",
}))
</script>

<template>
  <div class="rounded-xl p-4 flex items-center justify-between gap-3 transition-colors" :class="tone.box">
    <div>
      <span class="text-xs font-medium block" :class="tone.label">
        {{ t("orders.detail.remaining") }}
      </span>
      <span class="font-heading text-xl font-bold font-mono tracking-tight" :class="tone.amount">
        {{ formatMontant(remaining, locale).affiche }}
      </span>
    </div>

    <Button
      v-if="canCollect && remaining > 0"
      type="button"
      size="sm"
      class="h-8 rounded-lg bg-amber-500 hover:bg-amber-600 text-black font-semibold text-xs shadow-none px-3.5 flex items-center gap-1.5 transition-all"
      data-testid="orders-detail-payment-collect-button"
      @click="emit('collect')"
    >
      <Icon name="ph:hand-coins" size="15" aria-hidden="true" />
      <span>{{ t("orders.detail.collect") }}</span>
    </Button>

    <span
      v-else-if="remaining === 0"
      class="inline-flex items-center gap-1 rounded-full bg-success/20 px-2.5 py-0.5 text-xs font-semibold text-success"
    >
      <Icon name="ph:check-circle-fill" size="14" aria-hidden="true" />
      <span>{{ t("orders.detail.settled") }}</span>
    </span>
  </div>
</template>
