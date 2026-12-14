<script setup lang="ts">
import type { CommandeDetail } from "@/types/api/commandes"
import { useQueryClient } from "@tanstack/vue-query"
import { computed, ref } from "vue"
import { toast } from "vue-sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { apiErrorText } from "@/utils/api-error"
import { apiQueryKeys } from "@/utils/api-query-keys"
import { formatMontant } from "@/utils/money"

/* THE CUSTOMER PAYS ON THEIR PHONE, CONFIRMED BY KRATOSPAY. The counter or the
   order's courier sends the prompt; the amount is read from the order by the
   backend. Nothing is collected until Kratospay confirms: the balance then
   drops by itself, with no cash in anyone's hand. */
const { order } = defineProps<{ order: CommandeDetail }>()

const { t, locale } = useI18n()
const apiWrite = useApiWrite()
const queryClient = useQueryClient()
const telephone = ref(order.telephoneLivraison ?? "")
const operateur = ref("")
const pending = ref(false)
const resultat = ref<{ statut: "en_attente" | "paye"; montant: number; instruction: string } | null>(null)
const erreur = ref("")
const totalCommande = computed(() => order.totalFacturableTtc ?? order.totalFermeTtc ?? order.totalEstimeTtc ?? null)
const montantDemande = computed(() => order.paiement?.duMaintenant ?? order.resteAPayer ?? 0)

async function send() {
  if (pending.value || !telephone.value.trim()) return
  pending.value = true
  resultat.value = null
  erreur.value = ""
  try {
    const result = await apiWrite<{ statut: "en_attente" | "paye"; montant: number; instruction: string }>(
      "/paiements/direct",
      {
        method: "POST",
        body: {
          reference: order.reference,
          telephone: telephone.value.trim(),
          ...(operateur.value ? { operateur: operateur.value } : {}),
        },
      },
    )
    resultat.value = result
    toast.success(t(result.statut === "paye" ? "orders.detail.mobileMoney.paid" : "orders.detail.mobileMoney.sent"))
    await queryClient.invalidateQueries({ queryKey: apiQueryKeys.orders.all })
  } catch (cause) {
    erreur.value = apiErrorText(cause, t)
    toast.error(erreur.value)
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <form class="rounded-2xl bg-card p-4 space-y-2" data-testid="orders-detail-mobile-money" @submit.prevent="send">
    <p class="text-sm font-semibold">{{ t("orders.detail.mobileMoney.title") }}</p>
    <p class="text-xs text-muted-foreground">{{ t("orders.detail.mobileMoney.help") }}</p>
    <dl class="grid gap-1 rounded-xl bg-muted/50 px-3 py-2 text-xs">
      <div class="flex items-center justify-between gap-3">
        <dt>{{ t("orders.detail.mobileMoney.orderTotal") }}</dt>
        <dd class="font-mono font-semibold text-foreground">
          {{ totalCommande === null ? "—" : formatMontant(totalCommande, locale).affiche }}
        </dd>
      </div>
      <div class="flex items-center justify-between gap-3">
        <dt>{{ t("orders.detail.mobileMoney.requestAmount") }}</dt>
        <dd class="font-mono font-semibold text-foreground" data-testid="orders-detail-mobile-money-amount">
          {{ formatMontant(montantDemande, locale).affiche }}
        </dd>
      </div>
    </dl>
    <div class="flex flex-wrap items-center gap-2">
      <Input
        v-model="telephone"
        type="tel"
        inputmode="tel"
        class="w-44"
        :aria-label="t('orders.detail.mobileMoney.phone')"
        :placeholder="t('orders.detail.mobileMoney.phone')"
        data-testid="orders-detail-mobile-money-phone"
      />
      <NativeSelect v-model="operateur" class="w-48" :aria-label="t('orders.detail.mobileMoney.operator')">
        <NativeSelectOption value="">{{ t("orders.detail.mobileMoney.auto") }}</NativeSelectOption>
        <NativeSelectOption value="orange">{{ t("orders.detail.mobileMoney.orange") }}</NativeSelectOption>
        <NativeSelectOption value="mtn">{{ t("orders.detail.mobileMoney.mtn") }}</NativeSelectOption>
      </NativeSelect>
      <Button
        type="submit"
        size="sm"
        :disabled="pending || !telephone.trim()"
        data-testid="orders-detail-mobile-money-send"
        >{{ t("orders.detail.mobileMoney.send") }}</Button
      >
    </div>
    <p v-if="erreur" class="text-xs text-destructive" role="alert" data-testid="orders-detail-mobile-money-error">
      {{ erreur }}
    </p>
    <p v-if="resultat" class="text-xs text-success" role="status" data-testid="orders-detail-mobile-money-result">
      {{ t(resultat.statut === "paye" ? "orders.detail.mobileMoney.paid" : "orders.detail.mobileMoney.sent") }}
      <span
        >{{ t("orders.detail.mobileMoney.requestAmount") }} :
        {{ formatMontant(resultat.montant, locale).affiche }}.</span
      >
      <span v-if="resultat.instruction">{{ resultat.instruction }}</span>
    </p>
  </form>
</template>
