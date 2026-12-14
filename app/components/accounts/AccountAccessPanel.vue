<script setup lang="ts">
// fallow-ignore-file complexity -- account state, access actions, and direction-only admin dialogs
import type { AccountAction, AccountActionResult } from "@/types/api/accounts"
import { computed, ref } from "vue"
import { toast } from "vue-sonner"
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
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useAccountAction, useAccountDeletion, useAccountDetail, useAccountTransfer } from "@/composables/useAccounts"
import { accountActionNeedsReason, accountKinds, visibleAccountActions } from "@/utils/account-access"
import { apiErrorText } from "@/utils/api-error"

/* ACCOUNT ACCESS AND ADMINISTRATION. Shown on account records; the backend
   decides what the caller may do. Secrets are shown once; destructive actions
   require explicit confirmation and a reason. */
const { email } = defineProps<{ email: string }>()
const ADMIN_TRANSFER = "transfer"
const ADMIN_DELETE = "delete"
const { t, locale } = useI18n({ useScope: "local" })
const { t: tGlobal } = useI18n()
const detail = useAccountDetail(() => email)
const mutation = useAccountAction()
const transferMutation = useAccountTransfer()
const deletionMutation = useAccountDeletion()
const chosen = ref<AccountAction | null>(null)
const reason = ref("")
const result = ref<AccountActionResult | null>(null)
const adminDialog = ref<typeof ADMIN_TRANSFER | typeof ADMIN_DELETE | null>(null)
const selectedShopId = ref("")
const newOwnerEmail = ref("")
const adminReason = ref("")
const typedConfirmation = ref("")
const deleted = ref(false)
const date = computed(() => new Intl.DateTimeFormat(locale.value, { dateStyle: "medium", timeStyle: "short" }))
const account = computed(() => detail.data.value)
const actions = computed(() => (account.value ? visibleAccountActions(account.value) : []))
const ownedShops = computed(() => account.value?.administration?.boutiquesProprietaire ?? [])
const needsReason = computed(() => (chosen.value ? accountActionNeedsReason(chosen.value) : false))
const reasonValid = computed(() => !needsReason.value || reason.value.trim().length >= 5)
const adminReasonValid = computed(() => adminReason.value.trim().length >= 10)
const transferValid = computed(() =>
  Boolean(
    selectedShopId.value &&
    newOwnerEmail.value.includes("@") &&
    typedConfirmation.value === "TRANSFERER" &&
    adminReasonValid.value,
  ),
)
const deletionValid = computed(() => typedConfirmation.value === email && adminReasonValid.value)
const secret = computed(() => result.value?.lien ?? result.value?.motDePasse ?? null)
/* Explicit keys: the translation check reads every label. */
const kindLabel = (kind: "client" | "seller") => (kind === "client" ? t("kind.client") : t("kind.seller"))
const actionLabel = (action: AccountAction) =>
  ({
    creer_acces: t("actions.creer_acces"),
    lien: t("actions.lien"),
    confirmer: t("actions.confirmer"),
    lien_a_transmettre: t("actions.lien_a_transmettre"),
    temporaire: t("actions.temporaire"),
  })[action]
const actionHelp = (action: AccountAction) =>
  ({
    creer_acces: t("help.creer_acces", { email }),
    lien: t("help.lien", { email }),
    confirmer: t("help.confirmer", { email }),
    lien_a_transmettre: t("help.lien_a_transmettre", { email }),
    temporaire: t("help.temporaire", { email }),
  })[action]
const doneLabel = (done: AccountActionResult) =>
  done.dejaConfirme
    ? t("done.alreadyConfirmed")
    : done.action === "creer_acces"
      ? t("done.creer_acces")
      : done.action === "confirmer"
        ? t("done.confirmer")
        : t("done.lien")

function open(action: AccountAction) {
  chosen.value = action
  reason.value = ""
  result.value = null
}

function close() {
  chosen.value = null
  result.value = null
}

