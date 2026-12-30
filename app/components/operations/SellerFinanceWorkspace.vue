<script setup lang="ts">
// fallow-ignore-file complexity -- declarative finance workspace with withdrawal decision and proof states
import type {
  SellerPayoutStatus,
  SellerWithdrawalFilters,
  SellerWithdrawalStatus,
  SellerWithdrawalsPage,
} from "@/types/api/marketplace-operations"
import { computed, reactive, ref, watch } from "vue"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import {
  useSellerFinanceMutations,
  useSellerFinanceOverview,
  useSellerWithdrawals,
} from "@/composables/useMarketplaceOperations"
import { downloadBlob } from "@/utils/download-file"
import { exporterCsv } from "@/utils/export-csv"

const status = ref<SellerWithdrawalStatus | undefined>()
const payoutStatus = ref<SellerPayoutStatus | undefined>()
const dateDebut = ref("")
const dateFin = ref("")
const champDate = ref<"demande" | "decision" | "reversement">("demande")
const montantMin = ref<number>()
const montantMax = ref<number>()
const recherche = ref("")
const route = useRoute()
const shopId = ref(typeof route.query.boutique === "string" ? route.query.boutique : "")
const page = ref(1)
const shopsPage = ref(1)
const shopSearch = ref("")
const manualAmount = ref<number>()
const manualMode = ref<"especes" | "mobile_money" | "virement">("especes")
const manualReference = ref("")
const manualNote = ref("")
const manualShopId = ref("")
const manualShopSearch = ref("")
const manualProof = ref<File>()
const manualProofInputKey = ref(0)
const manualOpen = ref(false)
const manualIdempotencyKey = ref("")
const manualSavedReference = ref("")
const exportError = ref<unknown>(null)
const exporting = ref(false)
const statusesPsp: SellerPayoutStatus[] = [
  "prepare",
  "soumission_en_cours",
  "soumis",
  "reussi",
  "echec",
  "verification_requise",
]
watch([status, payoutStatus, dateDebut, dateFin, champDate, montantMin, montantMax, recherche, shopId], () => {
  page.value = 1
})
watch(shopSearch, () => {
  shopsPage.value = 1
})
watch([manualShopId, manualAmount, manualMode, manualReference, manualNote, manualProof], () => {
  manualIdempotencyKey.value = ""
})
watch(
  () => route.query.boutique,
  value => {
    shopId.value = typeof value === "string" ? value : ""
  },
)
const { t } = useI18n({ useScope: "local" })
function withdrawalStatusLabel(value: SellerWithdrawalStatus) {
  const labels: Record<SellerWithdrawalStatus, string> = {
    demande: t("withdrawalStatuses.demande"),
    approuve: t("withdrawalStatuses.approuve"),
    refuse: t("withdrawalStatuses.refuse"),
    reverse: t("withdrawalStatuses.reverse"),
    echec: t("withdrawalStatuses.echec"),
    annule: t("withdrawalStatuses.annule"),
  }
  return labels[value]
}
function payoutStatusLabel(value: SellerPayoutStatus) {
  const labels: Record<SellerPayoutStatus, string> = {
    prepare: t("payoutStatuses.prepare"),
    soumission_en_cours: t("payoutStatuses.soumission_en_cours"),
    soumis: t("payoutStatuses.soumis"),
    reussi: t("payoutStatuses.reussi"),
    echec: t("payoutStatuses.echec"),
    verification_requise: t("payoutStatuses.verification_requise"),
  }
  return labels[value]
}
const overviewFilters = computed(() => ({
  ...(shopSearch.value.trim() ? { recherche: shopSearch.value.trim() } : {}),
  page: shopsPage.value,
  taille: 10,
}))
const overviewQuery = useSellerFinanceOverview(overviewFilters)
const manualShopFilters = computed(() => ({
  ...(manualShopSearch.value.trim() ? { recherche: manualShopSearch.value.trim() } : {}),
  page: 1,
  taille: 100,
}))
const manualShopsQuery = useSellerFinanceOverview(manualShopFilters, manualOpen)
const manualShop = computed(() => manualShopsQuery.data.value?.boutiques.find(shop => shop.id === manualShopId.value))
const manualAmountExceedsAvailable = computed(
  () =>
    manualShop.value !== undefined &&
    Number.isSafeInteger(manualAmount.value) &&
    (manualAmount.value ?? 0) > manualShop.value.soldes.disponibleFcfa,
)
const filters = computed<SellerWithdrawalFilters>(() => ({
  ...(status.value ? { statut: status.value } : {}),
  ...(payoutStatus.value ? { statutReversement: payoutStatus.value } : {}),
  ...(shopId.value ? { boutiqueId: shopId.value } : {}),
  ...(dateDebut.value ? { dateDebut: dateDebut.value } : {}),
  ...(dateFin.value ? { dateFin: dateFin.value } : {}),
  champDate: champDate.value,
  ...(Number.isFinite(montantMin.value) ? { montantMinFcfa: montantMin.value } : {}),
  ...(Number.isFinite(montantMax.value) ? { montantMaxFcfa: montantMax.value } : {}),
  ...(recherche.value.trim() ? { recherche: recherche.value.trim() } : {}),
  page: page.value,
  taille: 20,
}))
const query = useSellerWithdrawals(filters)
if (import.meta.server) {
  await Promise.all([overviewQuery.suspense(), query.suspense()].map(read => read.catch(() => undefined)))
  // Errors remain available in each query and are rendered below.
}
const {
  acquireCommissions,
  recordManualWithdrawal,
  decideWithdrawal,
  initiateTransfer,
  reconcileTransfer,
  uploadTransferProof,
} = useSellerFinanceMutations()
const reasons = reactive<Record<string, string>>({})
const phones = reactive<Record<string, string>>({})
const proofFiles = reactive<Record<string, File | undefined>>({})
const statuses: SellerWithdrawalStatus[] = ["demande", "approuve", "refuse", "reverse", "echec", "annule"]
const money = new Intl.NumberFormat("fr-CM", { style: "currency", currency: "XAF", maximumFractionDigits: 0 })
const date = new Intl.DateTimeFormat("fr-CM", { dateStyle: "medium", timeStyle: "short" })
const proofError = ref<unknown>(null)
const downloading = ref(false)
const api = useApiFetch()
const mutationError = computed(
  () =>
    proofError.value ||
    acquireCommissions.error.value ||
    decideWithdrawal.error.value ||
    initiateTransfer.error.value ||
    reconcileTransfer.error.value ||
    uploadTransferProof.error.value,
)
function clearErrors() {
  proofError.value = null
  for (const mutation of [
    acquireCommissions,
    recordManualWithdrawal,
    decideWithdrawal,
    initiateTransfer,
    reconcileTransfer,
    uploadTransferProof,
  ])
    mutation.reset()
}
function submitManualWithdrawal() {
  const shop = manualShop.value
  const amount = manualAmount.value
  const motif = manualNote.value.trim()
  if (
    !shop ||
    !Number.isSafeInteger(amount) ||
    !amount ||
    amount < 5_000 ||
    amount > shop.soldes.disponibleFcfa ||
    motif.length < 5 ||
    !manualProof.value
  )
    return
  const cleIdempotence = manualIdempotencyKey.value || crypto.randomUUID()
  manualIdempotencyKey.value = cleIdempotence
  manualSavedReference.value = ""
  recordManualWithdrawal.mutate(
    {
      boutiqueId: shop.id,
      cleIdempotence,
      montantFcfa: amount,
      mode: manualMode.value,
      ...(manualReference.value.trim() ? { referenceExterne: manualReference.value.trim() } : {}),
      motif,
      fichier: manualProof.value,
    },
    {
      onSuccess: resultat => {
        manualSavedReference.value = resultat.reference
        manualOpen.value = false
        manualShopId.value = ""
        manualAmount.value = undefined
        manualMode.value = "especes"
        manualReference.value = ""
        manualNote.value = ""
        resetManualProofInput()
        manualIdempotencyKey.value = ""
      },
    },
  )
}
function selectManualProof(event: Event) {
  manualProof.value = (event.target as HTMLInputElement).files?.[0]
}
async function downloadProof(withdrawalId: string, proof: { id: string; nomCapture: string }) {
  proofError.value = null
  downloading.value = true
  try {
    downloadBlob(await $fetch<Blob>(proofUrl(withdrawalId, proof.id), { responseType: "blob" }), proof.nomCapture)
  } catch (error) {
    proofError.value = error
  } finally {
    downloading.value = false
  }
}

