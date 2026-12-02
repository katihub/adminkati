<script setup lang="ts">
import type { ResumePaiementCommande } from "@/types/api/commandes"
import { formatMontant } from "@/utils/money"

type PaymentAttempt = NonNullable<ResumePaiementCommande["derniereTentative"]>

defineProps<{
  attempt: PaymentAttempt
}>()

const { locale, t } = useI18n()
</script>

<template>
  <div class="rounded-xl bg-muted/40 p-3 text-xs text-muted-foreground" data-testid="orders-detail-payment-attempt">
    <p class="font-medium text-foreground">
      {{ t(`orders.paymentAttempt.${attempt.statut}`) }}
    </p>
    <p v-if="attempt.messagePublic" class="mt-1">
      {{ attempt.messagePublic }}
    </p>
    <p class="mt-1 font-mono">
      {{ attempt.telephoneMasque ?? "—" }}
      · {{ formatMontant(attempt.montant, locale).affiche }}
    </p>
  </div>
</template>
