<!-- fallow-ignore-file complexity -- declarative orders table with loading, empty and paginated row states -->
<script setup lang="ts">
import type { CommandesFilters } from "@/composables/useOrders"
import type { OrderDateRange } from "@/utils/order-date-range"
import { computed, onBeforeUnmount, onMounted, ref, toRaw, watch } from "vue"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useOrders } from "@/composables/useOrders"
import { useComptoirs } from "@/composables/usePointsVente"
import { comptoirLabel } from "@/utils/comptoirs"
import { formatDateCourte } from "@/utils/dates"
import { formatMontant } from "@/utils/money"
import { filterOrdersByDateRange } from "@/utils/order-date-range"
import { ORDER_STATUS_TONE } from "@/utils/order-status"

const {
  filters,
  selectedReference = null,
  dateRange,
} = defineProps<{
  filters: CommandesFilters
  selectedReference?: string | null
  dateRange?: OrderDateRange
}>()

const emit = defineEmits<{
  select: [reference: string]
  "update:filters": [filters: CommandesFilters]
}>()

const { locale, t } = useI18n()
const { comptoirs } = useComptoirs()
const activeFilters = computed<CommandesFilters>(() => ({ ...toRaw(filters) }))

const { data, isPending, error, fetchNextPage, hasNextPage, isFetchingNextPage } = useOrders(activeFilters)

const orders = computed(() =>
  filterOrdersByDateRange(data.value?.pages.flatMap(page => page.elements) ?? [], dateRange),
)
const _totalCount = computed(() => data.value?.pages[0]?.total ?? orders.value.length)
const showNotice = computed(() => !isPending.value && (Boolean(error.value) || orders.value.length === 0))

function amount(order: (typeof orders.value)[number]) {
  const value = order.totalFacturableTtc ?? order.totalFermeTtc ?? order.totalEstimeTtc
  return value === undefined ? "—" : formatMontant(value, locale.value).affiche
}

function counter(order: (typeof orders.value)[number]) {
  return order.comptoir ? comptoirLabel(comptoirs.value, order.comptoir) : t("orders.detail.noCounter")
}

function select(reference: string) {
  emit("select", reference)
}

const scrollAreaRef = ref<InstanceType<typeof ScrollArea>>()
let viewportEl: HTMLElement | null = null

function _updateStatus(status: CommandesFilters["statut"]) {
  const next = { ...filters }
  if (status) next.statut = status
  else delete next.statut
  emit("update:filters", next)
}

function handleScroll(event: Event) {
  const target = event.target as HTMLElement
  const nearBottom = target.scrollTop + target.clientHeight >= target.scrollHeight - 200
  if (nearBottom && hasNextPage.value && !isFetchingNextPage.value) void fetchNextPage()
}

onMounted(() => {
  viewportEl =
    (scrollAreaRef.value?.$el as HTMLElement | undefined)?.querySelector<HTMLElement>(
      "[data-slot='scroll-area-viewport']",
    ) ?? null
  viewportEl?.addEventListener("scroll", handleScroll)
})

onBeforeUnmount(() => {
  viewportEl?.removeEventListener("scroll", handleScroll)
})

watch(activeFilters, () => {
  if (viewportEl) viewportEl.scrollTop = 0
})
</script>