function openAdmin(action: typeof ADMIN_TRANSFER | typeof ADMIN_DELETE) {
  adminDialog.value = action
  selectedShopId.value = ownedShops.value[0]?.id ?? ""
  newOwnerEmail.value = ""
  adminReason.value = ""
  typedConfirmation.value = ""
}

function closeAdmin() {
  adminDialog.value = null
  adminReason.value = ""
  typedConfirmation.value = ""
}

async function confirm() {
  if (!chosen.value || !reasonValid.value) return
  try {
    const done = await mutation.mutateAsync({
      courriel: email,
      action: chosen.value,
      motif: needsReason.value ? reason.value.trim() : undefined,
    })
    if (done.lien || done.motDePasse) {
      result.value = done
      return
    }
    toast.success(doneLabel(done))
    close()
  } catch (cause) {
    toast.error(apiErrorText(cause, tGlobal))
  }
}

async function confirmTransfer() {
  if (!transferValid.value) return
  try {
    const done = await transferMutation.mutateAsync({
      boutiqueId: selectedShopId.value,
      nouveauProprietaire: newOwnerEmail.value.trim().toLowerCase(),
      confirmation: "TRANSFERER",
      motif: adminReason.value.trim(),
    })
    toast.success(t("admin.transferSuccess", { count: done.notificationsEnvoyees, total: done.notificationsTotales }))
    closeAdmin()
  } catch (cause) {
    toast.error(apiErrorText(cause, tGlobal))
  }
}

async function confirmDeletion() {
  if (!deletionValid.value) return
  try {
    const done = await deletionMutation.mutateAsync({
      courriel: email,
      confirmationCourriel: typedConfirmation.value.trim(),
      motif: adminReason.value.trim(),
    })
    toast.success(done.identiteConnexionSupprimee ? t("admin.deleteSuccess") : t("admin.deletePartialSuccess"))
    deleted.value = true
    closeAdmin()
  } catch (cause) {
    toast.error(apiErrorText(cause, tGlobal))
  }
}

async function copy() {
  if (!secret.value) return
  try {
    await navigator.clipboard.writeText(secret.value)
    toast.success(t("copied"))
  } catch {
    toast.error(t("copyFailed"))
  }
}
</script>

