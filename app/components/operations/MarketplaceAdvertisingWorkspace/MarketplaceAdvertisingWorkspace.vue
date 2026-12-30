<script setup lang="ts">
// fallow-ignore-file complexity -- one declarative advertising screen with settings, metrics and campaign actions
import type { AdvertisingCampaign, AdvertisingSettings } from "@/types/api/marketplace-advertising"
import { computed, reactive, watch } from "vue"
import { toast } from "vue-sonner"
import { Button } from "@/components/ui/button"
import { canMoveMoney } from "@/utils/administration"
import { apiErrorText } from "@/utils/api-error"

const { t, locale } = useI18n()
const query = useMarketplaceAdvertising()
const actions = useMarketplaceAdvertisingActions()
const session = useCachedSession()
const canEdit = computed(() => canMoveMoney(session.value?.roles) && !!query.data.value?.reglages)
const money = computed(() => new Intl.NumberFormat(locale.value))
const date = computed(() => new Intl.DateTimeFormat(locale.value, { dateStyle: "medium" }))
const metrics = computed(() => {
  const values = query.data.value?.indicateurs
  if (!values) return []
  return [
    { label: t("operations.advertising.metrics.actives"), value: values.actives },
    { label: t("operations.advertising.metrics.programmees"), value: values.programmees },
    { label: t("operations.advertising.metrics.attentePaiement"), value: values.attentePaiement },
    {
      label: t("operations.advertising.metrics.revenue"),
      value: t("operations.advertising.amount", { amount: money.value.format(values.revenuFcfa) }),
    },
  ]
})
const form = reactive<AdvertisingSettings>({
  actif: true,
  standardActif: true,
  premiumActif: true,
  prixParOffreJourFcfa: 1000,
  prixPremiumParOffreJourFcfa: 2000,
  minimumOffres: 1,
  maximumOffres: 10,
  maximumAfficheesAccueil: 12,
})

watch(
  () => query.data.value?.reglages,
  value => {
    if (!value) return
    // The read response also contains audit fields rejected by the settings PUT.
    Object.assign(form, {
      actif: value.actif,
      standardActif: value.standardActif,
      premiumActif: value.premiumActif,
      prixParOffreJourFcfa: value.prixParOffreJourFcfa,
      prixPremiumParOffreJourFcfa: value.prixPremiumParOffreJourFcfa,
      minimumOffres: value.minimumOffres,
      maximumOffres: value.maximumOffres,
      maximumAfficheesAccueil: value.maximumAfficheesAccueil,
    } satisfies AdvertisingSettings)
  },
  { immediate: true },
)

async function save() {
  if (!canEdit.value || actions.settings.isPending.value) return
  try {
    await actions.settings.mutateAsync({ ...form })
    toast.success(t("operations.advertising.saved"))
  } catch (cause) {
    toast.error(apiErrorText(cause, t))
  }
}

async function suspend(campaign: AdvertisingCampaign) {
  const motif = window.prompt(t("operations.advertising.suspensionReason"))?.trim()
  if (!motif) return
  const rembourser = window.confirm(t("operations.advertising.refundQuestion"))
  try {
    await actions.suspend.mutateAsync({ id: campaign.id, motif, rembourser })
    toast.success(t("operations.advertising.suspended"))
  } catch (cause) {
    toast.error(apiErrorText(cause, t))
  }
}

async function reactivate(id: string) {
  try {
    await actions.reactivate.mutateAsync(id)
    toast.success(t("operations.advertising.reactivated"))
  } catch (cause) {
    toast.error(apiErrorText(cause, t))
  }
}
</script>

