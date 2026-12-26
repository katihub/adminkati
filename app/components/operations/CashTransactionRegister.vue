<script setup lang="ts">
import type {
  CaisseShopLedgerFilters,
  CaisseTransaction,
  CaisseTransactionFilters,
  CaisseTransactionStatus,
} from "@/types/api/caisse"
import { computed, ref } from "vue"
import { toast } from "vue-sonner"
import { Button } from "@/components/ui/button"
import { useCaisseShopLedger, useCaisseTransactions } from "@/composables/useCaisse"
import { apiErrorText } from "@/utils/api-error"
import { shopDateInputValue, shopDayEndExclusiveIso, shopDayStartIso } from "@/utils/dates"
import { downloadBlob } from "@/utils/download-file"
import { formatMontant } from "@/utils/money"

const { t, locale } = useI18n()

const status = ref<CaisseTransactionStatus>("confirmee")
const selectedShop = ref("")
const selectedMethod = ref("")
const selectedProvider = ref("")
const searchInput = ref("")
const appliedSearch = ref("")
const startDate = ref(shopDateInputValue(new Date(Date.now() - 29 * 24 * 60 * 60 * 1000)))
const endDate = ref(shopDateInputValue(new Date()))
const page = ref(1)
const pageSize = 50
const ledgerPage = ref(1)
const ledgerPageSize = 20
const exporting = ref(false)
const apiFetch = useApiFetch()

const filters = computed<CaisseTransactionFilters>(() => ({
  statut: status.value,
  boutiqueId: selectedShop.value || null,
  moyen: selectedMethod.value || null,
  fournisseur: selectedProvider.value || null,
  recherche: appliedSearch.value || null,
  du: startDate.value ? shopDayStartIso(startDate.value) : null,
  au: endDate.value ? shopDayEndExclusiveIso(endDate.value) : null,
  page: page.value,
  parPage: pageSize,
}))
const query = useCaisseTransactions(filters)
const ledgerFilters = computed<CaisseShopLedgerFilters>(() => ({
  du: filters.value.du,
  au: filters.value.au,
  recherche: appliedSearch.value || null,
  page: ledgerPage.value,
  parPage: ledgerPageSize,
}))
const ledgerQuery = useCaisseShopLedger(
  computed(() => selectedShop.value || null),
  ledgerFilters,
)
const dateFormatter = computed(() => new Intl.DateTimeFormat(locale.value, { dateStyle: "medium", timeStyle: "short" }))
const amountFormatter = computed(() => (amount: number) => formatMontant(amount, locale.value).affiche)
const tabs: CaisseTransactionStatus[] = ["confirmee", "attente", "echec"]
const totalPages = computed(() => Math.max(1, Math.ceil((query.data.value?.pagination.total ?? 0) / pageSize)))
const ledgerTotalPages = computed(() =>
  Math.max(1, Math.ceil((ledgerQuery.data.value?.pagination.total ?? 0) / ledgerPageSize)),
)
const balanceShops = computed(() => {
  const search = searchInput.value.trim().toLocaleLowerCase(locale.value)
  return [...(query.data.value?.boutiques ?? [])]
    .filter(shop => !search || shop.nom.toLocaleLowerCase(locale.value).includes(search))
    .sort((a, b) => {
      return b.soldeTotalFcfa - a.soldeTotalFcfa || a.nom.localeCompare(b.nom, locale.value)
    })
})

function applyFilters() {
  appliedSearch.value = searchInput.value.trim()
  resetPages()
}

function resetPages() {
  page.value = 1
  ledgerPage.value = 1
}

function selectStatus(value: CaisseTransactionStatus) {
  status.value = value
  page.value = 1
}

function toggleShop(shopId: string) {
  selectedShop.value = selectedShop.value === shopId ? "" : shopId
  page.value = 1
  ledgerPage.value = 1
}