<template>
  <section class="grid gap-3 rounded-xl border border-border bg-card p-4" data-testid="account-access-panel">
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h3 class="font-heading text-sm font-semibold">{{ t("title") }}</h3>
      <div class="flex flex-wrap gap-1">
        <Badge v-for="kind in account ? accountKinds(account) : []" :key="kind" variant="secondary">{{
          kindLabel(kind)
        }}</Badge>
      </div>
    </header>

    <p v-if="detail.isPending.value" class="text-sm text-muted-foreground">{{ t("loading") }}</p>
    <p v-else-if="deleted" class="text-sm text-muted-foreground" data-testid="account-deleted-state">
      {{ t("admin.deletedState") }}
    </p>
    <p v-else-if="detail.error.value" class="text-sm text-destructive" role="alert">
      {{ apiErrorText(detail.error.value, tGlobal) }}
    </p>
    <template v-else-if="account">
      <p v-if="!account.auth" class="text-sm text-muted-foreground" data-testid="account-no-login">
        {{ t("noLogin") }}
      </p>
      <dl v-else class="grid gap-1 text-sm">
        <div class="flex flex-wrap gap-x-2">
          <dt class="text-muted-foreground">{{ t("email") }}</dt>
          <dd class="font-medium" :class="account.auth.courrielConfirme ? '' : 'text-destructive'">
            {{ account.auth.courrielConfirme ? t("confirmed") : t("notConfirmed") }}
          </dd>
        </div>
        <div class="flex flex-wrap gap-x-2">
          <dt class="text-muted-foreground">{{ t("lastLogin") }}</dt>
          <dd class="font-medium">
            {{ account.auth.derniereConnexion ? date.format(new Date(account.auth.derniereConnexion)) : t("never") }}
          </dd>
        </div>
        <div v-if="account.auth.banni" class="text-destructive">{{ t("banned") }}</div>
      </dl>
      <p v-if="account.boutiques.length" class="text-xs text-muted-foreground">
        {{ t("shops", { shops: account.boutiques.map(shop => shop.nom).join(", ") }) }}
      </p>
      <div v-if="actions.length" class="flex flex-wrap gap-1">
        <Button
          v-for="action in actions"
          :key="action"
          size="sm"
          :variant="action === 'lien' || action === 'creer_acces' ? 'default' : 'outline'"
          :class="action === 'temporaire' ? 'text-destructive' : undefined"
          :data-testid="`account-action-${action}`"
          @click="open(action)"
          >{{ actionLabel(action) }}</Button
        >
      </div>
      <section
        v-if="account.administration"
        class="grid gap-3 rounded-lg border border-destructive/40 bg-destructive/5 p-3"
        data-testid="account-admin-actions"
      >
        <div>
          <h4 class="text-sm font-semibold text-destructive">{{ t("admin.title") }}</h4>
          <p class="text-xs text-muted-foreground">{{ t("admin.warning") }}</p>
        </div>
        <div v-if="ownedShops.length" class="grid gap-2">
          <p class="text-xs font-medium">
            {{ t("admin.ownerShops", { shops: ownedShops.map(shop => shop.nom).join(", ") }) }}
          </p>
          <Button size="sm" variant="outline" data-testid="account-transfer-open" @click="openAdmin(ADMIN_TRANSFER)">
            {{ t("admin.transferButton") }}
          </Button>
        </div>
        <p v-else class="text-xs text-muted-foreground">{{ t("admin.noOwnedShops") }}</p>
        <p v-if="!account.administration.suppressionPermise && ownedShops.length" class="text-xs text-destructive">
          {{ t("admin.deleteBlocked") }}
        </p>
        <Button
          v-if="account.administration.suppressionPermise"
          size="sm"
          variant="destructive"
          class="w-fit"
          data-testid="account-delete-open"
          @click="openAdmin(ADMIN_DELETE)"
        >
          {{ t("admin.deleteButton") }}
        </Button>
      </section>
    </template>

    <Dialog :open="Boolean(chosen)" @update:open="value => (value ? null : close())">
      <DialogContent data-testid="account-action-dialog">
        <DialogHeader>
          <DialogTitle>{{ chosen ? actionLabel(chosen) : "" }}</DialogTitle>
          <DialogDescription>{{ chosen ? actionHelp(chosen) : "" }}</DialogDescription>
        </DialogHeader>
        <div v-if="secret" class="grid gap-2" data-testid="account-action-secret">
          <p class="text-sm font-medium">{{ result?.lien ? t("linkReady") : t("passwordReady") }}</p>
          <code class="block break-all rounded-md border border-border bg-muted p-3 text-sm select-all">{{
            secret
          }}</code>
          <p class="text-xs text-muted-foreground">{{ t("shownOnce") }}</p>
          <DialogFooter>
            <Button variant="outline" @click="copy">{{ t("copy") }}</Button>
            <Button @click="close">{{ t("close") }}</Button>
          </DialogFooter>
        </div>
        <form v-else class="grid gap-4" @submit.prevent="confirm">
          <div v-if="needsReason" class="grid gap-2">
            <Label for="account-action-reason">{{ t("reason") }}</Label>
            <Textarea
              id="account-action-reason"
              v-model="reason"
              rows="3"
              maxlength="500"
              data-testid="account-action-reason"
            />
            <p class="text-xs text-muted-foreground">{{ t("reasonHelp") }}</p>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" :disabled="mutation.isPending.value" @click="close">{{
              t("cancel")
            }}</Button>
            <Button
              type="submit"
              :disabled="mutation.isPending.value || !reasonValid"
              data-testid="account-action-confirm"
              >{{ t("confirm") }}</Button
            >
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>

    <Dialog :open="Boolean(adminDialog)" @update:open="value => (value ? null : closeAdmin())">
      <DialogContent data-testid="account-admin-dialog">
        <DialogHeader>
          <DialogTitle>{{
            adminDialog === ADMIN_TRANSFER ? t("admin.transferTitle") : t("admin.deleteTitle")
          }}</DialogTitle>
          <DialogDescription>
            {{
              adminDialog === ADMIN_TRANSFER ? t("admin.transferDescription") : t("admin.deleteDescription", { email })
            }}
          </DialogDescription>
        </DialogHeader>
        <form v-if="adminDialog === ADMIN_TRANSFER" class="grid gap-4" @submit.prevent="confirmTransfer">
          <div class="grid gap-2">
            <Label for="account-transfer-shop">{{ t("admin.shopLabel") }}</Label>
            <select
              id="account-transfer-shop"
              v-model="selectedShopId"
              class="h-10 rounded-md border border-input bg-background px-3 text-sm"
            >
              <option v-for="shop in ownedShops" :key="shop.id" :value="shop.id">{{ shop.nom }}</option>
            </select>
          </div>
          <div class="grid gap-2">
            <Label for="account-transfer-email">{{ t("admin.newOwnerLabel") }}</Label>
            <input
              id="account-transfer-email"
              v-model="newOwnerEmail"
              type="email"
              autocomplete="off"
              class="h-10 rounded-md border border-input bg-background px-3 text-sm"
            />
            <p class="text-xs text-muted-foreground">{{ t("admin.newOwnerHelp") }}</p>
          </div>
          <div class="grid gap-2">
            <Label for="account-transfer-reason">{{ t("reason") }}</Label>
            <Textarea
              id="account-transfer-reason"
              v-model="adminReason"
              rows="3"
              maxlength="500"
              data-testid="account-admin-reason"
            />
          </div>
          <div class="grid gap-2">
            <Label for="account-transfer-confirm">{{ t("admin.transferConfirmation") }}</Label>
            <input
              id="account-transfer-confirm"
              v-model="typedConfirmation"
              autocomplete="off"
              class="h-10 rounded-md border border-input bg-background px-3 text-sm"
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" :disabled="transferMutation.isPending.value" @click="closeAdmin">{{
              t("cancel")
            }}</Button>
            <Button
              type="submit"
              :disabled="transferMutation.isPending.value || !transferValid"
              data-testid="account-transfer-confirm"
            >
              {{ t("admin.transferButton") }}
            </Button>
          </DialogFooter>
        </form>
        <form v-else-if="adminDialog === ADMIN_DELETE" class="grid gap-4" @submit.prevent="confirmDeletion">
          <div class="grid gap-2">
            <Label for="account-delete-email">{{ t("admin.deleteConfirmation", { email }) }}</Label>
            <input
              id="account-delete-email"
              v-model="typedConfirmation"
              type="email"
              autocomplete="off"
              class="h-10 rounded-md border border-input bg-background px-3 text-sm"
              data-testid="account-delete-confirmation"
            />
          </div>
          <div class="grid gap-2">
            <Label for="account-delete-reason">{{ t("reason") }}</Label>
            <Textarea
              id="account-delete-reason"
              v-model="adminReason"
              rows="3"
              maxlength="500"
              data-testid="account-admin-reason"
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" :disabled="deletionMutation.isPending.value" @click="closeAdmin">{{
              t("cancel")
            }}</Button>
            <Button
              type="submit"
              variant="destructive"
              :disabled="deletionMutation.isPending.value || !deletionValid"
              data-testid="account-delete-confirm"
            >
              {{ t("admin.deleteButton") }}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  </section>
