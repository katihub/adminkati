<script setup lang="ts">
import type { CommandeDetail } from "@/types/api/commandes"
import { computed } from "vue"
import OrderPaymentAttempt from "@/components/orders/OrderPaymentAttempt.vue"
import OrderPaymentBalance from "@/components/orders/OrderPaymentBalance.vue"
import { Badge } from "@/components/ui/badge"
import { formatMontant } from "@/utils/money"
import { PAYMENT_STATUS_TONE } from "@/utils/payment-status"

const { order, canCollect = false } = defineProps<{
  order: CommandeDetail
  canCollect?: boolean
}>()

const emit = defineEmits<{
  collect: []
}>()

const { locale, t } = useI18n()
const total = computed(() => order.totalFacturableTtc ?? order.totalFermeTtc ?? order.totalEstimeTtc)
const paymentLabel = computed(() => (order.paiement ? t(`orders.paymentSummary.${order.paiement.etatGlobal}`) : null))
</script>

<template>
  <section
    v-if="order.totalEstimeTtc !== undefined"
    class="rounded-2xl bg-card p-5 space-y-4"
    data-testid="orders-detail-payment-status"
  >
    <div class="flex items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <div class="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon name="ph:credit-card" size="15" aria-hidden="true" />
        </div>
        <h3 class="font-heading text-sm font-semibold text-foreground">
          {{ t("orders.detail.paymentStatusTitle") }}
        </h3>
      </div>
      <Badge
        v-if="order.paiement || order.statutPaiement"
        :data-status="order.paiement?.etatGlobal ?? order.statutPaiement"
        class="border-0! rounded-full px-2.5 py-0.5 text-xs font-semibold"
        :class="PAYMENT_STATUS_TONE[order.statutPaiement ?? 'en_attente']"
      >
        {{ paymentLabel ?? t(`orders.paymentStatus.${order.statutPaiement}`) }}
      </Badge>
    </div>

    <OrderPaymentAttempt v-if="order.paiement?.derniereTentative" :attempt="order.paiement.derniereTentative" />

    <OrderPaymentBalance
      v-if="order.resteAPayer !== undefined"
      :remaining="order.resteAPayer"
      :can-collect="canCollect"
      @collect="emit('collect')"
    />

    <!-- Amount Breakdown Details -->
    <dl class="space-y-2.5 text-xs sm:text-sm">
      <div class="flex items-center justify-between gap-3 text-muted-foreground">
        <div>
          <dt class="inline text-foreground">
            {{ t("orders.detail.subtotal") }}
          </dt>
          <dd class="inline text-xs text-muted-foreground ml-1.5">
            ({{ t("orders.listPanel.itemCount", { count: order.ligneCount }) }})
          </dd>
        </div>
        <dd class="font-mono text-foreground font-medium">
          {{ formatMontant(order.totalEstimeTtc, locale).affiche }}
        </dd>
      </div>

      <div
        v-if="total !== undefined"
        class="flex items-center justify-between gap-3 pt-2"
        data-testid="orders-detail-total"
      >
        <dt class="font-semibold text-foreground">
          {{ t("orders.detail.totalPayment") }}
        </dt>
        <dd
          class="font-heading text-base sm:text-lg font-bold font-mono text-foreground"
          :title="formatMontant(total, locale).exact"
        >
          {{ formatMontant(total, locale).affiche }}
        </dd>
      </div>

      <div class="flex items-center gap-2 pt-2 text-xs text-muted-foreground">
        <Icon name="ph:wallet" size="14" aria-hidden="true" class="shrink-0 text-muted-foreground" />
        <span>
          {{ t("orders.detail.paymentMethod") }} :
          <strong class="font-medium text-foreground">{{
            t(`orders.paymentMethods.${order.modePaiementSouhaite}`)
          }}</strong>
        </span>
      </div>
    </dl>
  </section>
</template>
