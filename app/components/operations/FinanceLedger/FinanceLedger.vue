<script setup lang="ts">
import type { TypeCompteFinancier, TypeTransactionFinanciere } from "@/types/api/marketplace-finance"
import type { SellerFinanceLedgerFilters, SellerFinanceSummary } from "@/types/api/seller-finance"
import { useQuery } from "@tanstack/vue-query"
import { computed, ref, watch } from "vue"
import { apiQueryKeys } from "@/utils/api-query-keys"
import { exporterCsv } from "@/utils/export-csv"
const { shopId } = defineProps<{ shopId: string }>()
const { t, locale } = useI18n({ useScope: "local" })
const api = useApiFetch()
const type = ref<TypeTransactionFinanciere>()
const compte = ref<TypeCompteFinancier>()
const sens = ref<"debit" | "credit">()
const dateDebut = ref("")
const dateFin = ref("")
const montantMin = ref<number>()
const montantMax = ref<number>()
const recherche = ref("")
const page = ref(1)
const exportError = ref<unknown>(null)
const exporting = ref(false)
const types: TypeTransactionFinanciere[] = [
  "acompte_recu",
  "acompte_affecte",
  "remboursement",
  "encaissement_cod",
  "paiement_collecte",
  "encaissement_commande",
  "paiement_publicite",
  "commission_acquise",
  "dette_vendeur",
  "gel_retrait",
  "degel_retrait",
  "reversement",
  "transfert_especes",
  "frais_livraison",
  "correction",
  "versement_echelonnement",
  "echelonnement_affecte",
  "echelonnement_abandonne",
]
const comptes: TypeCompteFinancier[] = [
  "encaisse_plateforme",
  "especes_porteur",
  "especes_superviseur",
  "acompte_client",
  "creance_client",
  "du_vendeur",
  "du_vendeur_gele",
  "revenu_commission",
  "revenu_livraison",
  "remboursement_du",
  "ecart_caisse",
  "charge_fidelite",
  "revenu_services",
  "avance_echelonnement_client",
  "revenu_echelonnement_abandonne",
  "fonds_a_rapprocher",
]
const filters = computed<SellerFinanceLedgerFilters>(() => ({
  ...(type.value ? { type: type.value } : {}),
  ...(compte.value ? { compte: compte.value } : {}),
  ...(sens.value ? { sens: sens.value } : {}),
  ...(dateDebut.value ? { dateDebut: dateDebut.value } : {}),
  ...(dateFin.value ? { dateFin: dateFin.value } : {}),
  ...(Number.isFinite(montantMin.value) ? { montantMinFcfa: montantMin.value } : {}),
  ...(Number.isFinite(montantMax.value) ? { montantMaxFcfa: montantMax.value } : {}),
  ...(recherche.value.trim() ? { recherche: recherche.value.trim() } : {}),
  page: page.value,
  taille: 20,
}))
watch([type, compte, sens, dateDebut, dateFin, montantMin, montantMax, recherche], () => {
  page.value = 1
})
const query = useQuery<SellerFinanceSummary>({
  queryKey: computed(() => [...apiQueryKeys.marketplaceOperations.all, "finance", shopId, filters.value]),
  queryFn: () =>
    api(`/marketplace/finance/administration/boutiques/${encodeURIComponent(shopId)}`, { query: filters.value }),
})
if (import.meta.server) await query.suspense().catch(() => undefined) // Render the query's error card on failure.
const money = computed(
  () => new Intl.NumberFormat(locale.value, { style: "currency", currency: "XAF", maximumFractionDigits: 0 }),
)
async function exportCsv() {
  exportError.value = null
  exporting.value = true
  try {
    const taille = 100
    const premier = await api<SellerFinanceSummary>(
      `/marketplace/finance/administration/boutiques/${encodeURIComponent(shopId)}`,
      { query: { ...filters.value, page: 1, taille } },
    )
    if (premier.transactionsTotal > 10_000) throw new Error(t("exportLimit"))
    const transactions = [...premier.transactions]
    for (let prochainePage = 2; prochainePage <= Math.ceil(premier.transactionsTotal / taille); prochainePage++) {
      const resultat = await api<SellerFinanceSummary>(
        `/marketplace/finance/administration/boutiques/${encodeURIComponent(shopId)}`,
        { query: { ...filters.value, page: prochainePage, taille } },
      )
      if (!resultat.transactions.length) throw new Error(t("exportIncomplete"))
      transactions.push(...resultat.transactions)
    }
    const lignes = transactions.flatMap(transaction =>
      transaction.ecritures.map(entry => [
        transaction.creeLe,
        transaction.type,
        transaction.cleIdempotence,
        transaction.id,
        transaction.sousCommandeId,
        transaction.libelle,
        entry.compte,
        entry.sens,
        entry.montantFcfa,
        entry.libelle,
      ]),
    )
    if (lignes.length > 10_000) throw new Error(t("exportLimit"))
    exporterCsv(
      `finance-${shopId}-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        t("date"),
        t("type"),
        t("reference"),
        t("transactionId"),
        t("order"),
        t("label"),
        t("account"),
        t("direction"),
        t("amount"),
        t("entryLabel"),
      ],
      lignes,
    )
  } catch (error) {
    exportError.value = error
  } finally {
    exporting.value = false
  }
}
</script>
<template>
  <section class="space-y-4 rounded-2xl border border-border bg-card p-5" data-testid="finance-ledger">
    <ApiErrorCard v-if="query.error.value" :error="query.error.value" @retry="query.refetch()" />
    <p v-else-if="query.isPending.value" class="text-sm text-muted-foreground">{{ t("loading") }}</p>
    <template v-else-if="query.data.value">
      <h3 class="font-heading text-lg font-semibold">{{ query.data.value.boutique.nom }}</h3>
      <dl class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div class="rounded-xl bg-muted p-4">
          <dt class="text-sm text-muted-foreground">{{ t("available") }}</dt>
          <dd class="text-xl font-bold">{{ money.format(query.data.value.soldes.disponibleFcfa) }}</dd>
        </div>
        <div class="rounded-xl bg-muted p-4">
          <dt class="text-sm text-muted-foreground">{{ t("orderHolds") }}</dt>
          <dd class="text-xl font-bold">
            {{
              query.data.value.soldes.geleCommandesFcfa == null
                ? "—"
                : money.format(query.data.value.soldes.geleCommandesFcfa)
            }}
          </dd>
        </div>
        <div class="rounded-xl bg-muted p-4">
          <dt class="text-sm text-muted-foreground">{{ t("held") }}</dt>
          <dd class="text-xl font-bold">{{ money.format(query.data.value.soldes.geleFcfa) }}</dd>
        </div>
        <div class="rounded-xl bg-muted p-4">
          <dt class="text-sm text-muted-foreground">{{ t("destinations") }}</dt>
          <dd class="text-xl font-bold">{{ query.data.value.destinations.length }}</dd>
        </div>
      </dl>
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h4 class="font-semibold">{{ t("ledger") }}</h4>
          <p class="text-xs text-muted-foreground">{{ t("count", { count: query.data.value.transactionsTotal }) }}</p>
        </div>
        <Button variant="outline" :disabled="exporting || !query.data.value.transactionsTotal" @click="exportCsv">
          {{ exporting ? t("exporting") : t("export") }}
        </Button>
      </div>
      <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Input v-model="recherche" :placeholder="t('search')" />
        <select v-model="type" class="h-10 rounded-md border border-input bg-background px-3 text-sm">
          <option :value="undefined">{{ t("allTypes") }}</option>
          <option v-for="value in types" :key="value" :value="value">{{ value.replaceAll("_", " ") }}</option>
        </select>
        <select v-model="compte" class="h-10 rounded-md border border-input bg-background px-3 text-sm">
          <option :value="undefined">{{ t("allAccounts") }}</option>
          <option v-for="value in comptes" :key="value" :value="value">{{ value.replaceAll("_", " ") }}</option>
        </select>
        <select v-model="sens" class="h-10 rounded-md border border-input bg-background px-3 text-sm">
          <option :value="undefined">{{ t("allDirections") }}</option>
          <option value="debit">{{ t("debit") }}</option>
          <option value="credit">{{ t("credit") }}</option>
        </select>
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
      <ApiErrorCard v-if="exportError" :error="exportError" />
      <p v-if="!query.data.value.transactions.length" class="text-sm text-muted-foreground">{{ t("empty") }}</p>
      <ul v-else class="divide-y divide-border">
        <OperationsFinanceEntry
          v-for="transaction in query.data.value.transactions"
          :key="transaction.id"
          :transaction="transaction"
        />
      </ul>
      <nav
        v-if="query.data.value.transactionsTotal > query.data.value.transactionsTaille"
        class="flex items-center justify-center gap-3"
      >
        <Button variant="outline" :disabled="page <= 1 || query.isFetching.value" @click="page--">{{
          t("previous")
        }}</Button>
        <span class="text-sm"
          >{{ page }} / {{ Math.ceil(query.data.value.transactionsTotal / query.data.value.transactionsTaille) }}</span
        >
        <Button
          variant="outline"
          :disabled="
            page * query.data.value.transactionsTaille >= query.data.value.transactionsTotal || query.isFetching.value
          "
          @click="page++"
          >{{ t("next") }}</Button
        >
      </nav>
    </template>
  </section>
</template>
<i18n lang="json">
{
  "fr": {
    "loading": "Chargement du compte…",
    "available": "Disponible vendeur",
    "held": "Retraits en cours",
    "orderHolds": "Commandes gelées",
    "destinations": "Justificatifs bancaires valides",
    "ledger": "Écritures et commissions",
    "count": "{count} transaction(s) correspondante(s)",
    "search": "Référence, sous-commande ou libellé",
    "allTypes": "Tous les types",
    "allAccounts": "Tous les comptes",
    "allDirections": "Débit et crédit",
    "debit": "Débit",
    "credit": "Crédit",
    "from": "Du",
    "to": "Au",
    "minAmount": "Montant minimum (FCFA)",
    "maxAmount": "Montant maximum (FCFA)",
    "export": "Exporter CSV",
    "exporting": "Préparation du CSV…",
    "exportLimit": "Plus de 10 000 lignes : précisez les filtres avant d’exporter.",
    "exportIncomplete": "L’export est incomplet. Réessayez ou réduisez la période.",
    "date": "Date",
    "type": "Type",
    "reference": "Référence transaction",
    "transactionId": "ID interne",
    "label": "Libellé",
    "account": "Compte",
    "direction": "Sens",
    "amount": "Montant (FCFA)",
    "entryLabel": "Libellé écriture",
    "previous": "Précédent",
    "next": "Suivant",
    "empty": "Aucune écriture pour cette boutique.",
    "order": "Sous-commande"
  },
  "en": {
    "loading": "Loading account…",
    "available": "Seller available balance",
    "held": "Pending withdrawals",
    "orderHolds": "Orders on hold",
    "destinations": "Valid bank documents",
    "ledger": "Ledger and commissions",
    "count": "{count} matching transaction(s)",
    "search": "Reference, sub-order or label",
    "allTypes": "All types",
    "allAccounts": "All accounts",
    "allDirections": "Debit and credit",
    "debit": "Debit",
    "credit": "Credit",
    "from": "From",
    "to": "To",
    "minAmount": "Minimum amount (XAF)",
    "maxAmount": "Maximum amount (XAF)",
    "export": "Export CSV",
    "exporting": "Preparing CSV…",
    "exportLimit": "More than 10,000 rows: narrow the filters before exporting.",
    "exportIncomplete": "The export is incomplete. Retry or narrow the date range.",
    "date": "Date",
    "type": "Type",
    "reference": "Transaction reference",
    "transactionId": "Internal ID",
    "label": "Label",
    "account": "Account",
    "direction": "Direction",
    "amount": "Amount (XAF)",
    "entryLabel": "Entry label",
    "previous": "Previous",
    "next": "Next",
    "empty": "No entries for this shop.",
    "order": "Sub-order"
  }
}
</i18n>
