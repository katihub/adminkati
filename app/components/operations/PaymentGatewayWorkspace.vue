<!-- fallow-ignore-file complexity -- one declarative gateway screen with certification, operator switches and contract diagnostics -->
<script setup lang="ts">
import type { PaymentAttempt, PaymentAttemptState, PaymentIntegrator } from "@/types/api/payment-gateway"
import type { PaymentOperator } from "@/types/api/payment-gateway"
import { computed, ref } from "vue"
import { toast } from "vue-sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import {
  useCheckPaymentAttempt,
  usePaymentAttempts,
  usePaymentIntegrators,
  usePaymentOperators,
  useUpdatePaymentOperator,
  useUpdatePaymentIntegrators,
} from "@/composables/usePaymentGateway"
import { canMoveMoney } from "@/utils/administration"
import { apiErrorText } from "@/utils/api-error"

/* THE PAYMENT GATEWAY, FOR THE DIRECTION. Provider configuration, then the
   attempts that wait for a confirmation or failed. A waiting attempt is checked
   with its original provider; that answer is applied without collecting twice. */
const { t, locale } = useI18n()
const state = ref<PaymentAttemptState>("attente")
const attempts = usePaymentAttempts(state)
const check = useCheckPaymentAttempt()
const operators = usePaymentOperators()
const integrators = usePaymentIntegrators()
const updateOperator = useUpdatePaymentOperator()
const updateIntegrators = useUpdatePaymentIntegrators()
const session = useCachedSession()
const canEditOperators = computed(() => canMoveMoney(session.value?.roles))
const checking = ref<string | null>(null)
const money = computed(() => new Intl.NumberFormat(locale.value))
const date = computed(() => new Intl.DateTimeFormat(locale.value, { dateStyle: "medium", timeStyle: "short" }))
const states: PaymentAttemptState[] = ["attente", "echec", "tous"]
const paymentOperators: PaymentOperator[] = ["orange", "mtn"]
const paymentIntegrators: PaymentIntegrator[] = ["keypay", "kratospay"]
const waiting = (attempt: PaymentAttempt) => attempt.statut === "CREATED" || attempt.statut === "PENDING"

async function toggleOperator(operateur: PaymentOperator, actif: boolean) {
  try {
    await updateOperator.mutateAsync({ operateur, actif })
    toast.success(t("operations.gateway.operators.saved"))
  } catch (cause) {
    toast.error(apiErrorText(cause, t))
  }
}

async function updateIntegrationSettings(
  fournisseurParDefaut: PaymentIntegrator,
  fournisseurs: NonNullable<typeof integrators.data.value>["fournisseurs"],
) {
  try {
    await updateIntegrators.mutateAsync({ fournisseurParDefaut, fournisseurs })
    toast.success(t("operations.gateway.integrators.saved"))
  } catch (cause) {
    toast.error(apiErrorText(cause, t))
  }
}

async function toggleIntegrator(fournisseur: PaymentIntegrator, actif: boolean) {
  const current = integrators.data.value
  if (!current) return
  const fournisseurs = {
    ...current.fournisseurs,
    [fournisseur]: { ...current.fournisseurs[fournisseur], actif },
  }
  const fournisseurParDefaut =
    fournisseur === current.fournisseurParDefaut && !actif
      ? (paymentIntegrators.find(item => item !== fournisseur && fournisseurs[item].actif) ?? fournisseur)
      : current.fournisseurParDefaut
  await updateIntegrationSettings(fournisseurParDefaut, fournisseurs)
}

async function changeDefault(event: Event) {
  const current = integrators.data.value
  const value = (event.target as HTMLSelectElement).value as PaymentIntegrator
  if (!current || !paymentIntegrators.includes(value)) return
  await updateIntegrationSettings(value, current.fournisseurs)
}

async function verify(attempt: PaymentAttempt) {
  checking.value = attempt.transId
  try {
    const result = await check.mutateAsync(attempt.transId)
    toast.success(
      t(result.encaisse ? "operations.gateway.collected" : "operations.gateway.checked", { status: result.statut }),
    )
  } catch (cause) {
    toast.error(apiErrorText(cause, t))
  } finally {
    checking.value = null
  }
}
</script>