<template>
  <div class="flex h-full flex-col gap-3.5" data-testid="orders-list-panel">
    <!-- <OrdersStatusFilterPills
      :active-status="filters.statut"
      :total-count="totalCount"
      @select="updateStatus"
    /> -->

    <ScrollArea ref="scrollAreaRef" data-testid="orders-list-scroll-area" horizontal class="flex-1 min-h-0 p-0!">
      <div v-if="isPending" class="flex p-3 flex-col gap-2">
        <Skeleton v-for="n in 9" :key="n" data-testid="orders-list-skeleton" class="h-14 w-full shrink-0 rounded-2xl" />
      </div>

      <InlineStateNotice
        v-else-if="showNotice"
        data-testid="orders-list-empty"
        icon="ph:tray"
        :text="t('orders.listPanel.empty')"
      />

      <div v-else class="min-w-[900px]">
        <Table data-testid="orders-table" class="table-fixed">
          <TableHeader class="sticky top-0 z-10 bg-muted/95 backdrop-blur-sm">
            <TableRow class="hover:bg-muted/95">
              <TableHead data-testid="orders-table-head" class="w-[15%]">{{
                t("orders.listPanel.columns.reference")
              }}</TableHead>
              <TableHead data-testid="orders-table-head" class="w-[15%]">{{
                t("orders.listPanel.columns.customer")
              }}</TableHead>
              <TableHead data-testid="orders-table-head" class="w-[9%]">{{
                t("orders.listPanel.columns.items")
              }}</TableHead>
              <TableHead data-testid="orders-table-head" class="w-[15%]">{{
                t("orders.listPanel.columns.fulfilment")
              }}</TableHead>
              <TableHead data-testid="orders-table-head" class="w-[13%]">{{
                t("orders.listPanel.columns.payment")
              }}</TableHead>
              <TableHead data-testid="orders-table-head" class="w-[12%] text-right">{{
                t("orders.listPanel.columns.amount")
              }}</TableHead>
              <TableHead data-testid="orders-table-head" class="w-[11%]">{{
                t("orders.listPanel.columns.status")
              }}</TableHead>
              <TableHead data-testid="orders-table-head" class="w-[14%]">{{
                t("orders.listPanel.columns.date")
              }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow
              v-for="order in orders"
              :key="order.id"
              tabindex="0"
              role="button"
              data-testid="orders-list-item"
              :data-order-reference="order.reference"
              :data-state="order.reference === selectedReference ? 'selected' : undefined"
              :aria-pressed="order.reference === selectedReference"
              class="group cursor-pointer focus-visible:bg-muted focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none"
              :class="order.reference === selectedReference ? 'border-l-2 border-l-primary bg-primary/5' : ''"
              @click="select(order.reference)"
              @keydown.enter="select(order.reference)"
              @keydown.space.prevent="select(order.reference)"
            >
              <TableCell>
                <span data-testid="orders-list-item-reference" class="font-semibold text-foreground">
                  {{ order.reference }}
                </span>
              </TableCell>
              <TableCell class="truncate text-muted-foreground">
                {{ order.clientNom || t("orders.listPanel.customerUnavailable") }}
              </TableCell>
              <TableCell>{{ order.ligneCount }}</TableCell>
              <TableCell class="truncate text-muted-foreground" :title="counter(order)">
                <span class="inline-flex items-center gap-1.5">
                  <Icon :name="order.comptoir ? 'ph:storefront' : 'ph:truck'" aria-hidden="true" />
                  {{ counter(order) }}
                </span>
              </TableCell>
              <TableCell class="truncate text-muted-foreground">
                {{ t("orders.paymentMethods." + order.modePaiementSouhaite) }}
              </TableCell>
              <TableCell class="text-right font-medium tabular-nums">{{ amount(order) }}</TableCell>
              <TableCell>
                <Badge
                  data-testid="orders-list-item-status"
                  :data-status="order.statut"
                  class="border-0 px-2 py-0.5 text-[11px] font-medium"
                  :class="ORDER_STATUS_TONE[order.statut]"
                >
                  {{ t("orders.status." + order.statut) }}
                </Badge>
              </TableCell>
              <TableCell class="text-muted-foreground">
                <span class="inline-flex items-center gap-2">
                  {{ formatDateCourte(order.creeLe, locale) }}
                  <Icon
                    name="ph:caret-right"
                    class="text-primary opacity-0 transition-opacity group-hover:opacity-100"
                    aria-hidden="true"
                  />
                </span>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>

        <div v-if="isFetchingNextPage" class="flex p-3 flex-col gap-2">
          <Skeleton
            v-for="n in 6"
            :key="n"
            data-testid="orders-list-skeleton"
            class="h-14 w-full shrink-0 rounded-2xl"
          />
        </div>
      </div>
    </ScrollArea>
  </div>
</template>
