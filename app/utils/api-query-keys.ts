type QueryParams = object

const products = ["v1", "produits"] as const
const taxonomy = ["v1", "taxonomie"] as const
const orders = ["v1", "commandes"] as const
const quotes = ["v1", "devis"] as const
const customers = ["v1", "clients"] as const
const team = ["v1", "equipe", "membres"] as const
const catalogue = ["v1", "catalogue"] as const
const caisse = ["v1", "caisses"] as const
const banners = ["v1", "vitrine", "administration", "bannieres"] as const
const announcements = ["v1", "vitrine", "administration", "annonces"] as const
const pointsOfSale = ["v1", "vitrine", "administration", "points-vente"] as const
const statistics = ["v1", "statistiques"] as const
const customerSearches = ["v1", "catalogue", "administration", "requetes-clients"] as const
const deliveryIntervals = ["v1", "catalogue", "administration", "delais-livraison"] as const
const assistant = ["v1", "assistant", "administration", "demandes"] as const
const marketplaceOperations = ["v1", "marketplace", "operations"] as const
const marketplaceModeration = ["v1", "marketplace", "moderation"] as const
const marketplaceCategories = ["v1", "marketplace", "categories"] as const
const deliveryFees = ["v1", "marketplace", "livraison", "tarifs"] as const
const agencyRouteFees = ["v1", "marketplace", "livraison", "tarifs-agence"] as const
const localities = ["v1", "marketplace", "localites"] as const
const shopAgents = ["v1", "marketplace", "expeditions", "agents-boutiques"] as const
const verifiedOffers = ["v1", "marketplace", "moderation", "offres-publiees"] as const
const marketplaceAdminOffers = ["v1", "marketplace", "administration", "offres"] as const
const refusedLines = ["v1", "marketplace", "refus-lignes"] as const
const kati = ["v1", "marketplace", "kati"] as const
const orderServices = ["v1", "marketplace", "services-commande"] as const
const installmentPlans = ["v1", "marketplace", "echelonnement"] as const
const siteTexts = ["v1", "contenus"] as const
const marketplaceQuotes = ["v1", "marketplace", "administration", "devis"] as const
const reportedReviews = ["v1", "marketplace", "reputation", "avis", "a-moderer"] as const
const legalClosure = ["v1", "marketplace", "deploiement", "cloture-juridique"] as const
const marketplacePilots = ["v1", "marketplace", "deploiement", "pilotes"] as const
const outboundNotifications = ["v1", "notifications"] as const
const focalPoints = ["v1", "points-focaux"] as const
const paymentGateway = ["v1", "paiements"] as const

