<script setup lang="ts">
import type { SellerReviewDetail } from "@/types/api/marketplace-moderation"
import { useMutation, useQueryClient } from "@tanstack/vue-query"
import { ref } from "vue"
import { toast } from "vue-sonner"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { apiErrorText } from "@/utils/api-error"
import { apiQueryKeys } from "@/utils/api-query-keys"

type ShopMember = SellerReviewDetail["boutiques"][number]["membres"][number]
type DeleteResult = {
  id: string
  rattachementSupprime: true
  identiteSupprimee: boolean
  raisonConservation?:
    | "aucune_identite_rattachee"
    | "compte_client"
    | "autre_boutique"
    | "suppression_supabase_impossible"
}

const { members, sellerId, shopId, canDelete } = defineProps<{
  members: ShopMember[]
  sellerId: string
  shopId: string
  canDelete: boolean
}>()
const { t } = useI18n({ useScope: "local" })
const apiWrite = useApiWrite()
const queryClient = useQueryClient()
const access = ref<string | null>(null)
const deleting = ref<ShopMember | null>(null)
const dial = (phone: string) => phone.replace(/[^\d+]/g, "")

const remove = useMutation({
  mutationFn: (memberId: string) =>
    apiWrite<DeleteResult>(
      `/vendeurs/boutiques/${encodeURIComponent(shopId)}/membres/${encodeURIComponent(memberId)}`,
      { method: "DELETE" },
    ),
  onSuccess: () => queryClient.invalidateQueries({ queryKey: apiQueryKeys.marketplaceModeration.seller(sellerId) }),
})

async function confirmDelete() {
  const member = deleting.value
  if (!member) return
  try {
    const result = await remove.mutateAsync(member.id)
    deleting.value = null
    if (result.identiteSupprimee) toast.success(t("deletedWithAccount"))
    else if (result.raisonConservation === "compte_client") toast.success(t("deletedClientKept"))
    else if (result.raisonConservation === "autre_boutique") toast.success(t("deletedOtherShopKept"))
    else if (result.raisonConservation === "suppression_supabase_impossible") toast.warning(t("deletedAccountPending"))
    else toast.success(t("deletedMembership"))
  } catch (cause) {
    toast.error(apiErrorText(cause, t))
  }
}
</script>

<template>
  <div>
    <h4 class="text-sm font-semibold">{{ t("members") }}</h4>
    <p v-if="!members.length" class="mt-2 text-sm text-muted-foreground">{{ t("none") }}</p>
    <ul v-else class="divide-y divide-border text-sm">
      <li v-for="member in members" :key="member.id" class="flex flex-col gap-1 py-2">
        <strong>{{ member.nom }}</strong>
        <a :href="`mailto:${member.courriel}`" class="break-all underline-offset-2 hover:underline">
          {{ member.courriel }}
        </a>
        <a
          v-if="member.telephone"
          :href="`tel:${dial(member.telephone)}`"
          class="underline-offset-2 hover:underline"
          data-testid="shop-member-phone"
          >{{ member.telephone }}</a
        >
        <span v-else class="text-muted-foreground">{{ t("noPhone") }}</span>
        <span class="text-xs text-muted-foreground">
          {{ member.roles.join(", ") }} · {{ t(member.actif ? "active" : "inactive") }}
        </span>
        <div class="mt-1 flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            :data-testid="`shop-member-access-${member.id}`"
            @click="access = member.courriel"
            ><Icon name="ph:key" /> {{ t("access") }}</Button
          >
          <Button
            v-if="canDelete && !member.roles.includes('proprietaire')"
            size="sm"
            variant="destructive"
            :data-testid="`shop-member-delete-${member.id}`"
            @click="deleting = member"
            ><Icon name="ph:trash" /> {{ t("delete") }}</Button
          >
        </div>
      </li>
    </ul>

    <Dialog :open="Boolean(access)" @update:open="value => (value ? undefined : (access = null))">
      <DialogContent class="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{{ t("access") }}</DialogTitle>
          <DialogDescription class="break-all">{{ access }}</DialogDescription>
        </DialogHeader>
        <AccountsAccountAccessPanel v-if="access" :email="access" />
      </DialogContent>
    </Dialog>

    <AlertDialog :open="Boolean(deleting)" @update:open="value => (value ? undefined : (deleting = null))">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{{ t("deleteTitle", { name: deleting?.nom ?? "" }) }}</AlertDialogTitle>
          <AlertDialogDescription>{{ t("deleteDescription") }}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{{ t("cancel") }}</AlertDialogCancel>
          <AlertDialogAction
            :disabled="remove.isPending.value"
            data-testid="shop-member-delete-confirm"
            @click.prevent="confirmDelete"
            >{{ remove.isPending.value ? t("deleting") : t("confirmDelete") }}</AlertDialogAction
          >
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "members": "Shop members",
    "none": "No member recorded.",
    "noPhone": "No phone given",
    "active": "Active",
    "inactive": "Inactive",
    "access": "Account access",
    "delete": "Delete permanently",
    "deleteTitle": "Delete {name}?",
    "deleteDescription": "The membership will be permanently removed. The login account is deleted only if this person is neither a customer nor a member or owner of another shop.",
    "cancel": "Cancel",
    "confirmDelete": "Delete permanently",
    "deleting": "Deleting…",
    "deletedWithAccount": "Member and unused login account deleted.",
    "deletedClientKept": "Member removed. The customer account was kept.",
    "deletedOtherShopKept": "Member removed. The account used by another shop was kept.",
    "deletedAccountPending": "Member removed, but the login account could not be deleted from Supabase.",
    "deletedMembership": "Shop membership permanently removed."
  },
  "fr": {
    "members": "Membres de la boutique",
    "none": "Aucun membre enregistré.",
    "noPhone": "Téléphone non renseigné",
    "active": "Actif",
    "inactive": "Inactif",
    "access": "Accès au compte",
    "delete": "Supprimer définitivement",
    "deleteTitle": "Supprimer {name} ?",
    "deleteDescription": "Le rattachement sera supprimé définitivement. Le compte de connexion sera supprimé uniquement si cette personne n’est ni cliente, ni membre ou propriétaire d’une autre boutique.",
    "cancel": "Annuler",
    "confirmDelete": "Supprimer définitivement",
    "deleting": "Suppression…",
    "deletedWithAccount": "Membre et compte de connexion inutilisé supprimés.",
    "deletedClientKept": "Membre retiré. Le compte client a été conservé.",
    "deletedOtherShopKept": "Membre retiré. Le compte utilisé par une autre boutique a été conservé.",
    "deletedAccountPending": "Membre retiré, mais le compte de connexion n’a pas pu être supprimé de Supabase.",
    "deletedMembership": "Rattachement à la boutique supprimé définitivement."
  }
}
</i18n>
