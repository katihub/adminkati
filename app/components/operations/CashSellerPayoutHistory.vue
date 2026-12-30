<script setup lang="ts">
import type { CaisseSellerPayoutFilters } from "@/types/api/caisse"
import { computed, ref } from "vue"
import { Button } from "@/components/ui/button"
import { useCaisseSellerPayouts } from "@/composables/useCaisse"
import { shopDayEndExclusiveIso, shopDayStartIso } from "@/utils/dates"
import { formatMontant } from "@/utils/money"

const { t, locale } = useI18n()
const searchInput = ref("")
const appliedSearch = ref("")
const selectedMethod = ref("")
const startDate = ref("")
const endDate = ref("")
const page = ref(1)
const pageSize = 25

const filters = computed<CaisseSellerPayoutFilters>(() => ({
  boutiqueId: null,
  moyen: selectedMethod.value || null,
  recherche: appliedSearch.value || null,
  du: startDate.value ? shopDayStartIso(startDate.value) : null,
  au: endDate.value ? shopDayEndExclusiveIso(endDate.value) : null,
  page: page.value,
  parPage: pageSize,
}))
const query = useCaisseSellerPayouts(filters)
const totalPages = computed(() => Math.max(1, Math.ceil((query.data.value?.pagination.total ?? 0) / pageSize)))
const dateFormatter = computed(() => new Intl.DateTimeFormat(locale.value, { dateStyle: "medium", timeStyle: "short" }))
const amountFormatter = computed(() => (amount: number) => formatMontant(amount, locale.value).affiche)

function applyFilters() {
  appliedSearch.value = searchInput.value.trim()
  page.value = 1
}
</script>

<template>
  <div class="min-h-0 flex-1 space-y-4 overflow-y-auto border-t border-border bg-muted/60 p-4 sm:p-6 lg:px-10">
    <section class="rounded-xl border border-border bg-card p-4 sm:p-5" data-testid="seller-payout-history">
      <div>
        <h2 class="font-heading text-lg font-semibold">{{ t("caisse.sellerPayouts.title") }}</h2>
        <p class="mt-1 text-sm text-muted-foreground">{{ t("caisse.sellerPayouts.help") }}</p>
      </div>

      <div class="mt-4 grid gap-3 sm:grid-cols-3">
        <label class="grid gap-1 text-sm">
          <span class="font-medium">{{ t("caisse.sellerPayouts.method") }}</span>
          <select
            v-model="selectedMethod"
            class="rounded-md border border-input bg-background px-3 py-2"
            @change="page = 1"
          >
            <option value="">{{ t("caisse.sellerPayouts.allMethods") }}</option>
            <option value="especes">{{ t("caisse.moyen.especes") }}</option>
            <option value="mobile_money">{{ t("caisse.moyen.mobile_money") }}</option>
            <option value="virement">{{ t("caisse.moyen.virement") }}</option>
          </select>
        </label>
        <label class="grid gap-1 text-sm">
          <span class="font-medium">{{ t("caisse.sellerPayouts.from") }}</span>
          <input
            v-model="startDate"
            type="date"
            class="rounded-md border border-input bg-background px-3 py-2"
            @change="page = 1"
          />
        </label>
        <label class="grid gap-1 text-sm">
          <span class="font-medium">{{ t("caisse.sellerPayouts.to") }}</span>
          <input
            v-model="endDate"
            type="date"
            class="rounded-md border border-input bg-background px-3 py-2"
            @change="page = 1"
          />
        </label>
      </div>

      <form class="mt-3 flex flex-wrap gap-2" @submit.prevent="applyFilters">
        <input
          v-model="searchInput"
          class="min-w-60 flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm"
          :placeholder="t('caisse.sellerPayouts.searchPlaceholder')"
          :aria-label="t('caisse.sellerPayouts.search')"
        />
        <Button type="submit" size="sm" variant="outline">{{ t("caisse.sellerPayouts.search") }}</Button>
      </form>

      <div v-if="query.data.value" class="mt-4 rounded-lg border border-primary/30 bg-primary/5 p-4">
        <span class="block text-xs text-muted-foreground">{{ t("caisse.sellerPayouts.filteredTotal") }}</span>
        <strong class="mt-1 block text-xl">{{ amountFormatter(query.data.value.resume.montantFcfa) }}</strong>
        <span class="mt-1 block text-xs text-muted-foreground">
          {{ t("caisse.sellerPayouts.count", { count: query.data.value.resume.nombre }) }}
        </span>
      </div>

      <div v-if="query.isPending.value" class="mt-4 h-32 animate-pulse rounded-lg bg-muted" />
      <ApiErrorCard v-else-if="query.error.value" class="mt-4" :error="query.error.value" @retry="query.refetch()" />
      <p v-else-if="!query.data.value?.elements.length" class="py-10 text-center text-sm text-muted-foreground">
        {{ t("caisse.sellerPayouts.empty") }}
      </p>
      <div v-else class="mt-4 overflow-x-auto">
        <table class="w-full min-w-[760px] text-left text-sm">
          <thead class="border-b text-xs uppercase text-muted-foreground">
            <tr>
              <th class="px-3 py-2">{{ t("caisse.sellerPayouts.date") }}</th>
              <th class="px-3 py-2">{{ t("caisse.sellerPayouts.shop") }}</th>
              <th class="px-3 py-2">{{ t("caisse.sellerPayouts.reference") }}</th>
              <th class="px-3 py-2">{{ t("caisse.sellerPayouts.method") }}</th>
              <th class="px-3 py-2">{{ t("caisse.sellerPayouts.reason") }}</th>
              <th class="px-3 py-2 text-right">{{ t("caisse.sellerPayouts.amount") }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-border">
            <tr v-for="payout in query.data.value.elements" :key="payout.id" class="align-top">
              <td class="whitespace-nowrap px-3 py-3">{{ dateFormatter.format(new Date(payout.reverseLe)) }}</td>
              <td class="px-3 py-3">{{ payout.boutique.nom }}</td>
              <td class="px-3 py-3 font-mono text-xs">{{ payout.reference }}</td>
              <td class="px-3 py-3">
                {{
                  payout.mode ? t(`caisse.moyen.${payout.mode}`, payout.mode) : t("caisse.sellerPayouts.unknownMethod")
                }}
              </td>
              <td class="px-3 py-3">{{ payout.motif || "—" }}</td>
              <td class="whitespace-nowrap px-3 py-3 text-right font-semibold">
                {{ amountFormatter(payout.montantFcfa) }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="query.data.value?.pagination.total" class="mt-4 flex items-center justify-between gap-3">
        <span class="text-xs text-muted-foreground">
          {{
            t("caisse.sellerPayouts.page", {
              page: query.data.value.pagination.page,
              pages: totalPages,
              total: query.data.value.pagination.total,
            })
          }}
        </span>
        <div class="flex gap-2">
          <Button size="sm" variant="outline" :disabled="page <= 1 || query.isFetching.value" @click="page -= 1">
            {{ t("caisse.transactions.previous") }}
          </Button>
          <Button
            size="sm"
            variant="outline"
            :disabled="page >= totalPages || query.isFetching.value"
            @click="page += 1"
          >
            {{ t("caisse.transactions.next") }}
          </Button>
        </div>
      </div>
    </section>
  </div>
</template>