export const apiQueryKeys = {
  products: {
    all: products,
    list: (params: QueryParams = {}) => [...products, params] as const,
    detail: (id: number | null | undefined) => [...products, id] as const,
    inventory: (id: number | null | undefined) => [...products, "inventaire", id] as const,
    costs: (id: number | null | undefined) => [...products, "couts", id] as const,
  },
  taxonomy: { all: taxonomy },
  catalogue: {
    all: catalogue,
    state: [...catalogue, "etat"] as const,
    proposals: (params: QueryParams = {}) => [...catalogue, "administration", "propositions", params] as const,
    proposal: (id: number) => [...catalogue, "administration", "propositions", id] as const,
  },
  caisse: {
    all: caisse,
    list: (params: QueryParams = {}) => [...caisse, "liste", params] as const,
    lots: (params: QueryParams = {}) => [...caisse, "lots", params] as const,
    lot: (id: string | null | undefined) => [...caisse, "lots", id] as const,
    encours: [...caisse, "encours"] as const,
    detail: (id: string) => [...caisse, id] as const,
    transactions: (params: QueryParams = {}) => [...caisse, "transactions", params] as const,
    sellerPayouts: (params: QueryParams = {}) => [...caisse, "reversements-vendeurs", params] as const,
    shopLedger: (id: string | null | undefined, params: QueryParams = {}) =>
      [...caisse, "transactions", "boutique", id, "registre", params] as const,
  },
  orders: {
    all: orders,
    list: (params: QueryParams = {}) => [...orders, "equipe", "annuaire", params] as const,
    detail: (reference: string | null | undefined) => [...orders, "detail", reference] as const,
  },
  quotes: {
    all: quotes,
    list: (status?: string) => [...quotes, "liste", ...(status ? [status] : [])] as const,
    detail: (reference: string | null | undefined) => [...quotes, "detail", reference] as const,
  },
  customers: {
    all: customers,
    list: (params: QueryParams = {}) => [...customers, "annuaire", params] as const,
    detail: (id: string | null | undefined) => [...customers, id] as const,
  },
  team: {
    all: team,
    list: (params: QueryParams = {}) => [...team, "annuaire", params] as const,
    detail: (id: string | null | undefined) => [...team, id] as const,
  },
  deliveryIntervals: { all: deliveryIntervals },
  banners: { all: banners },
  announcements: { all: announcements },
  pointsOfSale: { all: pointsOfSale },
  statistics: {
    all: statistics,
    overview: (period?: string) => [...statistics, "apercu", ...(period ? [period] : [])] as const,
  },
  customerSearches: {
    all: customerSearches,
    overview: (days: number) => [...customerSearches, days] as const,
  },
  assistant: {
    all: assistant,
    list: (params: QueryParams = {}) => [...assistant, "liste", params] as const,
    detail: (id: string | null | undefined) => [...assistant, "detail", id] as const,
  },
  marketplaceOperations: {
    all: marketplaceOperations,
    returns: (params: QueryParams = {}) => [...marketplaceOperations, "retours", params] as const,
    returnDetail: (id: string | null | undefined) => [...marketplaceOperations, "retours", id] as const,
    sellers: (params: QueryParams = {}) => [...marketplaceOperations, "vendeurs", params] as const,
    sellerDetail: (id: string | null | undefined) => [...marketplaceOperations, "vendeurs", id] as const,
    withdrawals: (params: QueryParams = {}) => [...marketplaceOperations, "retraits-vendeurs", params] as const,
  },
  marketplaceModeration: {
    all: marketplaceModeration,
    sellers: (params: QueryParams = {}) => [...marketplaceModeration, "vendeurs", params] as const,
    seller: (id: string | null | undefined) => [...marketplaceModeration, "vendeurs", id] as const,
    products: [...marketplaceModeration, "produits"] as const,
    offers: [...marketplaceModeration, "offres"] as const,
    contents: [...marketplaceModeration, "contenus-produits"] as const,
    productChecks: [...marketplaceModeration, "produits-a-controler"] as const,
  },
  reportedReviews: { all: reportedReviews },
  marketplaceQuotes: {
    all: marketplaceQuotes,
    list: (params: QueryParams = {}) => [...marketplaceQuotes, params] as const,
  },
  deliveryFees: {
    all: deliveryFees,
    admin: [...deliveryFees, "administration"] as const,
  },
  agencyRouteFees: {
    all: agencyRouteFees,
    admin: [...agencyRouteFees, "administration"] as const,
  },
  localities: {
    all: localities,
    admin: [...localities, "administration"] as const,
  },
  shopAgents: {
    all: shopAgents,
    list: (filter: string) => [...shopAgents, filter] as const,
  },
  verifiedOffers: {
    all: verifiedOffers,
    list: (params: Record<string, string | undefined>) => [...verifiedOffers, params] as const,
  },
  marketplaceAdminOffers: {
    all: marketplaceAdminOffers,
    list: (params: QueryParams = {}) => [...marketplaceAdminOffers, params] as const,
  },
  orderServices: {
    all: orderServices,
    settings: [...orderServices, "reglages"] as const,
  },
  siteTexts: {
    all: siteTexts,
    rights: [...siteTexts, "droits"] as const,
    settings: [...siteTexts, "reglages"] as const,
    readings: [...siteTexts, "contrat-vendeurs", "lectures"] as const,
    list: (type: string) => [...siteTexts, "liste", type] as const,
    detail: (key: string) => [...siteTexts, "detail", key] as const,
  },
  installmentPlans: {
    all: installmentPlans,
    settings: [...installmentPlans, "parametres"] as const,
    rules: [...installmentPlans, "regles"] as const,
    list: (status: string) => [...installmentPlans, "plans", status] as const,
  },
  kati: {
    all: kati,
    indicators: [...kati, "indicateurs"] as const,
    clients: (search: string) => [...kati, "clients", search] as const,
    client: (id: string | null) => [...kati, "client", id] as const,
    sponsorships: (filter: string) => [...kati, "parrainages", filter] as const,
    policies: [...kati, "politiques"] as const,
    transfers: (filters: object) => [...kati, "transferts", filters] as const,
  },
  refusedLines: {
    all: refusedLines,
    list: (filter: string) => [...refusedLines, filter] as const,
  },
  marketplaceCategories: {
    all: marketplaceCategories,
    admin: [...marketplaceCategories, "administration"] as const,
  },
  legalClosure: {
    all: legalClosure,
    state: [...legalClosure, "etat"] as const,
  },
  marketplacePilots: {
    all: marketplacePilots,
    list: [...marketplacePilots, "liste"] as const,
    references: [...marketplacePilots, "references"] as const,
    measures: (id: string | null | undefined) => [...marketplacePilots, id, "mesures"] as const,
  },
  outboundNotifications: {
    all: outboundNotifications,
    summary: [...outboundNotifications, "synthese"] as const,
    list: (params: QueryParams = {}) => [...outboundNotifications, "liste", params] as const,
  },
  focalPoints: {
    all: focalPoints,
    members: [...focalPoints, "membres"] as const,
    shops: (params: QueryParams = {}) => [...focalPoints, "boutiques", params] as const,
    mine: [...focalPoints, "mes-boutiques"] as const,
    orders: (shopId: string | null, page: number) => [...focalPoints, "commandes", shopId, page] as const,
  },
  paymentGateway: {
    all: paymentGateway,
    certification: [...paymentGateway, "kratospay", "certification"] as const,
    operators: [...paymentGateway, "operators"] as const,
    integrators: [...paymentGateway, "integrators"] as const,
    attempts: (state: string) => [...paymentGateway, "transactions", state] as const,
  },
} as const
