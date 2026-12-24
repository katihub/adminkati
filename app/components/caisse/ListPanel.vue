<script setup lang="ts">
import type { CaisseListItem } from "@/types/api/caisse"
import type { CaisseListFilters, CaisseListPage } from "@/types/api/caisse"
import type { CaisseFilterCriteria } from "@/utils/filter-caisses"
import { computed } from "vue"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { useCaisses } from "@/composables/useCaisse"
import { useCaisseEncoursEntries } from "@/composables/useCaisseEncoursEntries"
import { useTeamRoster } from "@/composables/useTeamRoster"
import { filterCaisses } from "@/utils/filter-caisses"
import { formatMontant } from "@/utils/money"
import { resolveMemberName } from "@/utils/resolve-member-name"

const {
  criteria,
  selectedId = null,
  page = 1,
} = defineProps<{
  criteria: CaisseFilterCriteria
  selectedId?: string | null
  page?: number
}>()

const emit = defineEmits<{ select: [id: string]; pageChange: [page: number] }>()

const { t, locale } = useI18n()
const requestFilters = computed<CaisseListFilters>(() => ({
  page,
  parPage: 50,
  ...(criteria.statusFilter ? { statut: criteria.statusFilter } : {}),
  ...(criteria.selectedPorteurId ? { porteurId: criteria.selectedPorteurId } : {}),
  ...(criteria.searchTerm.trim() ? { recherche: criteria.searchTerm.trim() } : {}),
}))
const { data, isPending, error } = useCaisses(requestFilters)
const { entries: encoursEntries, error: encoursError } = useCaisseEncoursEntries()
const { members } = useTeamRoster()

const caisses = computed(() => data.value?.elements ?? [])
const filtered = computed<CaisseListItem[]>(() => filterCaisses(caisses.value, criteria, members.value))
const showNotice = computed(() => !isPending.value && (Boolean(error.value) || filtered.value.length === 0))
const pagination = computed(() => data.value?.pagination)
const pageStart = computed(() => (pagination.value?.total ? (page - 1) * pagination.value.parPage + 1 : 0))
const pageEnd = computed(() => Math.min(page * (pagination.value?.parPage ?? 50), pagination.value?.total ?? 0))

function porteurName(caisse: CaisseListItem): string {
  return caisse.porteurNom ?? resolveMemberName(caisse.porteurId, members.value) ?? t("caisse.common.unknownMember")
}
</script>

<template>
  <div class="flex h-full flex-col gap-3.5" data-testid="caisse-list-panel">
    <p
      v-if="encoursError"
      class="mx-3 mt-3 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-xs text-destructive"
      role="alert"
      data-testid="caisse-outstanding-error"
    >
      {{ t("caisse.listPanel.outstandingError") }}
    </p>
    <section
      v-else-if="encoursEntries.length"
      class="mx-3 mt-3 rounded-lg border border-border bg-muted/40 p-3"
      data-testid="caisse-outstanding-summary"
    >
      <h2 class="text-xs font-semibold text-foreground">{{ t("caisse.listPanel.outstandingTitle") }}</h2>
      <p class="mt-1 text-[11px] text-muted-foreground">{{ t("caisse.listPanel.outstandingHelp") }}</p>
      <ul class="mt-2 max-h-32 space-y-1 overflow-y-auto">
        <li
          v-for="entry in encoursEntries"
          :key="entry.porteurId"
          class="flex items-center justify-between gap-2 text-xs"
          data-testid="caisse-outstanding-entry"
        >
          <span class="min-w-0 truncate text-muted-foreground">
            {{ entry.name }} · {{ t("caisse.listPanel.caisseCount", { count: entry.count }) }}
          </span>
          <strong class="shrink-0 text-foreground">{{ formatMontant(entry.amount, locale).affiche }}</strong>
        </li>
      </ul>
    </section>
    <ScrollArea data-testid="caisse-list-scroll-area" class="flex-1 min-h-0 p-0!">
      <div v-if="isPending" class="flex flex-col gap-2 p-3">
        <Skeleton v-for="n in 9" :key="n" data-testid="caisse-list-skeleton" class="h-14 w-full shrink-0 rounded-2xl" />
      </div>

      <InlineStateNotice
        v-else-if="showNotice"
        data-testid="caisse-list-empty"
        icon="ph:cash-register"
        :text="t('caisse.listPanel.empty')"
      />

      <div v-else class="flex flex-col gap-1.5">
        <CaisseListItem
          v-for="caisse in filtered"
          :key="caisse.id"
          :caisse="caisse"
          :porteur-name="porteurName(caisse)"
          :selected="caisse.id === selectedId"
          @select="emit('select', $event)"
        />
      </div>
    </ScrollArea>
    <div
      v-if="pagination && pagination.total > pagination.parPage"
      class="flex shrink-0 items-center justify-between gap-2 border-t border-border px-3 py-2"
      data-testid="caisse-pagination"
    >
      <button
        type="button"
        class="rounded-md border border-border px-2 py-1 text-xs disabled:opacity-50"
        :disabled="page <= 1 || isPending"
        data-testid="caisse-page-previous"
        @click="emit('pageChange', page - 1)"
      >
        {{ t("caisse.listPanel.previousPage") }}
      </button>
      <span class="text-xs text-muted-foreground">
        {{ t("caisse.listPanel.pagination", { start: pageStart, end: pageEnd, total: pagination.total }) }}
      </span>
      <button
        type="button"
        class="rounded-md border border-border px-2 py-1 text-xs disabled:opacity-50"
        :disabled="page * pagination.parPage >= pagination.total || isPending"
        data-testid="caisse-page-next"
        @click="emit('pageChange', page + 1)"
      >
        {{ t("caisse.listPanel.nextPage") }}
      </button>
    </div>
  </div>
</template>