async function exportWithdrawals() {
  exportError.value = null
  exporting.value = true
  try {
    const taille = 100
    const premier = await api<SellerWithdrawalsPage>("/marketplace/finance/retraits", {
      query: { ...filters.value, page: 1, taille },
    })
    if (!premier) throw new Error(t("exportIncomplete"))
    if (premier.total > 10_000) throw new Error(t("exportLimit"))
    const demandes = [...premier.elements]
    for (let prochainePage = 2; prochainePage <= Math.ceil(premier.total / taille); prochainePage++) {
      const resultat = await api<typeof premier>("/marketplace/finance/retraits", {
        query: { ...filters.value, page: prochainePage, taille },
      })
      if (!resultat.elements.length) throw new Error(t("exportIncomplete"))
      demandes.push(...resultat.elements)
    }
    exporterCsv(
      `retraits-vendeurs-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        t("withdrawalReference"),
        t("shop"),
        t("seller"),
        t("createdAt"),
        t("withdrawalStatus"),
        t("payoutStatus"),
        t("amount"),
        t("destination"),
        t("bankReference"),
        t("pspReference"),
      ],
      demandes.map(item => [
        item.reference,
        item.boutique.nom,
        item.boutique.vendeur.nomLegal,
        item.creeLe,
        item.statut,
        item.reversementPsp?.statut,
        item.montantFcfa,
        item.documentDestination?.type ??
          (item.modeReversementManuel ? manualModeLabel(item.modeReversementManuel) : "—"),
        item.referenceExterne,
        item.reversementPsp?.transId,
      ]),
    )
  } catch (error) {
    exportError.value = error
  } finally {
    exporting.value = false
  }
}

function reject(id: string) {
  const motif = reasons[id]?.trim()
  if (motif) decideWithdrawal.mutate({ id, decision: "refuse", motif })
}
function transferLabel(payoutStatus: string | undefined) {
  return payoutStatus === "echec" ? t("retryTransfer") : t("startTransfer")
}

function openManualPayment() {
  manualSavedReference.value = ""
  resetManualProofInput()
  manualOpen.value = true
}

function resetManualProofInput() {
  manualProof.value = undefined
  manualProofInputKey.value += 1
}

function manualModeLabel(mode: string) {
  switch (mode) {
    case "especes":
      return t("manualModes.especes")
    case "mobile_money":
      return t("manualModes.mobile_money")
    case "virement":
      return t("manualModes.virement")
    default:
      return "—"
  }
}

function transfer(id: string) {
  const telephone = phones[id]?.trim()
  if (telephone) initiateTransfer.mutate({ id, telephone })
}
function selectProof(id: string, event: Event) {
  proofFiles[id] = (event.target as HTMLInputElement).files?.[0]
}
function uploadProof(id: string) {
  const file = proofFiles[id]
  if (file) uploadTransferProof.mutate({ id, file })
}
function proofUrl(withdrawalId: string, proofId: string) {
  return `/api/v1/marketplace/finance/retraits/${encodeURIComponent(withdrawalId)}/pieces/${encodeURIComponent(proofId)}`
}
</script>

<template>
  <div
    class="min-h-0 flex-1 overflow-y-auto border-t border-border bg-muted/60"
    data-testid="operations-seller-finance-workspace"
  >
    <div class="mx-auto max-w-7xl space-y-5 p-4 sm:p-6 lg:p-8">
      <section
        class="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-sm md:flex-row md:items-center md:justify-between"
      >
        <div>
          <p class="text-xs font-semibold uppercase tracking-wider text-primary">{{ t("eyebrow") }}</p>
          <h2 class="mt-1 font-heading text-xl font-bold">{{ t("title") }}</h2>
          <p class="mt-1 text-sm text-muted-foreground">{{ t("description") }}</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <Button variant="outline" data-testid="seller-manual-payment-open" @click="openManualPayment">
            <Icon name="ph:money" class="mr-2" />{{ t("sellerPayment") }}
          </Button>
          <Button
            variant="outline"
            :disabled="acquireCommissions.isPending.value"
            @click="acquireCommissions.mutate(100)"
            ><Icon name="ph:calculator" class="mr-2" />{{
              acquireCommissions.isPending.value ? t("calculating") : t("acquire")
            }}</Button
          >
        </div>
      </section>
      <p
        v-if="manualSavedReference"
        class="rounded-lg border border-success/20 bg-success/10 p-3 text-sm text-success"
        role="status"
      >
        {{ t("manualWithdrawalSaved", { reference: manualSavedReference }) }}
      </p>
      <ApiErrorCard
        v-if="overviewQuery.error.value"
        :error="overviewQuery.error.value"
        @retry="overviewQuery.refetch()"
      />
      <p
        v-else-if="overviewQuery.isPending.value"
        class="rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground"
      >
        {{ t("loadingOverview") }}
      </p>
      <section v-else-if="overviewQuery.data.value" class="space-y-4 rounded-xl border border-border bg-card p-4">
        <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <div class="rounded-lg border border-primary/30 bg-primary/5 p-3" data-testid="seller-finance-due-total">
            <p class="text-xs font-medium">{{ t("totalDue") }}</p>
            <strong class="text-lg">{{
              overviewQuery.data.value.totaux.totalDuFcfa == null
                ? "—"
                : money.format(overviewQuery.data.value.totaux.totalDuFcfa)
            }}</strong>
            <small class="mt-1 block text-muted-foreground">{{ t("dueHelp") }}</small>
          </div>
          <div class="rounded-lg bg-muted p-3" data-testid="seller-finance-available-total">
            <p class="text-xs text-muted-foreground">{{ t("availableTotal") }}</p>
            <strong>{{ money.format(overviewQuery.data.value.totaux.disponibleFcfa) }}</strong>
            <small class="mt-1 block text-muted-foreground">{{ t("availableTotalHelp") }}</small>
          </div>
          <div class="rounded-lg bg-muted p-3" data-testid="seller-finance-order-total">
            <p class="text-xs text-muted-foreground">{{ t("orderHolds") }}</p>
            <strong>{{
              overviewQuery.data.value.totaux.geleCommandesFcfa == null
                ? "—"
                : money.format(overviewQuery.data.value.totaux.geleCommandesFcfa)
            }}</strong>
          </div>
          <div class="rounded-lg bg-muted p-3">
            <p class="text-xs text-muted-foreground">{{ t("heldTotal") }}</p>
            <strong>{{ money.format(overviewQuery.data.value.totaux.geleFcfa) }}</strong>
          </div>
          <div class="rounded-lg bg-muted p-3">
            <p class="text-xs text-muted-foreground">{{ t("alreadyPaid") }}</p>
            <strong>{{ money.format(overviewQuery.data.value.totaux.retraitsEffectuesFcfa) }}</strong>
          </div>
        </div>
        <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div class="rounded-lg bg-muted p-3">
            <p class="text-xs text-muted-foreground">{{ t("pendingRequests") }}</p>
            <strong>{{ overviewQuery.data.value.totaux.demandesEnAttente }}</strong>
          </div>
          <div class="rounded-lg bg-muted p-3" data-testid="seller-finance-to-initiate">
            <p class="text-xs text-muted-foreground">{{ t("payoutsToInitiate") }}</p>
            <strong>{{ overviewQuery.data.value.totaux.reversementsAInitier }}</strong>
          </div>
          <div class="rounded-lg bg-muted p-3">
            <p class="text-xs text-muted-foreground">{{ t("payoutsInProgress") }}</p>
            <strong>{{ overviewQuery.data.value.totaux.reversementsEnCours }}</strong>
          </div>
          <div class="rounded-lg bg-warning/10 p-3">
            <p class="text-xs text-muted-foreground">{{ t("reconciliationRequired") }}</p>
            <strong>{{ overviewQuery.data.value.totaux.rapprochementsRequis }}</strong>
          </div>
        </div>
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 class="font-heading text-lg font-semibold">{{ t("shopsOverview") }}</h3>
            <p class="text-sm text-muted-foreground">{{ t("shopCount", { count: overviewQuery.data.value.total }) }}</p>
          </div>
          <Input v-model="shopSearch" class="max-w-sm" :placeholder="t('searchShop')" />
        </div>
        <p v-if="!overviewQuery.data.value.boutiques.length" class="text-sm text-muted-foreground">
          {{ t("noShops") }}
        </p>
        <div v-else class="grid gap-2">
          <button
            v-for="shop in overviewQuery.data.value.boutiques"
            :key="shop.id"
            type="button"
            class="grid grid-cols-2 gap-3 rounded-lg border border-border p-3 text-left text-sm break-words tabular-nums hover:bg-muted/70 md:grid-cols-3 xl:grid-cols-[minmax(0,1.5fr)_repeat(5,minmax(0,1fr))]"
            :class="{ 'border-primary bg-primary/5': shopId === shop.id }"
            :data-testid="`seller-finance-shop-${shop.id}`"
            @click="shopId = shop.id"
          >
            <span class="min-w-0">
              <strong class="block truncate">{{ shop.nom }}</strong>
              <small class="block truncate text-muted-foreground">{{ shop.vendeur.nomLegal }}</small>
            </span>
            <span data-testid="shop-due">
              <small class="block text-muted-foreground">{{ t("totalDue") }}</small>
              <strong>{{ shop.soldes.totalDuFcfa == null ? "—" : money.format(shop.soldes.totalDuFcfa) }}</strong>
            </span>
            <span
              ><small class="block text-muted-foreground">{{ t("availableTotal") }}</small
              >{{ money.format(shop.soldes.disponibleFcfa) }}</span
            >
            <span
              ><small class="block text-muted-foreground">{{ t("orderHolds") }}</small
              >{{ shop.soldes.geleCommandesFcfa == null ? "—" : money.format(shop.soldes.geleCommandesFcfa) }}</span
            >
            <span
              ><small class="block text-muted-foreground">{{ t("held") }}</small
              >{{ money.format(shop.soldes.geleFcfa) }}</span
            >
            <span data-testid="shop-paid">
              <small class="block text-muted-foreground">{{ t("alreadyPaid") }}</small>
              {{ money.format(shop.retraitsEffectuesFcfa) }}
            </span>
            <span
              v-if="
                shop.demandesEnAttente ||
                shop.reversementsAInitier ||
                shop.reversementsEnCours ||
                shop.rapprochementsRequis
              "
              class="col-span-full grid grid-cols-2 gap-2 border-t pt-2 md:grid-cols-4"
            >
              <span
                ><small class="block text-muted-foreground">{{ t("pendingShort") }}</small
                >{{ shop.demandesEnAttente }}</span
              >
              <span
                ><small class="block text-muted-foreground">{{ t("payoutsToInitiateShort") }}</small
                >{{ shop.reversementsAInitier }}</span
              >
              <span
                ><small class="block text-muted-foreground">{{ t("payoutsInProgressShort") }}</small
                >{{ shop.reversementsEnCours }}</span
              >
              <span
                ><small class="block text-muted-foreground">{{ t("reconciliationShort") }}</small
                >{{ shop.rapprochementsRequis }}</span
              >
            </span>
          </button>
        </div>
        <nav
          v-if="overviewQuery.data.value.total > overviewQuery.data.value.taille"
          class="flex items-center justify-center gap-3"
        >
          <Button variant="outline" :disabled="shopsPage <= 1 || overviewQuery.isFetching.value" @click="shopsPage--">{{
            t("previous")
          }}</Button>
          <span class="text-sm"
            >{{ shopsPage }} / {{ Math.ceil(overviewQuery.data.value.total / overviewQuery.data.value.taille) }}</span
          >
          <Button
            variant="outline"
            :disabled="
              shopsPage * overviewQuery.data.value.taille >= overviewQuery.data.value.total ||
              overviewQuery.isFetching.value
            "
            @click="shopsPage++"
            >{{ t("next") }}</Button
          >
        </nav>
      </section>
      <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
        <p class="text-sm text-muted-foreground">{{ shopId ? t("selectedShop") : t("chooseShop") }}</p>
        <Button v-if="shopId" variant="outline" @click="shopId = ''">{{ t("clearShop") }}</Button>
        <NuxtLinkLocale
          :to="{ path: '/operations', query: { tab: 'payment-gateway' } }"
          class="text-sm font-semibold text-primary underline underline-offset-4"
          >{{ t("payments") }}</NuxtLinkLocale
        >
        <NuxtLinkLocale
          :to="{ path: '/operations', query: { tab: 'marketplace-disputes' } }"
          class="text-sm font-semibold text-primary underline underline-offset-4"
          >{{ t("refunds") }}</NuxtLinkLocale
        >
      </div>
      <OperationsFinanceLedger v-if="shopId" :key="shopId" :shop-id="shopId" />
      <Dialog v-model:open="manualOpen">
        <DialogContent class="max-h-[92vh] overflow-y-auto sm:max-w-xl" data-testid="seller-manual-payment-form">
          <DialogHeader>
            <DialogTitle>{{ t("sellerPayment") }}</DialogTitle>
            <DialogDescription>{{ t("sellerPaymentHelp") }}</DialogDescription>
          </DialogHeader>
          <form class="grid gap-4" @submit.prevent="submitManualWithdrawal">
            <ApiErrorCard
              v-if="recordManualWithdrawal.error.value"
              :error="recordManualWithdrawal.error.value"
              @retry="submitManualWithdrawal"
            />
            <ApiErrorCard
              v-if="manualShopsQuery.error.value"
              :error="manualShopsQuery.error.value"
              @retry="manualShopsQuery.refetch()"
            />
            <label class="grid gap-1 text-sm">
              {{ t("seller") }}
              <Input v-model="manualShopSearch" :placeholder="t('searchShop')" />
              <select
                v-model="manualShopId"
                required
                class="h-10 rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="">{{ t("selectSeller") }}</option>
                <option v-for="shop in manualShopsQuery.data.value?.boutiques ?? []" :key="shop.id" :value="shop.id">
                  {{ shop.vendeur.nomLegal }} — {{ shop.nom }}
                </option>
              </select>
              <span v-if="manualShopsQuery.isPending.value" class="text-xs text-muted-foreground">
                {{ t("loadingOverview") }}
              </span>
              <span
                v-else-if="!manualShopsQuery.error.value && !manualShopsQuery.data.value?.boutiques.length"
                class="text-xs text-muted-foreground"
              >
                {{ t("noShops") }}
              </span>
            </label>
            <label class="grid gap-1 text-sm">
              {{ t("amount") }}
              <Input v-model.number="manualAmount" type="number" min="5000" step="1" required />
              <span v-if="manualShop" class="text-xs text-muted-foreground">
                {{ t("manualAvailable", { amount: money.format(manualShop.soldes.disponibleFcfa) }) }}
              </span>
              <span v-if="manualAmountExceedsAvailable" class="text-xs text-destructive" role="alert">
                {{ t("manualExceedsAvailable") }}
              </span>
            </label>
            <label class="grid gap-1 text-sm">
              {{ t("manualMode") }}
              <select v-model="manualMode" class="h-10 rounded-md border border-input bg-background px-3 text-sm">
                <option value="especes">{{ t("manualModes.especes") }}</option>
                <option value="mobile_money">{{ t("manualModes.mobile_money") }}</option>
                <option value="virement">{{ t("manualModes.virement") }}</option>
              </select>
            </label>
            <label class="grid gap-1 text-sm">
              {{ t("externalReferenceOptional") }}
              <Input v-model="manualReference" maxlength="160" />
            </label>
            <label class="grid gap-1 text-sm">
              {{ t("manualReason") }}
              <textarea
                v-model="manualNote"
                maxlength="1000"
                rows="3"
                required
                class="rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </label>
            <label class="grid gap-1 text-sm">
              {{ t("paymentProof") }}
              <Input
                :key="manualProofInputKey"
                type="file"
                accept="application/pdf,image/jpeg,image/png,image/webp"
                required
                @change="selectManualProof"
              />
              <span class="text-xs text-muted-foreground">{{ t("paymentProofHelp") }}</span>
            </label>
            <DialogFooter>
              <Button
                type="submit"
                :disabled="
                  recordManualWithdrawal.isPending.value ||
                  !manualShopId ||
                  !Number.isSafeInteger(manualAmount) ||
                  !manualAmount ||
                  manualAmount < 5000 ||
                  manualAmountExceedsAvailable ||
                  manualNote.trim().length < 5 ||
                  !manualProof
                "
              >
                {{ recordManualWithdrawal.isPending.value ? t("manualWithdrawalSaving") : t("recordManualWithdrawal") }}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <ApiErrorCard v-if="mutationError" :error="mutationError" @retry="clearErrors" />
      <div
        v-if="acquireCommissions.data.value"
        class="rounded-lg border border-success/20 bg-success/10 p-4 text-sm text-success"
      >
        {{
          t("acquired", {
            count: acquireCommissions.data.value.acquises,
            amount: money.format(acquireCommissions.data.value.netVendeurTotalFcfa),
          })
        }}
      </div>
      <div class="space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 class="font-heading text-lg font-semibold">{{ t("withdrawals") }}</h3>
            <p class="text-sm text-muted-foreground">{{ t("count", { count: query.data.value?.total ?? 0 }) }}</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <Button variant="outline" :disabled="exporting || !query.data.value?.total" @click="exportWithdrawals">
              {{ exporting ? t("exporting") : t("export") }}
            </Button>
            <select
              v-model="status"
              :aria-label="t('allStatuses')"
              class="h-9 rounded-md border border-input bg-background px-3 text-sm"
            >
              <option :value="undefined">{{ t("allStatuses") }}</option>
              <option v-for="value in statuses" :key="value" :value="value">
                {{ withdrawalStatusLabel(value) }} ({{ query.data.value?.comptesParStatut[value] ?? 0 }})
              </option>
            </select>
            <select
              v-model="payoutStatus"
              :aria-label="t('allPayoutStatuses')"
              class="h-9 rounded-md border border-input bg-background px-3 text-sm"
            >
              <option :value="undefined">{{ t("allPayoutStatuses") }}</option>
              <option v-for="value in statusesPsp" :key="value" :value="value">
                {{ payoutStatusLabel(value) }}
              </option>
            </select>
          </div>
        </div>
        <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <Input v-model="recherche" :placeholder="t('searchWithdrawal')" />
          <label class="grid gap-1 text-xs text-muted-foreground"
            >{{ t("dateBasedOn") }}
            <select v-model="champDate" class="h-10 rounded-md border border-input bg-background px-3 text-sm">
              <option value="demande">{{ t("requestDate") }}</option>
              <option value="decision">{{ t("decisionDate") }}</option>
              <option value="reversement">{{ t("payoutDate") }}</option>
            </select>
          </label>
          <label class="grid gap-1 text-xs text-muted-foreground"
            >{{ t("from") }}<Input v-model="dateDebut" type="date"
          /></label>
          <label class="grid gap-1 text-xs text-muted-foreground"
            >{{ t("to") }}<Input v-model="dateFin" type="date"
          /></label>
          <label class="grid gap-1 text-xs text-muted-foreground"
            >{{ t("minAmount") }}<Input v-model.number="montantMin" type="number" min="0"
          /></label>
          <label class="grid gap-1 text-xs text-muted-foreground"
            >{{ t("maxAmount") }}<Input v-model.number="montantMax" type="number" min="0"
          /></label>
        </div>
      </div>
      <ApiErrorCard v-if="exportError" :error="exportError" />
      <ApiErrorCard v-if="query.error.value" :error="query.error.value" @retry="() => void query.refetch()" />
      <div v-else-if="query.isPending.value" class="grid gap-3">
        <div v-for="n in 5" :key="n" class="h-28 animate-pulse rounded-xl bg-card" />
      </div>
      <EmptyStateCard v-else-if="!query.data.value?.elements.length" icon="ph:wallet" :text="t('empty')" />
      <div v-else class="grid gap-4">
        <article
          v-for="item in query.data.value.elements"
          :key="item.id"
          class="rounded-xl border border-border bg-card p-5 shadow-sm"
        >
          <header class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div class="flex items-center gap-2">
                <strong class="text-base">{{ item.reference }}</strong
                ><Badge variant="secondary" class="capitalize">{{ item.statut.replaceAll("_", " ") }}</Badge>
              </div>
              <p class="mt-1 text-sm text-muted-foreground">
                {{ item.boutique.nom }} · {{ item.boutique.vendeur.nomLegal }} ·
                {{ date.format(new Date(item.creeLe)) }}
              </p>
            </div>
            <strong class="text-lg text-primary">{{ money.format(item.montantFcfa) }}</strong>
          </header>
          <dl class="mt-4 grid gap-3 border-t border-border pt-4 text-sm sm:grid-cols-3">
            <div>
              <dt class="text-muted-foreground">{{ t("destination") }}</dt>
              <dd class="font-medium">
                {{
                  item.documentDestination?.type.toUpperCase() ??
                  (item.modeReversementManuel ? manualModeLabel(item.modeReversementManuel) : "—")
                }}
              </dd>
            </div>
            <div>
              <dt class="text-muted-foreground">{{ t("payoutStatus") }}</dt>
              <dd class="font-medium">
                {{
                  item.modeReversementManuel
                    ? t("manualPaid")
                    : (item.reversementPsp?.statut.replaceAll("_", " ") ?? t("notStarted"))
                }}
              </dd>
            </div>
            <div>
              <dt class="text-muted-foreground">{{ t("bankReference") }}</dt>
              <dd class="font-medium">{{ item.referenceExterne ?? "—" }}</dd>
            </div>
          </dl>
          <div
            v-if="item.statut === 'demande'"
            class="mt-4 grid gap-3 rounded-lg bg-muted p-4 md:grid-cols-[1fr_auto_auto]"
          >
            <Input v-model="reasons[item.id]" :placeholder="t('refusalReason')" /><Button
              variant="outline"
              :disabled="decideWithdrawal.isPending.value || !reasons[item.id]?.trim()"
              @click="reject(item.id)"
              >{{ t("reject") }}</Button
            ><Button
              :disabled="decideWithdrawal.isPending.value"
              @click="decideWithdrawal.mutate({ id: item.id, decision: 'approuve' })"
              >{{ t("approve") }}</Button
            >
          </div>
          <div v-if="item.statut === 'approuve'" class="mt-4 space-y-3 rounded-lg bg-muted p-4">
            <div
              v-if="
                !item.reversementPsp ||
                item.reversementPsp.statut === 'echec' ||
                item.reversementPsp.statut === 'prepare'
              "
              class="grid gap-3 md:grid-cols-[1fr_auto]"
            >
              <Input v-model="phones[item.id]" inputmode="tel" :placeholder="t('payoutPhone')" />
              <Button
                :disabled="initiateTransfer.isPending.value || !phones[item.id]?.trim()"
                @click="transfer(item.id)"
              >
                {{ transferLabel(item.reversementPsp?.statut) }}
              </Button>
            </div>
            <div
              v-else-if="
                item.reversementPsp.statut === 'soumission_en_cours' ||
                item.reversementPsp.statut === 'soumis' ||
                item.reversementPsp.statut === 'verification_requise'
              "
              class="flex flex-wrap items-center justify-between gap-3"
            >
              <p class="text-sm text-muted-foreground">
                {{
                  t("payoutPending", {
                    reference: item.reversementPsp.transId ?? item.reversementPsp.referenceInterne,
                  })
                }}
              </p>
              <Button
                v-if="item.reversementPsp.transId || item.reversementPsp.statut === 'verification_requise'"
                variant="outline"
                :disabled="reconcileTransfer.isPending.value"
                :data-testid="`seller-payout-reconcile-${item.id}`"
                @click="reconcileTransfer.mutate(item.id)"
              >
                {{ t("reconcile") }}
              </Button>
            </div>
            <p v-if="item.reversementPsp?.raisonEchec" class="text-sm text-destructive">
              {{ item.reversementPsp.raisonEchec }}
            </p>
          </div>
          <div
            v-if="item.statut === 'approuve' || item.statut === 'reverse'"
            class="mt-3 grid gap-3 rounded-lg border border-dashed border-border p-3 md:grid-cols-[1fr_auto]"
          >
            <Input
              type="file"
              accept="application/pdf,image/jpeg,image/png,image/webp"
              @change="selectProof(item.id, $event)"
            />
            <Button
              variant="outline"
              :disabled="uploadTransferProof.isPending.value || !proofFiles[item.id]"
              @click="uploadProof(item.id)"
            >
              {{ t("uploadProof") }}
            </Button>
          </div>
          <div v-if="item.piecesJustificatives?.length" class="mt-3 flex flex-wrap gap-2">
            <button
              v-for="piece in item.piecesJustificatives"
              :key="piece.id"
              type="button"
              :disabled="downloading || !!piece.purgeeLe || (!!piece.statutAnalyse && piece.statutAnalyse !== 'saine')"
              @click="downloadProof(item.id, piece)"
              class="inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1.5 text-xs font-medium hover:bg-muted"
              :title="piece.empreinteSha256"
            >
              <Icon name="ph:file-arrow-down" />{{ piece.nomCapture }}
              <span v-if="piece.purgeeLe || (piece.statutAnalyse && piece.statutAnalyse !== 'saine')">
                · {{ t("unavailableProof") }}</span
              >
            </button>
          </div>
          <p v-if="item.motifDecision" class="mt-3 text-sm text-muted-foreground">
            {{ t("decision") }} {{ item.motifDecision }}
          </p>
          <dl class="mt-4 grid gap-2 border-t border-border pt-3 text-xs text-muted-foreground sm:grid-cols-2">
            <div>
              <dt>{{ t("decidedAt") }}</dt>
              <dd>{{ item.decideLe ? date.format(new Date(item.decideLe)) : "—" }}</dd>
            </div>
            <div>
              <dt>{{ t("paidAt") }}</dt>
              <dd>{{ item.reverseLe ? date.format(new Date(item.reverseLe)) : "—" }}</dd>
            </div>
            <div v-if="item.reversementPsp">
              <dt>{{ t("attempts") }}</dt>
              <dd>{{ item.reversementPsp.tentatives }} · {{ item.reversementPsp.transId ?? "—" }}</dd>
            </div>
            <div v-if="item.reversementPsp">
              <dt>{{ t("checkedAt") }}</dt>
              <dd>{{ item.reversementPsp.verifieLe ? date.format(new Date(item.reversementPsp.verifieLe)) : "—" }}</dd>
            </div>
          </dl>
        </article>
      </div>
      <nav
        v-if="query.data.value && query.data.value.total > query.data.value.taille"
        class="flex items-center justify-center gap-3"
      >
        <Button variant="outline" :disabled="page <= 1 || query.isFetching.value" @click="page--">{{
          t("previous")
        }}</Button
        ><span class="text-sm">{{ page }} / {{ Math.ceil(query.data.value.total / query.data.value.taille) }}</span
        ><Button
          variant="outline"
          :disabled="page * query.data.value.taille >= query.data.value.total || query.isFetching.value"
          @click="page++"
          >{{ t("next") }}</Button
        >
      </nav>
    </div>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "unavailableProof": "Unavailable (purged or security scan pending)",
    "shop": "Shop account",
    "allShops": "All shops — select a shop to view its ledger",
    "available": "Accounting balance available",
    "availableTotalHelp": "Available amount after deducting reserves.",
    "held": "Pending withdrawals",
    "orderHolds": "Orders on hold",
    "totalDue": "Total outstanding",
    "dueHelp": "Includes held orders and pending withdrawals.",
    "alreadyPaid": "Already paid",
    "shopCount": "Shops: {count}",
    "availableTotal": "Available to pay",
    "heldTotal": "Pending withdrawals",
    "pendingRequests": "Withdrawal requests to review",
    "payoutsToInitiate": "Payouts to initiate or retry",
    "payoutsInProgress": "Payouts in progress",
    "reconciliationRequired": "PSP payouts requiring reconciliation",
    "shopsOverview": "Shop balances and actions",
    "loadingOverview": "Loading shop finance overview…",
    "searchShop": "Search shop or seller",
    "noShops": "No shops found.",
    "pendingShort": "To review",
    "payoutsToInitiateShort": "To pay / retry",
    "payoutsInProgressShort": "In progress",
    "reconciliationShort": "To reconcile",
    "selectedShop": "Selected shop ledger is shown below.",
    "chooseShop": "Select a shop above to view its ledger.",
    "clearShop": "Clear selection",
    "payments": "Payments and PSP reconciliation",
    "refunds": "Returns and refunds",
    "decidedAt": "Decision date",
    "paidAt": "Payout date",
    "attempts": "PSP attempts and reference",
    "checkedAt": "Last PSP check",
    "previous": "Previous",
    "next": "Next",
    "eyebrow": "Seller financial cycle",
    "title": "Commissions, holds and transfers",
    "description": "Orders close automatically after the five-day return period once payment is verified and any disputes are resolved. Run catch-up to process overdue orders.",
    "calculating": "Calculating…",
    "acquire": "Run catch-up",
    "acquired": "Catch-up completed for {count} order(s). Seller credits total {amount}.",
    "withdrawals": "Withdrawal requests",
    "count": "{count} request(s)",
    "allStatuses": "All statuses",
    "allPayoutStatuses": "All payout statuses",
    "searchWithdrawal": "Search reference, shop or seller",
    "dateBasedOn": "Date field",
    "requestDate": "Request date",
    "decisionDate": "Decision date",
    "payoutDate": "Payout date",
    "from": "From",
    "to": "To",
    "minAmount": "Minimum amount (XAF)",
    "maxAmount": "Maximum amount (XAF)",
    "export": "Export CSV",
    "exporting": "Preparing CSV…",
    "exportLimit": "More than 10,000 rows: narrow the filters before exporting.",
    "exportIncomplete": "The export is incomplete. Retry or narrow the date range.",
    "withdrawalReference": "Withdrawal reference",
    "seller": "Seller",
    "createdAt": "Request date",
    "withdrawalStatus": "Withdrawal status",
    "amount": "Amount (XAF)",
    "manualAvailable": "Available accounting balance: {amount}",
    "manualExceedsAvailable": "The manual payout cannot exceed the available accounting balance.",
    "pspReference": "PSP reference",
    "withdrawalStatuses": {
      "demande": "Requested",
      "approuve": "Approved",
      "refuse": "Refused",
      "reverse": "Paid",
      "echec": "Failed",
      "annule": "Cancelled"
    },
    "payoutStatuses": {
      "prepare": "Prepared",
      "soumission_en_cours": "Submission in progress",
      "soumis": "Submitted",
      "reussi": "Succeeded",
      "echec": "Failed",
      "verification_requise": "Reconciliation required"
    },
    "empty": "No withdrawal request for this filter.",
    "destination": "Destination",
    "sellerPayment": "Pay seller",
    "sellerPaymentHelp": "Record a payment already made to a seller. Choose the shop, enter the amount and attach proof.",
    "selectSeller": "Choose a seller / shop",
    "paymentProof": "Payment proof (required)",
    "paymentProofHelp": "PDF, JPEG, PNG or WebP; maximum 10 MiB.",
    "manualMode": "Payment method",
    "manualModes": { "especes": "Cash", "mobile_money": "Mobile Money", "virement": "Bank transfer" },
    "externalReferenceOptional": "External reference (optional)",
    "manualReason": "Details / recipient (required)",
    "recordManualWithdrawal": "Record seller payment",
    "manualWithdrawalSaving": "Recording payment…",
    "manualWithdrawalSaved": "Seller payment recorded ({reference}).",
    "payoutStatus": "Payout status",
    "notStarted": "Not started",
    "manualPaid": "Manual payment confirmed",
    "bankReference": "Bank reference",
    "refusalReason": "Required reason for rejection",
    "reject": "Reject and release",
    "approve": "Approve",
    "payoutPhone": "Mobile Money number (e.g. 699000001)",
    "startTransfer": "Send payout",
    "retryTransfer": "Retry payout",
    "payoutPending": "Kratospay reference: {reference}",
    "reconcile": "Check with Kratospay",
    "uploadProof": "Upload supporting document",
    "decision": "Decision:"
  },
  "fr": {
    "unavailableProof": "Indisponible (purgée ou analyse de sécurité non validée)",
    "shop": "Compte boutique",
    "allShops": "Toutes les boutiques — choisir pour consulter le registre",
    "available": "Solde comptable disponible",
    "availableTotalHelp": "Montant disponible après déduction des réserves.",
    "held": "Retraits en cours",
    "orderHolds": "Commandes gelées",
    "totalDue": "Total restant dû",
    "dueHelp": "Inclut les commandes gelées et les retraits en cours.",
    "alreadyPaid": "Déjà versé",
    "shopCount": "Boutiques : {count}",
    "availableTotal": "Disponible au paiement",
    "heldTotal": "Retraits en cours",
    "pendingRequests": "Demandes de retrait à examiner",
    "payoutsToInitiate": "Reversements à initier ou relancer",
    "payoutsInProgress": "Reversements en cours",
    "reconciliationRequired": "Reversements PSP à rapprocher",
    "shopsOverview": "Soldes et actions par boutique",
    "loadingOverview": "Chargement de la synthèse des boutiques…",
    "searchShop": "Rechercher une boutique ou un vendeur",
    "noShops": "Aucune boutique trouvée.",
    "pendingShort": "À examiner",
    "payoutsToInitiateShort": "À verser / relancer",
    "payoutsInProgressShort": "En cours",
    "reconciliationShort": "À rapprocher",
    "selectedShop": "Le registre de la boutique sélectionnée s’affiche ci-dessous.",
    "chooseShop": "Sélectionnez une boutique ci-dessus pour consulter son registre.",
    "clearShop": "Retirer la sélection",
    "payments": "Paiements et rapprochements PSP",
    "refunds": "Retours et remboursements",
    "decidedAt": "Date de décision",
    "paidAt": "Date de reversement",
    "attempts": "Tentatives et référence PSP",
    "checkedAt": "Dernière vérification PSP",
    "previous": "Précédent",
    "next": "Suivant",
    "eyebrow": "Cycle financier vendeur",
    "title": "Commissions, gels et reversements",
    "description": "La clôture est automatique après les 5 jours de retour, une fois l’encaissement vérifié et les litiges résolus. Le rattrapage traite les commandes en retard.",
    "calculating": "Calcul…",
    "acquire": "Rattraper les clôtures",
    "acquired": "Rattrapage terminé pour {count} commande(s). Montant crédité aux vendeurs • {amount}.",
    "withdrawals": "Demandes de retrait",
    "count": "{count} demande(s)",
    "allStatuses": "Tous les statuts",
    "allPayoutStatuses": "Tous les statuts de reversement",
    "searchWithdrawal": "Rechercher une référence, boutique ou vendeur",
    "dateBasedOn": "Date concernée",
    "requestDate": "Date de demande",
    "decisionDate": "Date de décision",
    "payoutDate": "Date de reversement",
    "from": "Du",
    "to": "Au",
    "minAmount": "Montant minimum (FCFA)",
    "maxAmount": "Montant maximum (FCFA)",
    "export": "Exporter CSV",
    "exporting": "Préparation du CSV…",
    "exportLimit": "Plus de 10 000 lignes : précisez les filtres avant d’exporter.",
    "exportIncomplete": "L’export est incomplet. Réessayez ou réduisez la période.",
    "withdrawalReference": "Référence retrait",
    "seller": "Vendeur",
    "createdAt": "Date de demande",
    "withdrawalStatus": "Statut retrait",
    "amount": "Montant (FCFA)",
    "manualAvailable": "Solde comptable disponible : {amount}",
    "manualExceedsAvailable": "Le retrait manuel ne peut pas dépasser le solde comptable disponible.",
    "pspReference": "Référence PSP",
    "withdrawalStatuses": {
      "demande": "Demandée",
      "approuve": "Approuvée",
      "refuse": "Refusée",
      "reverse": "Versée",
      "echec": "Échec",
      "annule": "Annulée"
    },
    "payoutStatuses": {
      "prepare": "Préparé",
      "soumission_en_cours": "Soumission en cours",
      "soumis": "Soumis",
      "reussi": "Réussi",
      "echec": "Échec",
      "verification_requise": "Rapprochement requis"
    },
    "empty": "Aucune demande de retrait dans ce filtre.",
    "destination": "Destination / mode de paiement",
    "sellerPayment": "Paiement vendeur",
    "sellerPaymentHelp": "Enregistrez un paiement déjà effectué au vendeur. Choisissez sa boutique, indiquez le montant et joignez la preuve.",
    "selectSeller": "Choisir un vendeur / une boutique",
    "paymentProof": "Preuve de paiement (obligatoire)",
    "paymentProofHelp": "PDF, JPEG, PNG ou WebP; 10 Mio maximum.",
    "manualMode": "Mode de paiement",
    "manualModes": { "especes": "Espèces", "mobile_money": "Mobile Money", "virement": "Virement bancaire" },
    "externalReferenceOptional": "Référence externe (facultative)",
    "manualReason": "Détails / bénéficiaire (obligatoire)",
    "recordManualWithdrawal": "Enregistrer le paiement vendeur",
    "manualWithdrawalSaving": "Enregistrement du paiement…",
    "manualWithdrawalSaved": "Paiement vendeur enregistré ({reference}).",
    "payoutStatus": "Statut PSP",
    "notStarted": "Non démarré",
    "manualPaid": "Paiement manuel confirmé",
    "bankReference": "Référence bancaire",
    "refusalReason": "Motif obligatoire en cas de refus",
    "reject": "Refuser et dégeler",
    "approve": "Approuver",
    "payoutPhone": "Numéro Mobile Money (ex. 699000001)",
    "startTransfer": "Envoyer le reversement",
    "retryTransfer": "Relancer le reversement",
    "payoutPending": "Référence Kratospay : {reference}",
    "reconcile": "Vérifier chez Kratospay",
    "uploadProof": "Ajouter un justificatif",
    "decision": "Décision :"
  }
}
</i18n>