function csvCell(value: unknown) {
  const text = value === null || value === undefined ? "" : String(value)
  return `"${text.replaceAll('"', '""')}"`
}

function transactionRow(transaction: CaisseTransaction) {
  return [
    transaction.creeLe,
    transaction.id,
    transaction.reference,
    transaction.statut,
    transaction.statutDetail,
    transaction.montant,
    transaction.moyen,
    transaction.operateur,
    transaction.fournisseur,
    transaction.client.nom,
    transaction.client.courriel,
    transaction.client.telephone,
    transaction.boutiques.map(shop => shop.nom).join(" | "),
    transaction.produits.map(product => `${product.nom} x${product.quantite}`).join(" | "),
    transaction.remboursements.map(refund => `${refund.date} ${refund.montant} ${refund.reference}`).join(" | "),
  ]
}

async function exportCsv() {
  const total = query.data.value?.pagination.total ?? 0
  if (!total) return
  if (total > 10_000) {
    toast.error(t("caisse.transactions.exportLimit"))
    return
  }
  exporting.value = true
  try {
    const result = await apiFetch<{
      elements: CaisseTransaction[]
      pagination: { total: number }
    }>("/caisses/transactions", {
      query: { ...filters.value, page: 1, parPage: 10_000 },
    })
    if (result.pagination.total > result.elements.length) {
      toast.error(t("caisse.transactions.exportLimit"))
      return
    }
    const headings = [
      "date",
      "transactionId",
      "reference",
      "status",
      "providerStatus",
      "amount",
      "method",
      "operator",
      "provider",
      "customerName",
      "customerEmail",
      "customerPhone",
      "shops",
      "products",
      "refunds",
    ].map(column => t(`caisse.transactions.csv.${column}`))
    const content = [headings, ...result.elements.map(transactionRow)]
      .map(row => row.map(csvCell).join(","))
      .join("\r\n")
    downloadBlob(
      new Blob(["\uFEFF", content], { type: "text/csv;charset=utf-8" }),
      `transactions-katimarket-${new Date().toISOString().slice(0, 10)}.csv`,
    )
    toast.success(t("caisse.transactions.exportReady"))
  } catch (cause) {
    toast.error(apiErrorText(cause, t))
  } finally {
    exporting.value = false
  }
}

function shopNames(transaction: CaisseTransaction) {
  return transaction.boutiques.map(shop => shop.nom).join(", ") || t("caisse.transactions.noShop")
}

function productNames(transaction: CaisseTransaction) {
  return transaction.produits.map(product => `${product.nom} × ${product.quantite}`).join(", ") || "—"
}

function refundTotal(transaction: CaisseTransaction) {
  return transaction.remboursements.reduce((sum, refund) => sum + refund.montant, 0)
}

function isUnrecoverable(transaction: CaisseTransaction) {
  return transaction.statutDetail === "UNRECOVERABLE"
}

function ledgerMovementAmount(sens: string, montant: number) {
  return sens === "debit" ? -montant : montant
}
</script>

