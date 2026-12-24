<script setup lang="ts">
// fallow-ignore-file complexity -- one declarative screen: the grid, its form dialog and its delete confirmation
import type {
  DeliveryFee,
  DeliveryMode,
  DeliveryRateNature,
  ProductDeliveryClassification,
} from "@/composables/useDeliveryFees"
import { computed, reactive, ref } from "vue"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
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
import { Label } from "@/components/ui/label"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { DELIVERY_RATE_NATURE } from "@/composables/useDeliveryFees"
import { useDeliveryFeeLocalities, useDeliveryFeeMutations, useDeliveryFees } from "@/composables/useDeliveryFees"
import { useToastAction } from "@/composables/useToastAction"

const { t, locale } = useI18n()
const query = useDeliveryFees()
const localities = useDeliveryFeeLocalities()
const mutations = useDeliveryFeeMutations()
const run = useToastAction()
const editing = ref<DeliveryFee | null>(null)
const creating = ref(false)
const formOpen = computed(() => creating.value || Boolean(editing.value))
const deleting = ref<DeliveryFee | null>(null)
const form = reactive({
  quartierId: "",
  quartier: "",
  ville: "",
  mode: "katihub" as DeliveryMode,
  montant: 0,
  classification: "leger" as ProductDeliveryClassification,
  nature: "fixe" as DeliveryRateNature,
  pourcentage: 0,
  seuil: "",
})
const pending = computed(() => Object.values(mutations).some(mutation => mutation.isPending.value))
const money = computed(
  () => new Intl.NumberFormat(locale.value, { style: "currency", currency: "XAF", maximumFractionDigits: 0 }),
)
const MODE_LABELS: Record<DeliveryMode, string> = {
  katihub: "operations.deliveryFees.modeKatihub",
  vendeur: "operations.deliveryFees.modeShop",
}
const MODES = Object.keys(MODE_LABELS) as DeliveryMode[]
const CLASSIFICATIONS: ProductDeliveryClassification[] = ["leger", "lourd", "volumineux", "sensible"]
const districts = computed(() => {
  const fees = new Map<string, DeliveryFee[]>()
  for (const fee of query.data.value ?? []) fees.set(fee.quartierId, [...(fees.get(fee.quartierId) ?? []), fee])
  return (localities.data.value ?? []).map(city => ({
    ...city,
    quartiers: city.quartiers.map(quartier => ({
      ...quartier,
      fees: fees.get(quartier.id) ?? [],
      ratesByClassification: CLASSIFICATIONS.map(classification => ({
        classification,
        modes: MODES.map(mode => ({
          mode,
          fee: (fees.get(quartier.id) ?? []).find(fee => fee.mode === mode && fee.classification === classification),
        })),
      })),
    })),
  }))
})
const availableDistricts = computed(() =>
  districts.value.flatMap(city =>
    city.quartiers
      .filter(quartier => quartier.actif && city.active)
      .map(quartier => ({ id: quartier.id, nom: quartier.nom, ville: city.nom })),
  ),
)
const threshold = computed(() => (form.seuil.trim() ? Number(form.seuil) : null))
const formError = computed(() => {
  if (creating.value && !availableDistricts.value.some(quartier => quartier.id === form.quartierId))
    return t("operations.deliveryFees.districtRequired")
  if (form.nature === DELIVERY_RATE_NATURE.fixe && (!Number.isInteger(form.montant) || form.montant < 0))
    return t("operations.deliveryFees.amountInvalid")
  if (
    form.nature === DELIVERY_RATE_NATURE.pourcentage &&
    (!Number.isFinite(form.pourcentage) || form.pourcentage < 0.01 || form.pourcentage > 100)
  )
    return t("operations.deliveryFees.percentageInvalid")
  if (threshold.value !== null && (!Number.isInteger(threshold.value) || threshold.value < 1))
    return t("operations.deliveryFees.thresholdInvalid")
  return ""
})

