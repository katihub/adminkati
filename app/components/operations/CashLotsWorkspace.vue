<script setup lang="ts">
import type { CaisseListFilters, CaisseLotsFilters, StatutLotCaisse } from "@/types/api/caisse"
import { computed, ref, watch } from "vue"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useCachedSession } from "@/composables/useCachedSession"
import { useCaisseLot, useCaisseLotMutations, useCaisseLots, useCaisses } from "@/composables/useCaisse"
import { useToastAction } from "@/composables/useToastAction"
import { formatLabelSeau } from "@/utils/dates"
import { formatMontant } from "@/utils/money"

const PAGE_SIZE = 20
const CAISSE_PAGE_SIZE = 50
const MAX_CAISES_PER_LOT = 100
const LOT_STATUSES: StatutLotCaisse[] = ["ouvert", "scelle", "depose", "litige", "cloture"]

const { t, locale } = useI18n()
const session = useCachedSession()
const run = useToastAction()
const mutations = useCaisseLotMutations()
const lotPage = ref(1)
const candidatePage = ref(1)
const statusFilter = ref<StatutLotCaisse | "">("")
const selectedLotId = ref<string | null>(null)
const sealNumber = ref("")
const selectedCaisseIds = ref<Set<string>>(new Set())
const depositAmount = ref<string | number>("")
const depositReference = ref("")
const depositReason = ref("")
const arbitrationDecision = ref("")

const canManageLots = computed(
  () => session.value?.roles.some(role => role === "direction" || role === "comptoir") ?? false,
)
const canSettleLots = computed(() => session.value?.roles.includes("direction") ?? false)
const lotFilters = computed<CaisseLotsFilters>(() => ({
  page: lotPage.value,
  parPage: PAGE_SIZE,
  ...(statusFilter.value ? { statut: statusFilter.value } : {}),
}))
const lotsQuery = useCaisseLots(lotFilters)
const lots = computed(() => lotsQuery.data.value?.elements ?? [])
const activeLotId = computed(() => selectedLotId.value ?? lots.value[0]?.id ?? null)
const lotQuery = useCaisseLot(activeLotId)
const lot = computed(() => lotQuery.data.value)
const candidateFilters = computed<CaisseListFilters>(() => ({
  page: candidatePage.value,
  parPage: CAISSE_PAGE_SIZE,
  statut: "validee",
  sansLot: true,
}))
const candidatesQuery = useCaisses(candidateFilters)
const candidates = computed(() => candidatesQuery.data.value?.elements ?? [])
const pending = computed(
  () => mutations.create.isPending.value || mutations.deposit.isPending.value || mutations.arbitrate.isPending.value,
)
const parsedDeposit = computed(() => Number(String(depositAmount.value ?? "").trim()))
const depositHasGap = computed(() => lot.value !== undefined && parsedDeposit.value !== lot.value.montantCompte)
const canSubmitDeposit = computed(
  () =>
    Number.isSafeInteger(parsedDeposit.value) &&
    parsedDeposit.value >= 0 &&
    depositReference.value.trim().length >= 3 &&
    (!depositHasGap.value || depositReason.value.trim().length >= 5),
)
const sealPageCount = computed(() =>
  Math.max(1, Math.ceil((candidatesQuery.data.value?.pagination.total ?? 0) / CAISSE_PAGE_SIZE)),
)
const lotPageCount = computed(() => Math.max(1, Math.ceil((lotsQuery.data.value?.pagination.total ?? 0) / PAGE_SIZE)))

function amount(value: number | null) {
  return value === null ? "—" : formatMontant(value, locale.value).affiche
}

function day(value: string) {
  return formatLabelSeau(value, "jour", locale.value)
}

function isSelected(id: string) {
  return selectedCaisseIds.value.has(id)
}

