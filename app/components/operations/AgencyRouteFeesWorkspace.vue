<!-- fallow-ignore-file complexity -- one declarative route-fee screen with list, form and delete confirmation states -->
<script setup lang="ts">
import type { AgencyRouteFee, ProductDeliveryClassification } from "@/types/api/agency-route-fees"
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
import { Skeleton } from "@/components/ui/skeleton"
import { useAgencyRouteFeeMutations, useAgencyRouteFees } from "@/composables/useAgencyRouteFees"
import { useDeliveryFeeLocalities } from "@/composables/useDeliveryFees"
import { useToastAction } from "@/composables/useToastAction"

const { t, locale } = useI18n({ useScope: "local" })
const routes = useAgencyRouteFees()
const localities = useDeliveryFeeLocalities()
const mutations = useAgencyRouteFeeMutations()
const run = useToastAction()
const creating = ref(false)
const editing = ref<AgencyRouteFee | null>(null)
const deleting = ref<AgencyRouteFee | null>(null)
const form = reactive({
  villeDepartId: "",
  villeArriveeId: "",
  classification: "leger" as ProductDeliveryClassification,
  taux: "",
  minimum: "0",
})
const formOpen = computed(() => creating.value || Boolean(editing.value))
const pending = computed(() => Object.values(mutations).some(mutation => mutation.isPending.value))
const activeCities = computed(() => (localities.data.value ?? []).filter(city => city.active))
const CLASSIFICATIONS: ProductDeliveryClassification[] = ["leger", "lourd", "volumineux", "sensible"]
const tauxBps = computed(() => Math.round(Number(form.taux) * 100))
const minimumFcfa = computed(() => Number(form.minimum))
const formInvalid = computed(
  () =>
    !activeCities.value.some(city => city.id === form.villeDepartId) ||
    !activeCities.value.some(city => city.id === form.villeArriveeId) ||
    form.villeDepartId === form.villeArriveeId ||
    !CLASSIFICATIONS.includes(form.classification) ||
    String(form.taux).trim() === "" ||
    !Number.isInteger(tauxBps.value) ||
    tauxBps.value < 0 ||
    tauxBps.value > 10_000 ||
    String(form.minimum).trim() === "" ||
    !Number.isSafeInteger(minimumFcfa.value) ||
    minimumFcfa.value < 0 ||
    minimumFcfa.value > 2_147_483_647,
)
const percent = computed(() => new Intl.NumberFormat(locale.value, { maximumFractionDigits: 2, style: "percent" }))
const fcfa = computed(() => new Intl.NumberFormat(locale.value, { maximumFractionDigits: 0 }))

function openCreate() {
  Object.assign(form, { villeDepartId: "", villeArriveeId: "", classification: "leger", taux: "", minimum: "0" })
  editing.value = null
  creating.value = true
}

function openEdit(route: AgencyRouteFee) {
  Object.assign(form, {
    villeDepartId: route.villeDepartId,
    villeArriveeId: route.villeArriveeId,
    classification: route.classification,
    taux: String(route.tauxBps / 100),
    minimum: String(route.minimumFcfa),
  })
  creating.value = false
  editing.value = route
}

function closeForm() {
  creating.value = false
  editing.value = null
}

function classificationLabel(classification: ProductDeliveryClassification) {
  if (classification === "leger") return t("classification.leger")
  if (classification === "lourd") return t("classification.lourd")
  if (classification === "volumineux") return t("classification.volumineux")
  return t("classification.sensible")
}

async function submit() {
  if (formInvalid.value) return
  const current = editing.value
  const done = current
    ? await run(
        () =>
          mutations.update.mutateAsync({
            id: current.id,
            body: { tauxBps: tauxBps.value, minimumFcfa: minimumFcfa.value },
          }),
        t("updated"),
      )
    : await run(
        () =>
          mutations.create.mutateAsync({
            villeDepartId: form.villeDepartId,
            villeArriveeId: form.villeArriveeId,
            classification: form.classification,
            tauxBps: tauxBps.value,
            minimumFcfa: minimumFcfa.value,
          }),
        t("created"),
      )
  if (done) closeForm()
}

function toggle(route: AgencyRouteFee) {
  void run(
    () => mutations.update.mutateAsync({ id: route.id, body: { actif: !route.actif } }),
    t(route.actif ? "deactivated" : "activated"),
  )
}