function modeLabel(mode: DeliveryMode) {
  return t(MODE_LABELS[mode] ?? mode)
}

function feeValue(fee: DeliveryFee) {
  return fee.natureTarif === DELIVERY_RATE_NATURE.pourcentage
    ? `${fee.pourcentageBps / 100} %`
    : money.value.format(fee.montantFcfa)
}

function openNew(
  quartierId = "",
  mode: DeliveryMode = "katihub",
  classification: ProductDeliveryClassification = "leger",
) {
  const quartier = availableDistricts.value.find(candidate => candidate.id === quartierId)
  Object.assign(form, {
    quartierId,
    quartier: quartier?.nom ?? "",
    ville: quartier?.ville ?? "",
    mode,
    montant: 0,
    classification,
    nature: "fixe",
    pourcentage: 0,
    seuil: "",
  })
  editing.value = null
  creating.value = true
}

function openEdit(fee: DeliveryFee) {
  Object.assign(form, {
    quartierId: fee.quartierId,
    quartier: fee.quartier,
    ville: fee.ville,
    mode: fee.mode,
    montant: fee.montantFcfa,
    classification: fee.classification,
    nature: fee.natureTarif,
    pourcentage: fee.pourcentageBps / 100,
    seuil: fee.gratuitDesFcfa ? String(fee.gratuitDesFcfa) : "",
  })
  creating.value = false
  editing.value = fee
}

async function submit() {
  const current = editing.value
  if ((!creating.value && !current) || formError.value) return
  const done =
    creating.value || !current
      ? await run(
          () =>
            mutations.create.mutateAsync({
              quartierId: form.quartierId,
              mode: form.mode,
              montantFcfa: form.montant,
              classification: form.classification,
              natureTarif: form.nature,
              ...(form.nature === DELIVERY_RATE_NATURE.pourcentage
                ? { pourcentageBps: Math.round(form.pourcentage * 100) }
                : {}),
              ...(threshold.value ? { gratuitDesFcfa: threshold.value } : {}),
            }),
          t("operations.deliveryFees.created"),
        )
      : await run(
          () =>
            mutations.update.mutateAsync({
              id: current.id,
              body: {
                montantFcfa: form.nature === DELIVERY_RATE_NATURE.fixe ? form.montant : 0,
                classification: form.classification,
                natureTarif: form.nature,
                ...(form.nature === DELIVERY_RATE_NATURE.pourcentage
                  ? { pourcentageBps: Math.round(form.pourcentage * 100) }
                  : {}),
                gratuitDesFcfa: threshold.value,
              },
            }),
          t("operations.deliveryFees.updated"),
        )
  if (done) closeForm()
}

function closeForm() {
  creating.value = false
  editing.value = null
}

function toggle(fee: DeliveryFee) {
  void run(
    () => mutations.update.mutateAsync({ id: fee.id, body: { actif: !fee.actif } }),
    t(fee.actif ? "operations.deliveryFees.deactivated" : "operations.deliveryFees.activated"),
  )
}