function toggleCaisse(id: string) {
  const selection = new Set(selectedCaisseIds.value)
  if (selection.has(id)) selection.delete(id)
  else if (selection.size < MAX_CAISES_PER_LOT) selection.add(id)
  selectedCaisseIds.value = selection
}

async function sealLot() {
  const numeroScelle = sealNumber.value.trim()
  if (numeroScelle.length < 3 || selectedCaisseIds.value.size === 0) return
  const success = await run(
    () =>
      mutations.create.mutateAsync({
        caisseIds: [...selectedCaisseIds.value],
        numeroScelle,
      }),
    t("caisse.lots.createSuccess"),
  )
  if (!success) return
  sealNumber.value = ""
  selectedCaisseIds.value = new Set()
  candidatePage.value = 1
  await lotsQuery.refetch()
  selectedLotId.value = lotsQuery.data.value?.elements[0]?.id ?? null
}

async function depositLot() {
  const currentLot = lot.value
  if (!currentLot || !canSubmitDeposit.value) return
  await run(
    () =>
      mutations.deposit.mutateAsync({
        id: currentLot.id,
        input: {
          montantDepose: parsedDeposit.value,
          referenceDepot: depositReference.value.trim(),
          ...(depositReason.value.trim() ? { motifEcart: depositReason.value.trim() } : {}),
        },
      }),
    t("caisse.lots.depositSuccess"),
  )
}

async function arbitrateLot() {
  const currentLot = lot.value
  const decision = arbitrationDecision.value.trim()
  if (!currentLot || decision.length < 5) return
  if (
    await run(
      () => mutations.arbitrate.mutateAsync({ id: currentLot.id, decision }),
      t("caisse.lots.arbitrationSuccess"),
    )
  ) {
    arbitrationDecision.value = ""
  }
}

function selectLot(id: string) {
  selectedLotId.value = id
}

function selectLotStatus(value: string) {
  statusFilter.value = value as StatutLotCaisse | ""
  lotPage.value = 1
  selectedLotId.value = null
}

function changeCandidatePage(page: number) {
  candidatePage.value = Math.min(Math.max(1, page), sealPageCount.value)
}

function changeLotPage(page: number) {
  lotPage.value = Math.min(Math.max(1, page), lotPageCount.value)
  selectedLotId.value = null
}

function lotLabel(entry: { reference: string; numeroScelle: string }) {
  return `${entry.reference} · ${entry.numeroScelle}`
}

function resetDepositDraft() {
  if (!lot.value || lot.value.statut !== "scelle") {
    depositAmount.value = ""
    depositReference.value = ""
    depositReason.value = ""
    return
  }
  depositAmount.value = String(lot.value.montantCompte)
  depositReference.value = ""
  depositReason.value = ""
}

watch(
  () => lot.value?.id,
  () => resetDepositDraft(),
  { immediate: true },
)
</script>