<template>
  <div
    class="min-h-0 flex-1 space-y-4 overflow-y-auto border-t border-border bg-muted/60 p-4 sm:p-6 lg:px-10"
    data-testid="operations-marketplace-advertising-workspace"
  >
    <ApiErrorCard v-if="query.error.value" :error="query.error.value" @retry="query.refetch()" />
    <template v-else>
      <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <article v-for="metric in metrics" :key="metric.label" class="rounded-lg border bg-card p-4">
          <small class="text-muted-foreground">{{ metric.label }}</small
          ><strong class="mt-2 block text-2xl">{{ metric.value }}</strong>
        </article>
      </div>
      <section class="rounded-lg border bg-card p-5">
        <h3 class="font-heading font-semibold">{{ t("operations.advertising.settings") }}</h3>
        <div class="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <label class="text-sm"
            ><span class="block text-muted-foreground">{{ t("operations.advertising.enabled") }}</span
            ><input v-model="form.actif" type="checkbox" :disabled="!canEdit" class="mt-3 size-5"
          /></label>
          <div class="rounded-lg border bg-muted/30 p-4 text-sm">
            <strong class="block">{{ t("operations.advertising.standard.title") }}</strong>
            <p class="mt-1 text-xs text-muted-foreground">{{ t("operations.advertising.standard.description") }}</p>
            <label class="mt-3 flex items-center gap-2"
              ><input
                v-model="form.standardActif"
                data-testid="advertising-standard-enabled"
                type="checkbox"
                :disabled="!canEdit"
                class="size-5"
              />
              <span>{{ t("operations.advertising.packEnabled") }}</span></label
            ><label class="mt-3 block"
              ><span class="block text-muted-foreground">{{ t("operations.advertising.dailyPrice") }}</span
              ><input
                v-model.number="form.prixParOffreJourFcfa"
                data-testid="advertising-standard-price"
                type="number"
                min="1"
                :disabled="!canEdit"
                class="mt-1 h-10 w-full rounded-md border bg-background px-3"
            /></label>
          </div>
          <div class="rounded-lg border border-primary/30 bg-primary/5 p-4 text-sm">
            <strong class="block">{{ t("operations.advertising.premium.title") }}</strong>
            <p class="mt-1 text-xs text-muted-foreground">{{ t("operations.advertising.premium.description") }}</p>
            <label class="mt-3 flex items-center gap-2"
              ><input
                v-model="form.premiumActif"
                data-testid="advertising-premium-enabled"
                type="checkbox"
                :disabled="!canEdit"
                class="size-5"
              />
              <span>{{ t("operations.advertising.packEnabled") }}</span></label
            ><label class="mt-3 block"
              ><span class="block text-muted-foreground">{{ t("operations.advertising.dailyPrice") }}</span
              ><input
                v-model.number="form.prixPremiumParOffreJourFcfa"
                data-testid="advertising-premium-price"
                type="number"
                min="1"
                :disabled="!canEdit"
                class="mt-1 h-10 w-full rounded-md border bg-background px-3"
            /></label>
          </div>
          <label class="text-sm"
            ><span class="block text-muted-foreground">{{ t("operations.advertising.minimum") }}</span
            ><input
              v-model.number="form.minimumOffres"
              type="number"
              min="1"
              max="100"
              :disabled="!canEdit"
              class="mt-1 h-10 w-full rounded-md border bg-background px-3"
          /></label>
          <label class="text-sm"
            ><span class="block text-muted-foreground">{{ t("operations.advertising.maximum") }}</span
            ><input
              v-model.number="form.maximumOffres"
              type="number"
              min="1"
              max="100"
              :disabled="!canEdit"
              class="mt-1 h-10 w-full rounded-md border bg-background px-3"
          /></label>
          <label class="text-sm"
            ><span class="block text-muted-foreground">{{ t("operations.advertising.homeLimit") }}</span
            ><input
              v-model.number="form.maximumAfficheesAccueil"
              type="number"
              min="1"
              max="100"
              :disabled="!canEdit"
              class="mt-1 h-10 w-full rounded-md border bg-background px-3"
          /></label>
        </div>
        <Button
          v-if="canEdit"
          data-testid="advertising-save"
          class="mt-4"
          :disabled="actions.settings.isPending.value"
          @click="save"
          >{{ t("operations.advertising.save") }}</Button
        >
      </section>
      <EmptyStateCard
        v-if="!query.isPending.value && !query.data.value?.campagnes.length"
        icon="ph:megaphone"
        :text="t('operations.advertising.empty')"
      />
      <ul v-else class="divide-y rounded-lg border bg-card">
        <li
          v-for="campaign in query.data.value?.campagnes"
          :key="campaign.id"
          class="grid gap-3 p-4 text-sm lg:grid-cols-[minmax(0,1fr)_auto_auto] lg:items-center"
        >
          <div>
            <strong>{{ campaign.boutique.nom }}</strong>
            <p class="font-medium text-primary">{{ t(`operations.advertising.${campaign.pack}.title`) }}</p>
            <p class="text-muted-foreground">{{ t(`operations.advertising.${campaign.pack}.description`) }}</p>
            <p class="text-muted-foreground">{{ campaign.offres.map(item => item.offre.produit.nom).join(", ") }}</p>
            <small
              >{{ date.format(new Date(campaign.dateDebut)) }} – {{ date.format(new Date(campaign.dateFin)) }} ·
              {{ campaign.nombreJours }} {{ t("operations.advertising.days") }}</small
            >
          </div>
          <div class="lg:text-right">
            <strong class="block">{{
              t("operations.advertising.amount", { amount: money.format(campaign.totalFcfa) })
            }}</strong
            ><span>{{ t(`operations.advertising.status.${campaign.statutAffiche}`) }}</span
            ><small v-if="campaign.remboursement" class="block text-muted-foreground"
              >{{ t("operations.advertising.refund") }}: {{ campaign.remboursement.statut }}</small
            >
          </div>
          <div v-if="canEdit" class="flex gap-2">
            <Button
              v-if="campaign.statut === 'programmee' || campaign.statut === 'en_attente_paiement'"
              size="sm"
              variant="outline"
              @click="suspend(campaign)"
              >{{ t("operations.advertising.suspend") }}</Button
            ><Button
              v-if="campaign.statut === 'suspendue' && !campaign.remboursement"
              size="sm"
              variant="outline"
              @click="reactivate(campaign.id)"
              >{{ t("operations.advertising.reactivate") }}</Button
            >
          </div>
        </li>
      </ul>
    </template>
  </div>
</template>