async function confirmDelete() {
  const fee = deleting.value
  if (!fee) return
  if (await run(() => mutations.remove.mutateAsync(fee.id), t("operations.deliveryFees.deleted"))) deleting.value = null
}
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col" data-testid="delivery-fees-workspace">
    <div
      class="flex shrink-0 flex-col gap-3 border-t border-border bg-background px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-10"
    >
      <div class="max-w-3xl space-y-1">
        <p class="text-sm text-muted-foreground">{{ t("operations.deliveryFees.help") }}</p>
        <p class="text-xs font-medium text-foreground">{{ t("operations.deliveryFees.agencyRule") }}</p>
      </div>
      <Button size="sm" data-testid="delivery-fee-create" @click="openNew()"
        ><Icon name="ph:plus" /> {{ t("operations.deliveryFees.create") }}</Button
      >
    </div>

    <div class="min-h-0 flex-1 overflow-y-auto border-t border-border bg-muted/60 p-4 sm:p-6 lg:px-10">
      <div v-if="query.isPending.value || localities.isPending.value" class="space-y-2">
        <div v-for="n in 4" :key="n" class="h-16 animate-pulse rounded-lg bg-muted" />
      </div>
      <ApiErrorCard
        v-else-if="query.error.value || localities.error.value"
        :error="query.error.value ?? localities.error.value"
        @retry="
          () => {
            query.refetch()
            localities.refetch()
          }
        "
      />
      <EmptyStateCard
        v-else-if="!districts.some(city => city.quartiers.length)"
        icon="ph:truck"
        :text="t('operations.deliveryFees.empty')"
      />
      <ul v-else class="grid gap-3 lg:grid-cols-2">
        <li
          v-for="city in districts"
          :key="city.id"
          class="rounded-lg border border-border bg-card"
          :data-testid="`delivery-city-${city.nom}`"
        >
          <div class="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
            <h3 class="font-heading font-semibold">{{ city.nom }}</h3>
          </div>
          <ul class="divide-y divide-border">
            <li
              v-for="quartier in city.quartiers"
              :key="quartier.id"
              class="px-4 py-3"
              :data-testid="`delivery-district-${quartier.nom}`"
            >
              <div class="mb-2 flex items-center justify-between gap-3">
                <div class="flex items-center gap-2">
                  <h4 class="text-sm font-semibold">{{ quartier.nom }}</h4>
                  <Badge v-if="!quartier.actif" variant="outline">{{ t("operations.deliveryFees.inactive") }}</Badge>
                </div>
                <Button
                  v-if="quartier.fees.length < MODES.length * CLASSIFICATIONS.length"
                  size="sm"
                  variant="ghost"
                  :disabled="pending || !quartier.actif || !city.active"
                  @click="openNew(quartier.id)"
                >
                  <Icon name="ph:plus" /> {{ t("operations.deliveryFees.addMode") }}
                </Button>
              </div>
              <p v-if="!quartier.fees.length" class="text-xs text-muted-foreground">
                {{ t("operations.deliveryFees.noTariff") }}
              </p>
              <div class="mb-3 grid gap-2 sm:grid-cols-3" data-testid="delivery-fee-classification-grid">
                <section
                  v-for="group in quartier.ratesByClassification"
                  :key="group.classification"
                  class="rounded-md border border-border/70 bg-background/50 p-2.5"
                >
                  <h5 class="text-xs font-semibold">
                    {{ t(`operations.deliveryFees.classification.${group.classification}`) }}
                  </h5>
                  <ul class="mt-2 space-y-2">
                    <li
                      v-for="slot in group.modes"
                      :key="slot.mode"
                      class="rounded border border-border/60 px-2 py-1.5"
                      :data-testid="`delivery-fee-slot-${quartier.id}-${slot.mode}-${group.classification}`"
                    >
                      <div class="flex items-start justify-between gap-2">
                        <span class="text-xs text-muted-foreground">{{ modeLabel(slot.mode) }}</span>
                        <strong v-if="slot.fee" class="text-right text-xs text-foreground">
                          {{ feeValue(slot.fee) }}
                        </strong>
                        <span v-else class="text-right text-xs text-muted-foreground">
                          {{ t("operations.deliveryFees.notConfigured") }}
                        </span>
                      </div>
                      <Badge v-if="slot.fee && !slot.fee.actif" variant="outline" class="mt-1">
                        {{ t("operations.deliveryFees.inactive") }}
                      </Badge>
                      <Button
                        v-if="!slot.fee"
                        size="sm"
                        variant="ghost"
                        class="mt-1 h-7 px-2 text-xs"
                        :disabled="pending || !quartier.actif || !city.active"
                        @click="openNew(quartier.id, slot.mode, group.classification)"
                      >
                        {{ t("operations.deliveryFees.configure") }}
                      </Button>
                    </li>
                  </ul>
                </section>
              </div>
              <h5 v-if="quartier.fees.length" class="mb-2 text-xs font-semibold text-muted-foreground">
                {{ t("operations.deliveryFees.configuredRates") }}
              </h5>
              <ul v-if="quartier.fees.length" class="space-y-2">
                <li
                  v-for="fee in quartier.fees"
                  :key="fee.id"
                  class="flex flex-wrap items-center gap-3"
                  :data-testid="`delivery-fee-${fee.id}`"
                >
                  <div class="min-w-0 flex-1">
                    <div class="flex flex-wrap items-center gap-2">
                      <span class="text-sm font-medium"
                        >{{ modeLabel(fee.mode) }} ·
                        {{ t(`operations.deliveryFees.classification.${fee.classification}`) }}</span
                      >
                      <Badge v-if="!fee.actif" variant="outline">{{ t("operations.deliveryFees.inactive") }}</Badge>
                    </div>
                    <p class="mt-1 text-xs text-muted-foreground">
                      <strong class="text-foreground">{{ feeValue(fee) }}</strong>
                      <template v-if="fee.gratuitDesFcfa">
                        ·
                        {{
                          t("operations.deliveryFees.freeFrom", { amount: money.format(fee.gratuitDesFcfa) })
                        }}</template
                      >
                    </p>
                  </div>
                  <div class="flex flex-wrap gap-1">
                    <Button size="sm" variant="ghost" :disabled="pending" @click="openEdit(fee)">{{
                      t("operations.deliveryFees.edit")
                    }}</Button>
                    <Button size="sm" variant="ghost" :disabled="pending" @click="toggle(fee)">{{
                      fee.actif ? t("operations.deliveryFees.deactivate") : t("operations.deliveryFees.activate")
                    }}</Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      class="text-destructive"
                      :disabled="pending"
                      @click="deleting = fee"
                      >{{ t("operations.deliveryFees.delete") }}</Button
                    >
                  </div>
                </li>
              </ul>
            </li>
          </ul>
        </li>
      </ul>
    </div>

    <Dialog :open="formOpen" @update:open="value => (value ? null : closeForm())">
      <DialogContent data-testid="delivery-fee-form">
        <DialogHeader>
          <DialogTitle>{{
            creating
              ? t("operations.deliveryFees.createTitle")
              : t("operations.deliveryFees.editTitle", {
                  district: form.quartier,
                  city: form.ville,
                  mode: modeLabel(form.mode),
                })
          }}</DialogTitle>
          <DialogDescription>{{ t("operations.deliveryFees.formHelp") }}</DialogDescription>
        </DialogHeader>
        <form class="grid gap-4" @submit.prevent="submit">
          <template v-if="creating">
            <div class="grid gap-2">
              <Label for="delivery-fee-district">{{ t("operations.deliveryFees.district") }}</Label>
              <NativeSelect
                id="delivery-fee-district"
                v-model="form.quartierId"
                data-testid="delivery-fee-district"
                @change="
                  (event: Event) => {
                    const quartierId = (event.target as HTMLSelectElement).value
                    const quartier = availableDistricts.find(candidate => candidate.id === quartierId)
                    Object.assign(form, {
                      quartierId,
                      quartier: quartier?.nom ?? '',
                      ville: quartier?.ville ?? '',
                    })
                  }
                "
              >
                <NativeSelectOption value="">{{ t("operations.deliveryFees.chooseDistrict") }}</NativeSelectOption>
                <NativeSelectOption v-for="quartier in availableDistricts" :key="quartier.id" :value="quartier.id"
                  >{{ quartier.nom }} · {{ quartier.ville }}</NativeSelectOption
                >
              </NativeSelect>
            </div>
            <div class="grid gap-2">
              <Label for="delivery-fee-mode">{{ t("operations.deliveryFees.mode") }}</Label>
              <NativeSelect id="delivery-fee-mode" v-model="form.mode" data-testid="delivery-fee-mode">
                <NativeSelectOption v-for="mode in MODES" :key="mode" :value="mode">{{
                  modeLabel(mode)
                }}</NativeSelectOption>
              </NativeSelect>
            </div>
          </template>
          <div class="grid gap-2">
            <Label for="delivery-fee-classification">{{ t("operations.deliveryFees.classification.label") }}</Label>
            <NativeSelect
              id="delivery-fee-classification"
              v-model="form.classification"
              data-testid="delivery-fee-classification"
            >
              <NativeSelectOption
                v-for="classification in CLASSIFICATIONS"
                :key="classification"
                :value="classification"
              >
                {{ t(`operations.deliveryFees.classification.${classification}`) }}
              </NativeSelectOption>
            </NativeSelect>
          </div>
          <div class="grid gap-2">
            <Label for="delivery-fee-nature">{{ t("operations.deliveryFees.nature") }}</Label>
            <NativeSelect id="delivery-fee-nature" v-model="form.nature" data-testid="delivery-fee-nature">
              <NativeSelectOption :value="DELIVERY_RATE_NATURE.fixe">{{
                t("operations.deliveryFees.fixed")
              }}</NativeSelectOption>
              <NativeSelectOption :value="DELIVERY_RATE_NATURE.pourcentage">{{
                t("operations.deliveryFees.percentage")
              }}</NativeSelectOption>
            </NativeSelect>
          </div>
          <div v-if="form.nature === DELIVERY_RATE_NATURE.fixe" class="grid gap-2">
            <Label for="delivery-fee-amount">{{ t("operations.deliveryFees.amount") }}</Label>
            <Input
              id="delivery-fee-amount"
              v-model.number="form.montant"
              type="number"
              min="0"
              class="w-40"
              data-testid="delivery-fee-amount"
            />
          </div>
          <div v-else class="grid gap-2">
            <Label for="delivery-fee-percentage">{{ t("operations.deliveryFees.percentageValue") }}</Label>
            <Input
              id="delivery-fee-percentage"
              v-model.number="form.pourcentage"
              type="number"
              min="0.01"
              max="100"
              step="0.01"
              class="w-40"
              data-testid="delivery-fee-percentage"
            />
          </div>
          <div class="grid gap-2">
            <Label for="delivery-fee-threshold">{{ t("operations.deliveryFees.threshold") }}</Label>
            <Input
              id="delivery-fee-threshold"
              v-model="form.seuil"
              type="number"
              min="1"
              class="w-40"
              data-testid="delivery-fee-threshold"
            />
            <p class="text-xs text-muted-foreground">{{ t("operations.deliveryFees.thresholdHelp") }}</p>
          </div>
          <p v-if="formError" class="text-xs text-destructive" role="alert">{{ formError }}</p>
          <DialogFooter>
            <Button type="button" variant="outline" :disabled="pending" @click="closeForm()">{{
              t("operations.deliveryFees.cancel")
            }}</Button>
            <Button type="submit" :disabled="pending || Boolean(formError)" data-testid="delivery-fee-submit">{{
              t("operations.deliveryFees.save")
            }}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>

    <AlertDialog :open="Boolean(deleting)" @update:open="value => (value ? null : (deleting = null))">
      <AlertDialogContent data-testid="delivery-fee-delete-confirm">
        <AlertDialogHeader>
          <AlertDialogTitle>{{
            t("operations.deliveryFees.deleteTitle", {
              city: deleting?.ville ?? "",
              district: deleting?.quartier ?? "",
              mode: deleting ? modeLabel(deleting.mode) : "",
            })
          }}</AlertDialogTitle>
          <AlertDialogDescription>{{ t("operations.deliveryFees.deleteHelp") }}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel :disabled="pending">{{ t("operations.deliveryFees.cancel") }}</AlertDialogCancel>
          <Button variant="destructive" :disabled="pending" @click="confirmDelete">{{
            t("operations.deliveryFees.delete")
          }}</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>