<template>
  <div
    class="min-h-0 flex-1 overflow-y-auto border-t border-border bg-muted/60 p-4 sm:p-6 lg:px-10"
    data-testid="cash-lots-workspace"
  >
    <header class="mb-5">
      <h2 class="font-heading text-lg font-semibold">{{ t("caisse.lots.title") }}</h2>
      <p class="mt-1 text-sm text-muted-foreground">{{ t("caisse.lots.help") }}</p>
    </header>

    <ApiErrorCard v-if="lotsQuery.error.value" :error="lotsQuery.error.value" @retry="lotsQuery.refetch()" />
    <div v-else class="grid gap-5 xl:grid-cols-[minmax(280px,0.8fr)_minmax(0,1.2fr)]">
      <section v-if="canManageLots" class="rounded-lg border border-border bg-card p-4" data-testid="cash-lot-create">
        <h3 class="font-heading font-semibold">{{ t("caisse.lots.createTitle") }}</h3>
        <form class="mt-4 grid gap-4" @submit.prevent="sealLot">
          <div class="grid gap-1.5">
            <Label for="cash-lot-seal-number">{{ t("caisse.lots.sealNumber") }}</Label>
            <Input
              id="cash-lot-seal-number"
              v-model="sealNumber"
              maxlength="80"
              :placeholder="t('caisse.lots.sealPlaceholder')"
              data-testid="cash-lot-seal-number"
              :disabled="pending"
            />
            <p v-if="sealNumber.trim() && sealNumber.trim().length < 3" class="text-xs text-destructive" role="alert">
              {{ t("caisse.lots.invalidSeal") }}
            </p>
          </div>

          <div>
            <h4 class="mb-2 text-sm font-medium">{{ t("caisse.lots.candidatesTitle") }}</h4>
            <p v-if="candidatesQuery.error.value" role="alert" class="text-sm text-destructive">
              {{ t("caisse.listPanel.outstandingError") }}
            </p>
            <p v-else-if="!candidatesQuery.isPending.value && !candidates.length" class="text-sm text-muted-foreground">
              {{ t("caisse.lots.noCandidates") }}
            </p>
            <ul v-else class="max-h-72 divide-y overflow-y-auto rounded-md border border-border">
              <li v-for="caisse in candidates" :key="caisse.id" class="flex items-center gap-3 p-2.5">
                <input
                  :id="`cash-lot-caisse-${caisse.id}`"
                  type="checkbox"
                  :checked="isSelected(caisse.id)"
                  :disabled="pending || (!isSelected(caisse.id) && selectedCaisseIds.size >= MAX_CAISES_PER_LOT)"
                  :data-testid="`cash-lot-candidate-${caisse.id}`"
                  @change="toggleCaisse(caisse.id)"
                />
                <label :for="`cash-lot-caisse-${caisse.id}`" class="min-w-0 flex-1 cursor-pointer text-xs">
                  <span class="block truncate font-medium">{{ caisse.porteurNom ?? caisse.porteurId }}</span>
                  <span class="text-muted-foreground"
                    >{{ day(caisse.journee) }} · {{ amount(caisse.montantCompte) }}</span
                  >
                </label>
              </li>
            </ul>
            <div
              v-if="candidatesQuery.data.value && candidatesQuery.data.value.pagination.total > CAISSE_PAGE_SIZE"
              class="mt-2 flex items-center justify-between gap-2"
            >
              <Button
                type="button"
                size="sm"
                variant="outline"
                :disabled="candidatePage <= 1 || candidatesQuery.isPending.value"
                data-testid="cash-lot-candidates-previous"
                @click="changeCandidatePage(candidatePage - 1)"
              >
                {{ t("caisse.lots.previousPage") }}
              </Button>
              <span class="text-xs text-muted-foreground">
                {{ t("caisse.lots.page", { page: candidatePage, total: sealPageCount }) }}
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                :disabled="candidatePage >= sealPageCount || candidatesQuery.isPending.value"
                data-testid="cash-lot-candidates-next"
                @click="changeCandidatePage(candidatePage + 1)"
              >
                {{ t("caisse.lots.nextPage") }}
              </Button>
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
            <div>
              <span class="text-xs text-muted-foreground">
                {{ t("caisse.lots.selectedCount", { count: selectedCaisseIds.size }) }}
              </span>
              <p
                v-if="sealNumber.trim().length >= 3 && !selectedCaisseIds.size"
                class="mt-1 text-xs text-destructive"
                role="alert"
              >
                {{ t("caisse.lots.invalidSelection") }}
              </p>
              <p
                v-else-if="selectedCaisseIds.size >= MAX_CAISES_PER_LOT"
                class="mt-1 text-xs text-muted-foreground"
                role="status"
              >
                {{ t("caisse.lots.selectionLimit", { count: MAX_CAISES_PER_LOT }) }}
              </p>
            </div>
            <Button
              type="submit"
              size="sm"
              :disabled="
                pending ||
                sealNumber.trim().length < 3 ||
                !selectedCaisseIds.size ||
                Boolean(candidatesQuery.error.value)
              "
              data-testid="cash-lot-create-submit"
            >
              {{ t("caisse.lots.create") }}
            </Button>
          </div>
        </form>
      </section>

      <section class="rounded-lg border border-border bg-card">
        <div class="flex flex-wrap items-end justify-between gap-3 border-b border-border p-4">
          <div>
            <h3 class="font-heading font-semibold">{{ t("caisse.lots.title") }}</h3>
            <label class="mt-2 grid gap-1 text-xs text-muted-foreground">
              {{ t("caisse.lots.status") }}
              <select
                class="h-9 rounded-md border border-input bg-background px-2 text-sm text-foreground"
                :value="statusFilter"
                data-testid="cash-lot-status-filter"
                @change="selectLotStatus(($event.target as HTMLSelectElement).value)"
              >
                <option value="">{{ t("caisse.filterBar.clear") }}</option>
                <option v-for="status in LOT_STATUSES" :key="status" :value="status">
                  {{ t(`caisse.lotStatus.${status}`) }}
                </option>
              </select>
            </label>
          </div>
        </div>

        <div v-if="lotsQuery.isPending.value" class="space-y-2 p-4">
          <div v-for="n in 3" :key="n" class="h-14 animate-pulse rounded-md bg-muted" />
        </div>
        <EmptyStateCard v-else-if="!lots.length" icon="ph:package" :text="t('caisse.lots.empty')" />
        <div v-else class="divide-y divide-border">
          <button
            v-for="entry in lots"
            :key="entry.id"
            type="button"
            class="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-muted/60"
            :class="activeLotId === entry.id ? 'bg-muted' : ''"
            :aria-pressed="activeLotId === entry.id"
            :data-testid="`cash-lot-row-${entry.id}`"
            @click="selectLot(entry.id)"
          >
            <span class="min-w-0">
              <span class="block truncate text-sm font-medium">{{ lotLabel(entry) }}</span>
              <span class="block text-xs text-muted-foreground">
                {{ t("caisse.lots.caisseCount", { count: entry.nombreCaisses }) }}
              </span>
            </span>
            <span class="shrink-0 text-right">
              <Badge variant="outline">{{ t(`caisse.lotStatus.${entry.statut}`) }}</Badge>
              <span class="mt-1 block text-xs font-semibold">{{ amount(entry.montantCompte) }}</span>
            </span>
          </button>
        </div>
        <div
          v-if="lotsQuery.data.value && lotsQuery.data.value.pagination.total > PAGE_SIZE"
          class="flex items-center justify-between gap-2 border-t border-border px-4 py-3"
        >
          <Button
            type="button"
            size="sm"
            variant="outline"
            :disabled="lotPage <= 1 || lotsQuery.isPending.value"
            data-testid="cash-lots-previous"
            @click="changeLotPage(lotPage - 1)"
          >
            {{ t("caisse.lots.previousPage") }}
          </Button>
          <span class="text-xs text-muted-foreground">{{
            t("caisse.lots.page", { page: lotPage, total: lotPageCount })
          }}</span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            :disabled="lotPage >= lotPageCount || lotsQuery.isPending.value"
            data-testid="cash-lots-next"
            @click="changeLotPage(lotPage + 1)"
          >
            {{ t("caisse.lots.nextPage") }}
          </Button>
        </div>
      </section>

      <section class="rounded-lg border border-border bg-card p-4 xl:col-span-2" data-testid="cash-lot-detail">
        <ApiErrorCard v-if="lotQuery.error.value" :error="lotQuery.error.value" @retry="lotQuery.refetch()" />
        <p v-else-if="!activeLotId" class="text-sm text-muted-foreground">{{ t("caisse.lots.selectLot") }}</p>
        <div v-else-if="lotQuery.isPending.value" class="h-24 animate-pulse rounded-md bg-muted" />
        <div v-else-if="lot">
          <header class="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-3">
            <div>
              <h3 class="font-heading font-semibold">{{ t("caisse.lots.detailTitle") }} · {{ lot.reference }}</h3>
              <p class="mt-1 text-xs text-muted-foreground">{{ t("caisse.lots.seal") }} : {{ lot.numeroScelle }}</p>
            </div>
            <Badge variant="outline">{{ t(`caisse.lotStatus.${lot.statut}`) }}</Badge>
          </header>

          <dl class="grid gap-3 py-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <dt class="text-xs text-muted-foreground">{{ t("caisse.lots.expected") }}</dt>
              <dd class="mt-1 font-semibold">{{ amount(lot.montantAttendu) }}</dd>
            </div>
            <div>
              <dt class="text-xs text-muted-foreground">{{ t("caisse.lots.counted") }}</dt>
              <dd class="mt-1 font-semibold">{{ amount(lot.montantCompte) }}</dd>
            </div>
            <div>
              <dt class="text-xs text-muted-foreground">{{ t("caisse.lots.deposited") }}</dt>
              <dd class="mt-1 font-semibold">{{ amount(lot.montantDepose) }}</dd>
            </div>
            <div>
              <dt class="text-xs text-muted-foreground">{{ t("caisse.lots.depositReference") }}</dt>
              <dd class="mt-1 font-semibold">{{ lot.referenceDepot ?? "—" }}</dd>
            </div>
            <div>
              <dt class="text-xs text-muted-foreground">{{ t("caisse.lots.createdBy") }}</dt>
              <dd class="mt-1">{{ lot.creeParNom ?? lot.creePar }}</dd>
            </div>
            <div v-if="lot.deposePar">
              <dt class="text-xs text-muted-foreground">{{ t("caisse.lots.depositedBy") }}</dt>
              <dd class="mt-1">{{ lot.deposeParNom ?? lot.deposePar }}</dd>
            </div>
            <div v-if="lot.arbitrePar">
              <dt class="text-xs text-muted-foreground">{{ t("caisse.lots.arbitratedBy") }}</dt>
              <dd class="mt-1">{{ lot.arbitreParNom ?? lot.arbitrePar }}</dd>
            </div>
            <div v-if="lot.ecartDepot !== null">
              <dt class="text-xs text-muted-foreground">{{ t("caisse.detail.gap") }}</dt>
              <dd class="mt-1 font-semibold">{{ amount(lot.ecartDepot) }}</dd>
              <p v-if="lot.motifEcart" class="mt-1 text-xs text-muted-foreground">{{ lot.motifEcart }}</p>
            </div>
          </dl>

          <section v-if="canSettleLots && lot.statut === 'scelle'" class="border-t border-border py-4">
            <h4 class="font-medium">{{ t("caisse.lots.depositTitle") }}</h4>
            <form class="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" @submit.prevent="depositLot">
              <div class="grid gap-1.5">
                <Label for="cash-lot-deposit-amount">{{ t("caisse.lots.depositAmount") }}</Label>
                <Input
                  id="cash-lot-deposit-amount"
                  v-model="depositAmount"
                  type="number"
                  min="0"
                  step="1"
                  data-testid="cash-lot-deposit-amount"
                  :disabled="pending"
                />
                <p
                  v-if="
                    String(depositAmount ?? '').trim() && (!Number.isSafeInteger(parsedDeposit) || parsedDeposit < 0)
                  "
                  class="text-xs text-destructive"
                  role="alert"
                >
                  {{ t("caisse.lots.invalidDeposit") }}
                </p>
              </div>
              <div class="grid gap-1.5">
                <Label for="cash-lot-deposit-reference">{{ t("caisse.lots.depositReference") }}</Label>
                <Input
                  id="cash-lot-deposit-reference"
                  v-model="depositReference"
                  maxlength="120"
                  data-testid="cash-lot-deposit-reference"
                  :disabled="pending"
                />
                <p
                  v-if="depositReference.trim() && depositReference.trim().length < 3"
                  class="text-xs text-destructive"
                  role="alert"
                >
                  {{ t("caisse.lots.invalidDeposit") }}
                </p>
              </div>
              <div class="grid gap-1.5 sm:col-span-2">
                <Label for="cash-lot-deposit-motif">{{ t("caisse.lots.depositMotif") }}</Label>
                <Textarea
                  id="cash-lot-deposit-motif"
                  v-model="depositReason"
                  maxlength="500"
                  rows="2"
                  data-testid="cash-lot-deposit-motif"
                  :disabled="pending"
                />
                <p
                  v-if="depositHasGap && depositReason.trim().length < 5"
                  class="text-xs text-destructive"
                  role="alert"
                >
                  {{ t("caisse.lots.motifRequired") }}
                </p>
              </div>
              <div class="sm:col-span-2 lg:col-span-4">
                <Button type="submit" size="sm" :disabled="pending || !canSubmitDeposit" data-testid="cash-lot-deposit">
                  {{ t("caisse.lots.deposit") }}
                </Button>
              </div>
            </form>
          </section>

          <section v-if="canSettleLots && lot.statut === 'litige'" class="border-t border-border py-4">
            <h4 class="font-medium">{{ t("caisse.lots.arbitrationTitle") }}</h4>
            <form class="mt-3 grid gap-3 sm:grid-cols-[1fr_auto]" @submit.prevent="arbitrateLot">
              <div class="grid gap-1.5">
                <Label for="cash-lot-arbitration-decision">{{ t("caisse.lots.decision") }}</Label>
                <Textarea
                  id="cash-lot-arbitration-decision"
                  v-model="arbitrationDecision"
                  maxlength="500"
                  minlength="5"
                  rows="2"
                  data-testid="cash-lot-arbitration-decision"
                  :disabled="pending"
                />
                <p
                  v-if="arbitrationDecision.trim() && arbitrationDecision.trim().length < 5"
                  class="text-xs text-destructive"
                  role="alert"
                >
                  {{ t("caisse.lots.invalidDecision") }}
                </p>
              </div>
              <div class="self-end">
                <Button
                  type="submit"
                  size="sm"
                  :disabled="pending || arbitrationDecision.trim().length < 5"
                  data-testid="cash-lot-arbitrate"
                >
                  {{ t("caisse.lots.arbitrate") }}
                </Button>
              </div>
            </form>
          </section>

          <section class="border-t border-border pt-4">
            <h4 class="mb-2 font-medium">{{ t("caisse.lots.caisses") }}</h4>
            <div class="overflow-x-auto">
              <table class="w-full text-left text-xs">
                <thead>
                  <tr class="border-b border-border text-muted-foreground">
                    <th class="p-2 font-medium">{{ t("caisse.lots.caisseDate") }}</th>
                    <th class="p-2 font-medium">{{ t("caisse.lots.holder") }}</th>
                    <th class="p-2 font-medium">{{ t("caisse.lots.expected") }}</th>
                    <th class="p-2 font-medium">{{ t("caisse.lots.counted") }}</th>
                    <th class="p-2 font-medium">{{ t("caisse.lots.caisseStatus") }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="caisse in lot.remises" :key="caisse.id" class="border-b border-border last:border-0">
                    <td class="p-2">{{ day(caisse.journee) }}</td>
                    <td class="p-2">{{ caisse.porteurNom ?? caisse.porteurId }}</td>
                    <td class="p-2">{{ amount(caisse.montantAttendu) }}</td>
                    <td class="p-2">{{ amount(caisse.montantCompte) }}</td>
                    <td class="p-2">{{ t(`caisse.status.${caisse.statut}`) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </section>
    </div>
  </div>
</template>
