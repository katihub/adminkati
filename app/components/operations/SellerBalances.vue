<script setup lang="ts">
import type { CaisseTransactionsPage } from "@/types/api/caisse"
import { computed, ref } from "vue"
import { formatMontant } from "@/utils/money"
import SellerOrderBreakdown from "./SellerOrderBreakdown.vue"

const props = defineProps<{ shops: CaisseTransactionsPage["boutiques"]; selectedShop: string }>()
const emit = defineEmits<{ select: [shopId: string] }>()
const { t, locale } = useI18n()
const search = ref("")
const includeInactive = ref(false)
const fields = [
  ["geleCommandesFcfa", "orderHolds"],
  ["soldeDisponibleFcfa", "available"],
  ["soldeGeleFcfa", "held"],
  ["reverseTotalFcfa", "paidOut"],
] as const
const visibleShops = computed(() => {
  const needle = search.value.trim().toLocaleLowerCase(locale.value)
  return props.shops
    .filter(
      shop =>
        shop.nom.toLocaleLowerCase(locale.value).includes(needle) &&
        (includeInactive.value ||
          shop.id === props.selectedShop ||
          shop.commandesVendeur?.length ||
          fields.some(([key]) => shop[key] !== 0)),
    )
    .sort(
      (a, b) =>
        b.soldeDisponibleFcfa - a.soldeDisponibleFcfa ||
        (b.geleCommandesFcfa ?? 0) - (a.geleCommandesFcfa ?? 0) ||
        a.nom.localeCompare(b.nom, locale.value),
    )
})
const incomplete = computed(() => props.shops.some(shop => fields.some(([key]) => shop[key] == null)))
function amount(value?: number) {
  return value == null ? "—" : formatMontant(value, locale.value).exact
}
</script>

<template>
  <section class="mt-6 space-y-3">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h3 class="text-base font-semibold">{{ t("caisse.transactions.shopBalances") }}</h3>
        <p class="mt-1 text-xs text-muted-foreground">{{ t("caisse.transactions.balanceHelp") }}</p>
      </div>
      <div class="flex flex-wrap items-center gap-3">
        <input
          v-model="search"
          type="search"
          data-testid="seller-search"
          :placeholder="t('caisse.transactions.sellerSearch')"
          :aria-label="t('caisse.transactions.sellerSearch')"
          class="w-full rounded-md border border-input bg-background px-3 py-2 text-sm sm:w-56"
        />
        <label class="flex items-center gap-2 text-xs"
          ><input
            v-model="includeInactive"
            type="checkbox"
            class="size-4 accent-primary"
            data-testid="show-empty-shops"
          />{{ t("caisse.transactions.showInactive") }}</label
        >
      </div>
    </div>
    <p v-if="incomplete" class="text-xs text-muted-foreground">{{ t("caisse.transactions.sellerMissing") }}</p>
    <div class="divide-y overflow-hidden rounded-lg border bg-background">
      <div
        aria-hidden="true"
        class="hidden grid-cols-[1.25fr_repeat(4,minmax(0,1fr))_1rem] items-center gap-3 bg-muted/50 px-4 py-3 text-right text-xs font-medium text-muted-foreground lg:grid"
      >
        <span class="text-left">{{ t("caisse.transactions.shop") }}</span>
        <span v-for="[key, label] in fields" :key="key">{{ t(`caisse.transactions.${label}`) }}</span>
      </div>
      <p v-if="!visibleShops.length" data-testid="seller-empty" class="p-5 text-center text-sm text-muted-foreground">
        {{ t("caisse.transactions.noShopMatches") }}
      </p>
      <div v-for="shop in visibleShops" :key="shop.id">
        <button
          type="button"
          class="grid w-full grid-cols-2 items-center gap-3 px-4 py-4 text-left text-sm tabular-nums hover:bg-muted/40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring aria-expanded:bg-primary/5 lg:grid-cols-[1.25fr_repeat(4,minmax(0,1fr))_1rem]"
          :aria-expanded="shop.id === selectedShop"
          :data-testid="`seller-balance-${shop.id}`"
          @click="emit('select', shop.id)"
        >
          <strong
            class="col-start-1 col-end-3 row-start-1 break-words pr-6 lg:pr-0 lg:row-auto font-semibold lg:col-span-1"
            >{{ shop.nom }}</strong
          >
          <span v-for="[key, label] in fields" :key="key" class="break-words lg:text-right">
            <span class="block text-xs text-muted-foreground lg:sr-only">{{ t(`caisse.transactions.${label}`) }}</span>
            <span
              :class="{
                'font-semibold text-emerald-700 dark:text-emerald-400': key === 'soldeDisponibleFcfa' && shop[key] > 0,
              }"
              >{{ amount(shop[key]) }}</span
            >
          </span>
          <span aria-hidden="true" class="col-start-2 row-start-1 justify-self-end lg:col-auto lg:row-auto">{{
            shop.id === selectedShop ? "−" : "+"
          }}</span>
        </button>
        <div
          v-if="shop.id === selectedShop"
          :data-testid="`seller-details-${shop.id}`"
          class="border-t bg-muted/20 px-4 py-3"
        >
          <SellerOrderBreakdown :orders="shop.commandesVendeur" />
        </div>
      </div>
    </div>
  </section>
</template>