</template>

<i18n lang="json">
{
  "fr": {
    "title": "Accès au compte",
    "loading": "Chargement du compte…",
    "kind": { "client": "Client", "seller": "Vendeur" },
    "noLogin": "Aucun compte de connexion pour cette adresse. Si la création a échoué à l’inscription, créez l’accès : la personne recevra un e-mail pour choisir son mot de passe.",
    "email": "E-mail :",
    "confirmed": "confirmé",
    "notConfirmed": "non confirmé",
    "lastLogin": "Dernière connexion :",
    "never": "jamais",
    "banned": "Compte bloqué.",
    "shops": "Boutiques : {shops}",
    "admin": {
      "title": "Actions sensibles — direction",
      "warning": "Les commandes et paiements restent conservés. Les coordonnées copiées dans ces historiques peuvent être gardées pour les obligations commerciales.",
      "ownerShops": "Boutiques dont ce compte est propriétaire : {shops}",
      "noOwnedShops": "Ce compte ne possède aucune boutique.",
      "transferButton": "Transférer la propriété",
      "transferTitle": "Transférer la propriété d’une boutique",
      "transferDescription": "Le nouveau propriétaire doit déjà avoir un compte KatiMarket confirmé. L’accès propriétaire actuel sera désactivé.",
      "shopLabel": "Boutique",
      "newOwnerLabel": "E-mail du nouveau propriétaire",
      "newOwnerHelp": "Le compte doit être enregistré, confirmé et non bloqué.",
      "transferConfirmation": "Saisissez TRANSFERER pour confirmer",
      "transferSuccess": "Transfert effectué. E-mails envoyés : {count}/{total}.",
      "deleteButton": "Supprimer définitivement le compte",
      "deleteTitle": "Suppression définitive du compte",
      "deleteDescription": "Le compte {email} sera supprimé de la connexion et son profil/adresses seront anonymisés. Les informations recopiées dans les commandes et paiements seront conservées.",
      "deleteConfirmation": "Saisissez exactement {email} pour confirmer",
      "deleteBlocked": "Transférez d’abord toutes les boutiques de ce compte.",
      "deleteSuccess": "Compte supprimé et données personnelles anonymisées.",
      "deletePartialSuccess": "Données anonymisées. Aucun compte de connexion n’était associé.",
      "deletedState": "Ce compte a été supprimé. Les données commerciales restent conservées."
    },
    "actions": {
      "creer_acces": "Créer l’accès",
      "lien": "Envoyer un lien de réinitialisation",
      "confirmer": "Confirmer l’e-mail",
      "lien_a_transmettre": "Copier un lien à transmettre",
      "temporaire": "Mot de passe temporaire"
    },
    "help": {
      "creer_acces": "Le compte de connexion de {email} sera créé, e-mail déjà confirmé, et la personne recevra un e-mail KatiMarket pour choisir son mot de passe (lien valable une heure). Elle retrouvera sa boutique en se connectant.",
      "lien": "Un e-mail KatiMarket part vers {email}, avec un lien valable une heure. La personne choisit elle-même son mot de passe.",
      "confirmer": "L’adresse {email} sera marquée confirmée : la personne pourra se connecter sans l’e-mail de confirmation. Elle en sera prévenue.",
      "lien_a_transmettre": "Un lien de réinitialisation pour {email} s’affichera une seule fois, à transmettre par WhatsApp ou SMS. Valable une heure, un seul usage. La personne en sera prévenue par e-mail.",
      "temporaire": "Un mot de passe sera généré pour {email} et affiché une seule fois. À sa prochaine connexion, la personne devra en choisir un nouveau. Elle en sera prévenue par e-mail."
    },
    "reason": "Motif",
    "reasonHelp": "5 caractères au moins. Il est inscrit au journal.",
    "cancel": "Annuler",
    "confirm": "Confirmer",
    "linkReady": "Lien à transmettre :",
    "passwordReady": "Mot de passe temporaire :",
    "shownOnce": "Il ne sera plus affiché : copiez-le maintenant.",
    "copy": "Copier",
    "copied": "Copié",
    "copyFailed": "Copie impossible : sélectionnez le texte.",
    "close": "Fermer",
    "done": {
      "creer_acces": "Accès créé : l’e-mail pour choisir le mot de passe est parti",
      "lien": "Lien de réinitialisation envoyé par e-mail",
      "confirmer": "E-mail confirmé : la personne peut se connecter",
      "alreadyConfirmed": "Cet e-mail était déjà confirmé"
    }
  },
  "en": {
    "title": "Account access",
    "loading": "Loading the account…",
    "kind": { "client": "Customer", "seller": "Seller" },
    "noLogin": "No sign-in account for this address. If it failed at sign-up, create the access: the person will receive an e-mail to choose a password.",
    "email": "E-mail:",
    "confirmed": "confirmed",
    "notConfirmed": "not confirmed",
    "lastLogin": "Last sign-in:",
    "never": "never",
    "banned": "Account blocked.",
    "shops": "Shops: {shops}",
    "admin": {
      "title": "Sensitive actions — leadership only",
      "warning": "Orders and payments are retained. Contact details copied into those records may be kept for commercial obligations.",
      "ownerShops": "Shops owned by this account: {shops}",
      "noOwnedShops": "This account does not own a shop.",
      "transferButton": "Transfer ownership",
      "transferTitle": "Transfer shop ownership",
      "transferDescription": "The new owner must already have a confirmed KatiMarket account. The current owner's access will be disabled.",
      "shopLabel": "Shop",
      "newOwnerLabel": "New owner's e-mail",
      "newOwnerHelp": "The account must be registered, confirmed, and not blocked.",
      "transferConfirmation": "Type TRANSFERER to confirm",
      "transferSuccess": "Transfer complete. E-mails sent: {count}/{total}.",
      "deleteButton": "Permanently delete account",
      "deleteTitle": "Permanently delete account",
      "deleteDescription": "The {email} sign-in account will be deleted and its profile/addresses anonymized. Information copied into orders and payments will be retained.",
      "deleteConfirmation": "Type {email} exactly to confirm",
      "deleteBlocked": "Transfer all shops owned by this account first.",
      "deleteSuccess": "Account deleted and personal data anonymized.",
      "deletePartialSuccess": "Data anonymized. No sign-in account was associated.",
      "deletedState": "This account was deleted. Commercial records are retained."
    },
    "actions": {
      "creer_acces": "Create the access",
      "lien": "Send a reset link",
      "confirmer": "Confirm the e-mail",
      "lien_a_transmettre": "Copy a link to pass on",
      "temporaire": "Temporary password"
    },
    "help": {
      "creer_acces": "The sign-in account of {email} will be created, e-mail already confirmed, and the person will receive a KatiMarket e-mail to choose a password (link valid for one hour). They will find their shop when signing in.",
      "lien": "A KatiMarket e-mail goes to {email} with a link valid for one hour. The person chooses their own password.",
      "confirmer": "{email} will be marked confirmed: the person can sign in without the confirmation e-mail. They will be told.",
      "lien_a_transmettre": "A reset link for {email} will be shown once, to pass on by WhatsApp or SMS. Valid for one hour, single use. The person will be told by e-mail.",
      "temporaire": "A password will be generated for {email} and shown once. At their next sign-in the person must choose a new one. They will be told by e-mail."
    },
    "reason": "Reason",
    "reasonHelp": "At least 5 characters. It is written to the log.",
    "cancel": "Cancel",
    "confirm": "Confirm",
    "linkReady": "Link to pass on:",
    "passwordReady": "Temporary password:",
    "shownOnce": "It will not be shown again: copy it now.",
    "copy": "Copy",
    "copied": "Copied",
    "copyFailed": "Copy failed: select the text.",
    "close": "Close",
    "done": {
      "creer_acces": "Access created: the e-mail to choose a password has been sent",
      "lien": "Reset link sent by e-mail",
      "confirmer": "E-mail confirmed: the person can sign in",
      "alreadyConfirmed": "This e-mail was already confirmed"
    }
  }
}
</i18n>