<template>
  <div
    class="min-h-0 flex-1 space-y-4 overflow-y-auto border-t border-border bg-muted/60 p-4 sm:p-6 lg:px-10"
    data-testid="cash-transaction-register"
  >
    <section class="rounded-xl border border-border bg-card p-4 sm:p-5">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 class="font-heading text-lg font-semibold">{{ t("caisse.transactions.title") }}</h2>
          <p class="mt-1 text-sm text-muted-foreground">{{ t("caisse.transactions.help") }}</p>
        </div>
        <Button
          size="sm"
          variant="outline"
          :disabled="exporting || !query.data.value?.pagination.total"
          @click="exportCsv"
        >
          {{ exporting ? t("caisse.transactions.exporting") : t("caisse.transactions.export") }}
        </Button>
      </div>

      <div class="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <label class="grid gap-1 text-sm">
          <span class="font-medium">{{ t("caisse.transactions.shop") }}</span>
          <select
            v-model="selectedShop"
            class="rounded-md border border-input bg-background px-3 py-2"
            @change="page = 1"
          >
            <option value="">{{ t("caisse.transactions.allShops") }}</option>
            <option v-for="shop in query.data.value?.boutiques ?? []" :key="shop.id" :value="shop.id">
              {{ shop.nom }}
            </option>
          </select>
        </label>
        <label class="grid gap-1 text-sm">
          <span class="font-medium">{{ t("caisse.transactions.method") }}</span>
          <select
            v-model="selectedMethod"
            class="rounded-md border border-input bg-background px-3 py-2"
            @change="page = 1"
          >
            <option value="">{{ t("caisse.transactions.allMethods") }}</option>
            <option v-for="method in query.data.value?.moyens ?? []" :key="method" :value="method">
              {{ t(`caisse.moyen.${method}`, method) }}
            </option>
          </select>
        </label>
        <label class="grid gap-1 text-sm">
          <span class="font-medium">{{ t("caisse.transactions.provider") }}</span>
          <select
            v-model="selectedProvider"
            class="rounded-md border border-input bg-background px-3 py-2"
            @change="page = 1"
          >
            <option value="">{{ t("caisse.transactions.allProviders") }}</option>
            <option v-for="provider in query.data.value?.fournisseurs ?? []" :key="provider" :value="provider">
              {{ t(`caisse.transactions.providers.${provider}`) }}
            </option>
          </select>
        </label>
        <label class="grid gap-1 text-sm">
          <span class="font-medium">{{ t("caisse.transactions.from") }}</span>
          <input
            v-model="startDate"
            type="date"
            class="rounded-md border border-input bg-background px-3 py-2"
            @change="resetPages"
          />
        </label>
        <label class="grid gap-1 text-sm">
          <span class="font-medium">{{ t("caisse.transactions.to") }}</span>
          <input
            v-model="endDate"
            type="date"
            class="rounded-md border border-input bg-background px-3 py-2"
            @change="resetPages"
          />
        </label>
      </div>

      <form class="mt-3 flex flex-wrap gap-2" @submit.prevent="applyFilters">
        <input
          v-model="searchInput"
          class="min-w-60 flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm"
          :placeholder="t('caisse.transactions.searchPlaceholder')"
          :aria-label="t('caisse.transactions.search')"
        />
        <Button type="submit" size="sm" variant="outline">{{ t("caisse.transactions.search") }}</Button>
      </form>

      <div v-if="query.data.value" class="mt-4 grid gap-3 md:grid-cols-2">
        <section
          class="rounded-lg border border-primary/30 bg-primary/5 p-4"
          data-testid="confirmed-collections-summary"
        >
          <h3 class="text-sm font-semibold">{{ t("caisse.transactions.confirmedTotal") }}</h3>
          <p class="mt-1 text-xs text-muted-foreground">{{ t("caisse.transactions.confirmedTotalHelp") }}</p>
          <strong class="mt-2 block text-2xl font-bold text-primary">
            {{ amountFormatter(query.data.value.montantsConfirmes) }}
          </strong>
        </section>
        <section
          class="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-border bg-background p-4"
          data-testid="reconciliation-balance-summary"
        >
          <div>
            <h3 class="text-sm font-semibold">{{ t("caisse.transactions.reconciliationBalance") }}</h3>
            <p class="mt-1 text-xs text-muted-foreground">{{ t("caisse.transactions.reconciliationHelp") }}</p>
          </div>
          <strong class="text-sm">{{ amountFormatter(query.data.value.fondsArapprocherFcfa) }}</strong>
        </section>
      </div>

      <section
        v-if="query.data.value"
        class="mt-4 rounded-lg border border-border bg-background p-4"
        data-testid="seller-flows-summary"
      >
        <h3 class="text-sm font-semibold">{{ t("caisse.transactions.sellerFlowsTitle") }}</h3>
        <p class="mt-1 text-xs text-muted-foreground">{{ t("caisse.transactions.sellerFlowsHelp") }}</p>
        <div class="mt-3 grid gap-3 sm:grid-cols-3">
          <div>
            <span class="block text-xs text-muted-foreground">{{ t("caisse.transactions.allTimeConfirmed") }}</span>
            <strong class="mt-1 block text-lg">{{
              amountFormatter(query.data.value.paiementsClientsConfirmesTotalFcfa)
            }}</strong>
          </div>
          <div>
            <span class="block text-xs text-muted-foreground">{{ t("caisse.transactions.allTimeManualPayouts") }}</span>
            <strong class="mt-1 block text-lg">{{
              amountFormatter(query.data.value.reversementsManuelsTotalFcfa)
            }}</strong>
          </div>
          <div>
            <span class="block text-xs text-muted-foreground">{{ t("caisse.transactions.trackedNetFlows") }}</span>
            <strong class="mt-1 block text-lg">{{
              amountFormatter(query.data.value.positionNetteFluxSuivisFcfa)
            }}</strong>
          </div>
        </div>
        <p class="mt-3 text-xs text-muted-foreground">
          {{
            t("caisse.transactions.unallocatedPayments", {
              amount: amountFormatter(query.data.value.paiementsClientsNonAttribuesFcfa),
            })
          }}
        </p>
      </section>

      <div v-if="query.data.value?.boutiques.length" class="mt-4">
        <h3 class="mb-2 text-sm font-semibold">{{ t("caisse.transactions.shopBalances") }}</h3>
        <p class="mb-3 text-xs text-muted-foreground">{{ t("caisse.transactions.balanceHelp") }}</p>
        <div class="grid gap-2 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          <button
            v-for="shop in balanceShops"
            :key="shop.id"
            type="button"
            class="rounded-lg border p-3 text-left hover:border-primary"
            :class="selectedShop === shop.id ? 'border-primary bg-primary/5' : 'border-border bg-background'"
            :aria-pressed="selectedShop === shop.id"
            :data-testid="`seller-balance-${shop.id}`"
            @click="toggleShop(shop.id)"
          >
            <strong class="block truncate text-sm">{{ shop.nom }}</strong>
            <span class="mt-2 block text-sm font-semibold">
              {{ t("caisse.transactions.totalBalance") }} · {{ amountFormatter(shop.soldeTotalFcfa) }}
            </span>
            <span class="mt-1 block text-xs text-muted-foreground">
              {{ t("caisse.transactions.available") }} · {{ amountFormatter(shop.soldeDisponibleFcfa) }}
              <span class="mx-1">·</span>
              {{ t("caisse.transactions.held") }} · {{ amountFormatter(shop.soldeGeleFcfa) }}
            </span>
            <span class="mt-2 block border-t border-border pt-2 text-xs">
              {{ t("caisse.transactions.shopGrossPayments") }} ·
              {{ amountFormatter(shop.paiementsClientsConfirmesFcfa) }}
            </span>
            <span class="mt-1 block text-xs text-muted-foreground">
              {{ t("caisse.transactions.shopManualPayouts") }} · {{ amountFormatter(shop.reversementsManuelsFcfa) }}
            </span>
            <span class="mt-1 block text-xs font-medium">
              {{ t("caisse.transactions.shopNetTracked") }} ·
              {{ amountFormatter(shop.netApresReversementsManuelsFcfa) }}
            </span>
          </button>
        </div>
        <p v-if="!balanceShops.length" class="py-4 text-sm text-muted-foreground">
          {{ t("caisse.transactions.noShopMatches") }}
        </p>
      </div>

      <section
        v-if="query.data.value"
        class="mt-4 rounded-lg border border-border bg-background p-4"
        data-testid="counter-cash-summary"
      >
        <h3 class="text-sm font-semibold">{{ t("caisse.transactions.cashByCounter") }}</h3>
        <p class="mt-1 text-xs text-muted-foreground">{{ t("caisse.transactions.cashByCounterHelp") }}</p>
        <div v-if="query.data.value.collectesParComptoir.length" class="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          <div
            v-for="collecte in query.data.value.collectesParComptoir"
            :key="collecte.comptoir ?? 'non-attribue'"
            class="rounded-lg border border-border p-3"
            :data-testid="`counter-cash-${collecte.comptoir ?? 'non-attribue'}`"
          >
            <strong class="block truncate text-sm">
              {{ collecte.comptoir ?? t("caisse.transactions.unassignedCounter") }}
            </strong>
            <span class="mt-2 block text-sm font-semibold">{{ amountFormatter(collecte.montantEspecesFcfa) }}</span>
            <span class="mt-1 block text-xs text-muted-foreground">
              {{ t("caisse.transactions.counterCashCount", { count: collecte.nombreEncaissements }) }}
            </span>
          </div>
        </div>
        <p v-else class="mt-3 text-sm text-muted-foreground">{{ t("caisse.transactions.noCounterCash") }}</p>
      </section>

      <div
        v-if="selectedShop"
        class="mt-4 rounded-lg border border-border bg-background p-4"
        data-testid="seller-ledger-detail"
      >
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 class="font-semibold">
              {{ t("caisse.transactions.ledgerTitle") }} ·
              {{ ledgerQuery.data.value?.boutique.nom ?? balanceShops.find(shop => shop.id === selectedShop)?.nom }}
            </h3>
            <p class="mt-1 text-xs text-muted-foreground">{{ t("caisse.transactions.ledgerHelp") }}</p>
          </div>
          <div v-if="ledgerQuery.data.value" class="flex flex-wrap gap-3 text-sm">
            <span>
              <strong>{{ t("caisse.transactions.ledgerTotalBalance") }}</strong> ·
              {{
                amountFormatter(
                  ledgerQuery.data.value.boutique.soldeDisponibleFcfa + ledgerQuery.data.value.boutique.soldeGeleFcfa,
                )
              }}
            </span>
            <span
              >{{ t("caisse.transactions.available") }} ·
              {{ amountFormatter(ledgerQuery.data.value.boutique.soldeDisponibleFcfa) }}</span
            >
            <span
              >{{ t("caisse.transactions.held") }} ·
              {{ amountFormatter(ledgerQuery.data.value.boutique.soldeGeleFcfa) }}</span
            >
          </div>
        </div>

        <div v-if="ledgerQuery.isPending.value" class="mt-4 h-20 animate-pulse rounded-lg bg-muted" />
        <ApiErrorCard
          v-else-if="ledgerQuery.error.value"
          class="mt-4"
          :error="ledgerQuery.error.value"
          @retry="ledgerQuery.refetch()"
        />
        <p
          v-else-if="!ledgerQuery.data.value?.mouvements.length"
          class="py-8 text-center text-sm text-muted-foreground"
        >
          {{ t("caisse.transactions.noLedgerEntries") }}
        </p>
        <div v-else class="mt-4 overflow-x-auto">
          <table class="w-full min-w-[860px] text-left text-sm">
            <thead class="border-b text-xs uppercase text-muted-foreground">
              <tr>
                <th class="px-3 py-2">{{ t("caisse.transactions.date") }}</th>
                <th class="px-3 py-2">{{ t("caisse.transactions.ledgerOperation") }}</th>
                <th class="px-3 py-2">{{ t("caisse.transactions.ledgerEntries") }}</th>
                <th class="px-3 py-2 text-right">{{ t("caisse.transactions.availableAfter") }}</th>
                <th class="px-3 py-2 text-right">{{ t("caisse.transactions.heldAfter") }}</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-border">
              <tr v-for="movement in ledgerQuery.data.value.mouvements" :key="movement.id" class="align-top">
                <td class="whitespace-nowrap px-3 py-3">{{ dateFormatter.format(new Date(movement.creeLe)) }}</td>
                <td class="px-3 py-3">
                  <strong class="block">{{ movement.libelle }}</strong>
                  <span class="block text-xs text-muted-foreground">
                    {{ t(`caisse.transactions.ledgerTypes.${movement.type}`, movement.type) }}
                  </span>
                  <span class="block font-mono text-xs text-muted-foreground">{{ movement.reference }}</span>
                  <span v-if="movement.sousCommandeId" class="block text-xs text-muted-foreground">
                    {{ t("caisse.transactions.subOrder") }} · {{ movement.sousCommandeId }}
                  </span>
                </td>
                <td class="px-3 py-3">
                  <ul class="space-y-1">
                    <li v-for="(entry, index) in movement.ecritures" :key="`${entry.compte}-${index}`">
                      {{ t(`caisse.transactions.accounts.${entry.compte}`, entry.compte) }} ·
                      {{ t(`caisse.transactions.ledgerSens.${entry.sens}`, entry.sens) }} ·
                      <strong>{{ amountFormatter(ledgerMovementAmount(entry.sens, entry.montantFcfa)) }}</strong>
                      <span v-if="entry.libelle" class="block text-xs text-muted-foreground">{{ entry.libelle }}</span>
                    </li>
                  </ul>
                </td>
                <td class="whitespace-nowrap px-3 py-3 text-right">
                  {{ amountFormatter(movement.soldeDisponibleApresFcfa) }}
                </td>
                <td class="whitespace-nowrap px-3 py-3 text-right">
                  {{ amountFormatter(movement.soldeGeleApresFcfa) }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="mt-4 flex items-center justify-between gap-3">
          <span class="text-xs text-muted-foreground">
            {{
              t("caisse.transactions.ledgerPage", {
                page: ledgerQuery.data.value?.pagination.page ?? 1,
                pages: ledgerTotalPages,
                total: ledgerQuery.data.value?.pagination.total ?? 0,
              })
            }}
          </span>
          <div class="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              :disabled="ledgerPage <= 1 || ledgerQuery.isFetching.value"
              @click="ledgerPage -= 1"
            >
              {{ t("caisse.transactions.previous") }}
            </Button>
            <Button
              size="sm"
              variant="outline"
              :disabled="ledgerPage >= ledgerTotalPages || ledgerQuery.isFetching.value"
              @click="ledgerPage += 1"
            >
              {{ t("caisse.transactions.next") }}
            </Button>
          </div>
        </div>
      </div>
    </section>

    <section class="rounded-xl border border-border bg-card p-4 sm:p-5">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap gap-2" role="tablist" :aria-label="t('caisse.transactions.title')">
          <button
            v-for="item in tabs"
            :key="item"
            type="button"
            role="tab"
            :aria-selected="status === item"
            class="rounded-md px-3 py-2 text-sm font-medium"
            :class="status === item ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'"
            :data-testid="`transaction-status-${item}`"
            @click="selectStatus(item)"
          >
            {{ t(`caisse.transactions.status.${item}`) }}
            <span class="ml-1 opacity-80">({{ query.data.value?.compteurs[item] ?? 0 }})</span>
          </button>
        </div>
      </div>

      <div v-if="query.isPending.value" class="h-28 animate-pulse rounded-lg bg-muted" />
      <ApiErrorCard v-else-if="query.error.value" :error="query.error.value" @retry="query.refetch()" />
      <div v-else-if="!query.data.value?.elements.length" class="py-12 text-center text-sm text-muted-foreground">
        {{ t("caisse.transactions.empty") }}
      </div>
      <div v-else class="overflow-x-auto">
        <table class="w-full min-w-[980px] text-left text-sm">
          <thead class="border-b text-xs uppercase text-muted-foreground">
            <tr>
              <th class="px-3 py-2">{{ t("caisse.transactions.date") }}</th>
              <th class="px-3 py-2">{{ t("caisse.transactions.transaction") }}</th>
              <th class="px-3 py-2">{{ t("caisse.transactions.shopProducts") }}</th>
              <th class="px-3 py-2">{{ t("caisse.transactions.customer") }}</th>
              <th class="px-3 py-2">{{ t("caisse.transactions.method") }}</th>
              <th class="px-3 py-2">{{ t("caisse.transactions.statusTitle") }}</th>
              <th class="px-3 py-2 text-right">{{ t("caisse.transactions.amount") }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-border">
            <tr
              v-for="transaction in query.data.value.elements"
              :key="`${transaction.source}:${transaction.id}`"
              class="align-top"
            >
              <td class="whitespace-nowrap px-3 py-3">{{ dateFormatter.format(new Date(transaction.creeLe)) }}</td>
              <td class="px-3 py-3">
                <strong class="block">{{ transaction.reference }}</strong>
                <span class="block max-w-56 truncate font-mono text-xs text-muted-foreground">{{
                  transaction.id
                }}</span>
                <span class="text-xs text-muted-foreground">{{
                  t(`caisse.transactions.source.${transaction.source}`)
                }}</span>
              </td>
              <td class="max-w-72 px-3 py-3">
                <strong class="block">{{ shopNames(transaction) }}</strong>
                <span class="block text-xs text-muted-foreground">{{ productNames(transaction) }}</span>
                <details v-if="transaction.remboursements.length" class="mt-1 text-xs text-amber-800">
                  <summary class="cursor-pointer">
                    {{ t("caisse.transactions.refunds", { count: transaction.remboursements.length }) }}
                    · {{ amountFormatter(refundTotal(transaction)) }}
                  </summary>
                  <ul class="mt-1 space-y-1">
                    <li v-for="refund in transaction.remboursements" :key="refund.id">
                      {{ dateFormatter.format(new Date(refund.date)) }} · {{ refund.libelle }} ·
                      {{ amountFormatter(refund.montant) }}
                    </li>
                  </ul>
                </details>
              </td>
              <td class="px-3 py-3">
                <strong class="block">{{ transaction.client.nom || t("caisse.transactions.unknownCustomer") }}</strong>
                <span v-if="transaction.client.courriel" class="block text-xs text-muted-foreground">{{
                  transaction.client.courriel
                }}</span>
                <span v-if="transaction.client.telephone" class="block text-xs text-muted-foreground">{{
                  transaction.client.telephone
                }}</span>
              </td>
              <td class="px-3 py-3">
                <span class="block">{{ t(`caisse.moyen.${transaction.moyen}`, transaction.moyen) }}</span>
                <span
                  v-if="transaction.operateur || transaction.fournisseur"
                  class="block text-xs text-muted-foreground"
                >
                  {{ [transaction.operateur, transaction.fournisseur].filter(Boolean).join(" · ") }}
                </span>
              </td>
              <td class="px-3 py-3">
                <span
                  class="inline-flex rounded-full border px-2 py-1 text-xs"
                  :class="isUnrecoverable(transaction) ? 'border-amber-500 text-amber-800' : 'border-border'"
                >
                  {{
                    isUnrecoverable(transaction)
                      ? t("caisse.transactions.needsReview")
                      : t(`caisse.transactions.status.${transaction.statut}`)
                  }}
                </span>
                <span class="mt-1 block text-xs text-muted-foreground">
                  {{ t(`caisse.transactions.providerStatuses.${transaction.statutDetail}`, transaction.statutDetail) }}
                </span>
              </td>
              <td class="whitespace-nowrap px-3 py-3 text-right font-semibold">
                {{ amountFormatter(transaction.montant) }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="mt-4 flex items-center justify-between gap-3">
        <span class="text-xs text-muted-foreground">
          {{
            t("caisse.transactions.page", {
              page: query.data.value?.pagination.page ?? 1,
              pages: totalPages,
              total: query.data.value?.pagination.total ?? 0,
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
