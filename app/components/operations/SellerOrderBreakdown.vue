<script setup lang="ts">
import type { CaisseSellerOrder } from "@/types/api/caisse"
import { formatMontant } from "@/utils/money"

defineProps<{ orders?: CaisseSellerOrder[] }>()
const { t, locale } = useI18n()
const orderFields = [
  ["produitsFcfa", "goods"],
  ["commissionFcfa", "sellerCommission"],
  ["livraisonFcfa", "sellerDelivery"],
  ["netFcfa", "sellerNet"],
] as const
</script>

<template>
  <p v-if="!orders?.length" class="text-sm text-muted-foreground">
    {{ t(orders ? "caisse.transactions.sellerNoOrders" : "caisse.transactions.sellerUnavailable") }}
  </p>
  <template v-else>
    <p class="mb-3 text-xs text-muted-foreground">{{ t("caisse.transactions.sellerOrdersHelp") }}</p>
    <div class="max-h-96 overflow-auto rounded-md border bg-background">
      <table class="w-full text-right text-xs tabular-nums lg:whitespace-nowrap">
        <thead class="sticky top-0 hidden bg-muted text-muted-foreground lg:table-header-group">
          <tr>
            <th class="p-3 text-left">{{ t("caisse.transactions.orderReference") }}</th>
            <th v-for="[key, label] in orderFields" :key="key" class="p-3">
              {{ t(`caisse.transactions.${label}`) }}
            </th>
            <th class="p-3">{{ t("caisse.transactions.sellerState") }}</th>
          </tr>
        </thead>
        <tbody class="block divide-y lg:table-row-group">
          <tr v-for="order in orders" :key="order.reference" class="grid grid-cols-2 gap-3 p-3 lg:table-row">
            <th class="text-left font-medium lg:p-3">
              {{ order.commande }} <span class="block text-muted-foreground">{{ order.reference }}</span>
            </th>
            <td
              v-for="[key, label] in orderFields"
              :key="key"
              class="text-left lg:text-right lg:p-3"
              :class="{ 'font-semibold': key === 'netFcfa' }"
            >
              <span class="block font-normal text-muted-foreground lg:hidden">{{
                t(`caisse.transactions.${label}`)
              }}</span
              >{{ formatMontant(order[key], locale).exact }}
            </td>
            <td class="col-start-2 row-start-1 lg:p-3">
              <span
                class="rounded-md px-2 py-1 font-medium"
                :class="{
                  'bg-muted': order.etat === 'annule',
                  'bg-amber-100 text-amber-900': order.etat === 'gele',
                  'bg-emerald-100 text-emerald-900': order.etat === 'libere',
                  'bg-rose-100 text-rose-900': order.etat === 'a_verifier',
                }"
                >{{ t(`caisse.transactions.orderStates.${order.etat}`) }}</span
              >
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </template>
</template>