<template>
  <div
    class="min-h-0 flex-1 space-y-4 overflow-y-auto border-t border-border bg-muted/60 p-4 sm:p-6 lg:px-10"
    data-testid="operations-payment-gateway-workspace"
  >
    <OperationsGatewayStatus />
    <section class="rounded-lg border border-border bg-card p-5" data-testid="gateway-integrator-settings">
      <h3 class="font-heading font-semibold">{{ t("operations.gateway.integrators.title") }}</h3>
      <p class="mt-1 text-sm text-muted-foreground">{{ t("operations.gateway.integrators.help") }}</p>
      <p class="mt-2 text-xs text-muted-foreground">{{ t("operations.gateway.integrators.payoutsLimited") }}</p>
      <div v-if="integrators.isPending.value" class="mt-4 h-16 animate-pulse rounded-lg bg-muted" />
      <ApiErrorCard
        v-else-if="integrators.error.value"
        class="mt-4"
        :error="integrators.error.value"
        @retry="integrators.refetch()"
      />
      <template v-else-if="integrators.data.value">
        <label class="mt-4 flex max-w-md flex-col gap-1 text-sm">
          <span class="font-medium">{{ t("operations.gateway.integrators.default") }}</span>
          <select
            class="rounded-md border border-input bg-background px-3 py-2"
            :value="integrators.data.value.fournisseurParDefaut"
            :disabled="!canEditOperators || updateIntegrators.isPending.value"
            data-testid="gateway-integrator-default"
            @change="changeDefault"
          >
            <option
              v-for="fournisseur in paymentIntegrators"
              :key="fournisseur"
              :value="fournisseur"
              :disabled="!integrators.data.value.fournisseurs[fournisseur].actif"
            >
              {{ t(`operations.gateway.integrators.${fournisseur}`) }}
            </option>
          </select>
        </label>
        <div class="mt-4 grid gap-3 sm:grid-cols-2">
          <div
            v-for="fournisseur in paymentIntegrators"
            :key="fournisseur"
            class="flex items-center justify-between gap-3 rounded-lg border p-4"
          >
            <span>
              <strong class="block">{{ t(`operations.gateway.integrators.${fournisseur}`) }}</strong>
              <small class="block text-muted-foreground">
                {{
                  t(
                    integrators.data.value.fournisseurs[fournisseur].actif
                      ? "operations.gateway.integrators.active"
                      : "operations.gateway.integrators.inactive",
                  )
                }}
                ·
                {{
                  t(
                    integrators.data.value.fournisseurs[fournisseur].pret
                      ? "operations.gateway.integrators.ready"
                      : "operations.gateway.integrators.notReady",
                  )
                }}
              </small>
              <small
                v-if="integrators.data.value.fournisseurs[fournisseur].certification.erreurs.length"
                class="mt-1 block text-xs text-destructive"
              >
                {{ integrators.data.value.fournisseurs[fournisseur].certification.erreurs.join(" · ") }}
              </small>
            </span>
            <Switch
              v-if="canEditOperators"
              :model-value="integrators.data.value.fournisseurs[fournisseur].actif"
              :disabled="updateIntegrators.isPending.value"
              :data-testid="`gateway-integrator-${fournisseur}`"
              @update:model-value="toggleIntegrator(fournisseur, $event)"
            />
          </div>
        </div>
      </template>
    </section>
    <section class="rounded-lg border border-border bg-card p-5" data-testid="gateway-operator-settings">
      <h3 class="font-heading font-semibold">{{ t("operations.gateway.operators.title") }}</h3>
      <p class="mt-1 text-sm text-muted-foreground">{{ t("operations.gateway.operators.help") }}</p>
      <div v-if="operators.isPending.value" class="mt-4 h-16 animate-pulse rounded-lg bg-muted" />
      <ApiErrorCard
        v-else-if="operators.error.value"
        class="mt-4"
        :error="operators.error.value"
        @retry="operators.refetch()"
      />
      <div v-else class="mt-4 grid gap-3 sm:grid-cols-2">
        <label
          v-for="operator in paymentOperators"
          :key="operator"
          class="flex items-center justify-between rounded-lg border p-4"
        >
          <span>
            <strong class="block">{{ t(`operations.gateway.operators.${operator}`) }}</strong>
            <small class="text-muted-foreground">{{
              t(
                operators.data.value?.operateurs[operator]
                  ? "operations.gateway.operators.active"
                  : "operations.gateway.operators.inactive",
              )
            }}</small>
          </span>
          <Switch
            v-if="canEditOperators"
            :model-value="operators.data.value?.operateurs[operator] ?? false"
            :disabled="updateOperator.isPending.value"
            :data-testid="`gateway-operator-${operator}`"
            @update:model-value="toggleOperator(operator, $event)"
          />
        </label>
      </div>
    </section>
    <section class="space-y-3">
      <div class="flex flex-wrap items-center gap-2">
        <button
          v-for="item in states"
          :key="item"
          type="button"
          class="rounded-md px-3 py-1.5 text-sm font-medium"
          :class="state === item ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'"
          :data-testid="`gateway-state-${item}`"
          @click="state = item"
        >
          {{
            t(`operations.gateway.states.${item}`, {
              count: item === "tous" ? 0 : (attempts.data.value?.compteurs[item] ?? 0),
            })
          }}
        </button>
      </div>
      <div v-if="attempts.isPending.value" class="h-32 animate-pulse rounded-lg bg-muted" />
      <ApiErrorCard v-else-if="attempts.error.value" :error="attempts.error.value" @retry="attempts.refetch()" />
      <EmptyStateCard
        v-else-if="!attempts.data.value?.elements.length"
        icon="ph:check-circle"
        :text="t('operations.gateway.empty')"
      />
      <ul v-else class="divide-y divide-border rounded-lg border border-border bg-card">
        <li
          v-for="attempt in attempts.data.value.elements"
          :key="attempt.transId"
          class="grid gap-2 px-4 py-3 text-sm md:grid-cols-[minmax(0,1fr)_auto_auto] md:items-center"
          :data-testid="`gateway-attempt-${attempt.transId}`"
        >
          <span class="min-w-0">
            <span class="block font-medium">{{
              t(`operations.gateway.object.${attempt.objet.type}`, { reference: attempt.objet.reference ?? "—" })
            }}</span>
            <span class="block truncate text-xs text-muted-foreground"
              >{{ attempt.transId }} ·
              {{ attempt.fournisseur ? t(`operations.gateway.integrators.${attempt.fournisseur}`) : "—" }} ·
              {{ [attempt.telephone, attempt.operateur].filter(Boolean).join(" · ") }} ·
              {{ date.format(new Date(attempt.demandeLe)) }}</span
            >
            <span v-if="attempt.tentativesVerification" class="block text-xs text-muted-foreground">
              {{ t("operations.gateway.verification.count", { count: attempt.tentativesVerification }) }}
              <template v-if="attempt.prochaineVerificationLe">
                ·
                {{
                  t("operations.gateway.verification.next", {
                    date: date.format(new Date(attempt.prochaineVerificationLe)),
                  })
                }}
              </template>
            </span>
          </span>
          <span class="text-left md:text-right">
            <strong class="block">{{
              t("operations.gateway.amount", { amount: money.format(attempt.montant) })
            }}</strong>
            <Badge variant="outline">{{ t(`operations.gateway.status.attempt.${attempt.statut}`) }}</Badge>
          </span>
          <Button
            v-if="waiting(attempt)"
            size="sm"
            variant="outline"
            :disabled="checking !== null"
            :data-testid="`gateway-check-${attempt.transId}`"
            @click="verify(attempt)"
            >{{ t("operations.gateway.check") }}</Button
          >
        </li>
      </ul>
    </section>
  </div>
</template>