async function confirmDelete() {
  const route = deleting.value
  if (!route) return
  if (await run(() => mutations.remove.mutateAsync(route.id), t("deleted"))) deleting.value = null
}
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col" data-testid="agency-route-fees-workspace">
    <div
      class="flex shrink-0 flex-col gap-3 border-t border-border bg-background px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-10"
    >
      <div class="flex flex-col gap-1">
        <p class="text-sm text-muted-foreground">{{ t("help") }}</p>
        <p class="text-xs font-medium text-foreground">{{ t("paymentRule") }}</p>
      </div>
      <Button size="sm" data-testid="agency-route-create" @click="openCreate">
        <Icon name="ph:plus" /> {{ t("create") }}
      </Button>
    </div>

    <div class="min-h-0 flex-1 overflow-y-auto border-t border-border bg-muted/60 p-4 sm:p-6 lg:px-10">
      <div v-if="routes.isPending.value || localities.isPending.value" class="grid gap-3 lg:grid-cols-2">
        <Skeleton v-for="n in 4" :key="n" class="h-24" />
      </div>
      <ApiErrorCard
        v-else-if="routes.error.value || localities.error.value"
        :error="routes.error.value ?? localities.error.value"
        @retry="
          () => {
            routes.refetch()
            localities.refetch()
          }
        "
      />
      <EmptyStateCard v-else-if="!routes.data.value?.length" icon="ph:signpost" :text="t('empty')" />
      <ul v-else class="grid gap-3 lg:grid-cols-2">
        <li
          v-for="route in routes.data.value"
          :key="route.id"
          class="rounded-lg border border-border bg-card p-4"
          :data-testid="`agency-route-${route.id}`"
        >
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div class="flex min-w-0 flex-col gap-1">
              <div class="flex flex-wrap items-center gap-2">
                <h3 class="font-heading font-semibold">{{ route.villeDepart }} → {{ route.villeArrivee }}</h3>
                <Badge>{{ classificationLabel(route.classification) }}</Badge>
                <Badge v-if="!route.actif" variant="outline">{{ t("inactive") }}</Badge>
              </div>
              <p class="text-sm text-muted-foreground">
                {{ percent.format(route.tauxBps / 10_000) }}
                <template v-if="route.minimumFcfa > 0">
                  · {{ t("minimumSummary", { amount: fcfa.format(route.minimumFcfa) }) }}
                </template>
              </p>
            </div>
            <div class="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" :disabled="pending" @click="openEdit(route)">{{ t("edit") }}</Button>
              <Button size="sm" variant="outline" :disabled="pending" @click="toggle(route)">
                {{ t(route.actif ? "deactivate" : "activate") }}
              </Button>
              <Button size="sm" variant="destructive" :disabled="pending" @click="deleting = route">{{
                t("delete")
              }}</Button>
            </div>
          </div>
        </li>
      </ul>
    </div>

    <Dialog
      :open="formOpen"
      @update:open="
        value => {
          if (!value) closeForm()
        }
      "
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{{ editing ? t("editTitle") : t("createTitle") }}</DialogTitle>
          <DialogDescription>{{ t("formHelp") }}</DialogDescription>
        </DialogHeader>
        <div class="flex flex-col gap-4">
          <div class="flex flex-col gap-2">
            <Label for="agency-route-departure">{{ t("departure") }}</Label>
            <NativeSelect
              id="agency-route-departure"
              v-model="form.villeDepartId"
              data-testid="agency-route-departure"
              :disabled="Boolean(editing)"
            >
              <NativeSelectOption value="">{{ t("chooseCity") }}</NativeSelectOption>
              <NativeSelectOption v-for="city in activeCities" :key="city.id" :value="city.id">{{
                city.nom
              }}</NativeSelectOption>
            </NativeSelect>
          </div>
          <div class="flex flex-col gap-2">
            <Label for="agency-route-classification">{{ t("classification.label") }}</Label>
            <NativeSelect
              id="agency-route-classification"
              v-model="form.classification"
              data-testid="agency-route-classification"
              :disabled="Boolean(editing)"
            >
              <NativeSelectOption value="leger">{{ t("classification.leger") }}</NativeSelectOption>
              <NativeSelectOption value="lourd">{{ t("classification.lourd") }}</NativeSelectOption>
              <NativeSelectOption value="volumineux">{{ t("classification.volumineux") }}</NativeSelectOption>
              <NativeSelectOption value="sensible">{{ t("classification.sensible") }}</NativeSelectOption>
            </NativeSelect>
          </div>
          <div class="flex flex-col gap-2">
            <Label for="agency-route-arrival">{{ t("arrival") }}</Label>
            <NativeSelect
              id="agency-route-arrival"
              v-model="form.villeArriveeId"
              data-testid="agency-route-arrival"
              :disabled="Boolean(editing)"
            >
              <NativeSelectOption value="">{{ t("chooseCity") }}</NativeSelectOption>
              <NativeSelectOption v-for="city in activeCities" :key="city.id" :value="city.id">{{
                city.nom
              }}</NativeSelectOption>
            </NativeSelect>
          </div>
          <div class="flex flex-col gap-2">
            <Label for="agency-route-rate">{{ t("rate") }}</Label>
            <Input
              id="agency-route-rate"
              v-model="form.taux"
              data-testid="agency-route-rate"
              type="number"
              min="0"
              max="100"
              step="0.01"
            />
          </div>
          <div class="flex flex-col gap-2">
            <Label for="agency-route-minimum">{{ t("minimum") }}</Label>
            <Input
              id="agency-route-minimum"
              v-model="form.minimum"
              data-testid="agency-route-minimum"
              type="number"
              required
              min="0"
              max="2147483647"
              step="1"
            />
          </div>
          <p v-if="form.villeDepartId && form.villeDepartId === form.villeArriveeId" class="text-xs text-destructive">
            {{ t("differentCities") }}
          </p>
        </div>
        <DialogFooter>
          <Button variant="outline" :disabled="pending" @click="closeForm">{{ t("cancel") }}</Button>
          <Button data-testid="agency-route-submit" :disabled="pending || formInvalid" @click="submit">{{
            t("save")
          }}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <AlertDialog
      :open="Boolean(deleting)"
      @update:open="
        value => {
          if (!value) deleting = null
        }
      "
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{{ t("deleteTitle") }}</AlertDialogTitle>
          <AlertDialogDescription>{{ t("deleteHelp") }}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel :disabled="pending">{{ t("cancel") }}</AlertDialogCancel>
          <Button variant="destructive" :disabled="pending" @click="confirmDelete">{{ t("delete") }}</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "help": "Configure a separate percentage and minimum fee for each product type on every directed travel-agency route.",
    "paymentRule": "The shop city is the departure; the customer explicitly chooses the arrival. Full payment remains required.",
    "create": "New route",
    "empty": "No agency route is configured.",
    "inactive": "Inactive",
    "edit": "Edit",
    "activate": "Activate",
    "deactivate": "Deactivate",
    "delete": "Delete",
    "createTitle": "New agency route",
    "editTitle": "Edit agency route",
    "formHelp": "For each product type, the fee is the greater of its percentage of products and its route minimum. Mixed types are added together.",
    "departure": "Departure city",
    "arrival": "Arrival city",
    "chooseCity": "Choose a city…",
    "rate": "Percentage (%)",
    "classification": {
      "label": "Product type",
      "leger": "Light",
      "lourd": "Heavy",
      "volumineux": "Bulky",
      "sensible": "Sensitive"
    },
    "minimum": "Minimum fee (FCFA)",
    "minimumSummary": "minimum {amount} FCFA",
    "differentCities": "Departure and arrival must be different.",
    "cancel": "Cancel",
    "save": "Save",
    "created": "Route created.",
    "updated": "Route updated.",
    "activated": "Route activated.",
    "deactivated": "Route deactivated.",
    "deleted": "Route deleted.",
    "deleteTitle": "Delete this route?",
    "deleteHelp": "Past orders keep their frozen rate. A referenced route must be deactivated instead."
  },
  "fr": {
    "help": "Paramétrez un pourcentage et un minimum propres à chaque type de produit pour chaque trajet directionnel d’expédition en agence.",
    "paymentRule": "La ville de la boutique est le départ ; le client choisit explicitement l’arrivée. Le paiement complet reste obligatoire.",
    "create": "Nouveau trajet",
    "empty": "Aucun trajet agence n’est paramétré.",
    "inactive": "Inactif",
    "edit": "Modifier",
    "activate": "Activer",
    "deactivate": "Désactiver",
    "delete": "Supprimer",
    "createTitle": "Nouveau trajet agence",
    "editTitle": "Modifier le trajet agence",
    "formHelp": "Pour chaque type de produit, les frais correspondent au plus élevé entre son pourcentage des produits et le minimum du trajet. En cas de types mélangés, les montants s’additionnent.",
    "departure": "Ville de départ",
    "arrival": "Ville d’arrivée",
    "chooseCity": "Choisissez une ville…",
    "rate": "Pourcentage (%)",
    "classification": {
      "label": "Type de produit",
      "leger": "Léger",
      "lourd": "Lourd",
      "volumineux": "Volumineux",
      "sensible": "Sensible"
    },
    "minimum": "Montant minimum (FCFA)",
    "minimumSummary": "minimum {amount} FCFA",
    "differentCities": "Le départ et l’arrivée doivent être différents.",
    "cancel": "Annuler",
    "save": "Enregistrer",
    "created": "Trajet créé.",
    "updated": "Trajet modifié.",
    "activated": "Trajet activé.",
    "deactivated": "Trajet désactivé.",
    "deleted": "Trajet supprimé.",
    "deleteTitle": "Supprimer ce trajet ?",
    "deleteHelp": "Les anciennes commandes conservent leur taux. Un trajet déjà utilisé doit plutôt être désactivé."
  }
}
</i18n>
