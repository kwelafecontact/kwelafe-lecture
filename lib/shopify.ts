// Tout ce qui parle à Shopify : connexion client (Customer Account API) et API Admin.
import { config } from "./config";
import { PASS } from "./studio-prix";

/* ---------- Connexion client (OAuth 2.0 + PKCE) ---------- */

type Decouverte = {
  authorization_endpoint: string;
  token_endpoint: string;
  end_session_endpoint?: string;
};

let cacheDecouverte: Decouverte | null = null;
let cacheGraphqlClient: string | null = null;

export async function decouverte(): Promise<Decouverte> {
  if (cacheDecouverte) return cacheDecouverte;
  // Adresses officielles connues : pas de requête de découverte (Shopify peut la bloquer depuis un serveur)
  if (config.shopId) {
    const b = `https://shopify.com/authentication/${config.shopId}`;
    cacheDecouverte = { authorization_endpoint: `${b}/oauth/authorize`, token_endpoint: `${b}/oauth/token`, end_session_endpoint: `${b}/logout` };
    return cacheDecouverte;
  }
  const r = await fetch(`${config.shopUrl}/.well-known/openid-configuration`, { cache: "no-store" });
  if (!r.ok) throw new Error("Impossible de joindre la connexion Shopify (openid-configuration).");
  cacheDecouverte = (await r.json()) as Decouverte;
  return cacheDecouverte;
}

async function urlGraphqlClient(): Promise<string> {
  if (cacheGraphqlClient) return cacheGraphqlClient;
  if (config.shopId) {
    cacheGraphqlClient = `https://shopify.com/${config.shopId}/account/customer/api/${config.apiVersion}/graphql`;
    return cacheGraphqlClient;
  }
  const r = await fetch(`${config.shopUrl}/.well-known/customer-account-api`, { cache: "no-store" });
  if (!r.ok) throw new Error("Impossible de joindre la Customer Account API.");
  const j = (await r.json()) as { graphql_api: string };
  cacheGraphqlClient = j.graphql_api;
  return cacheGraphqlClient;
}

function base64url(octets: Uint8Array) {
  return Buffer.from(octets).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function aleatoire(n = 32) {
  const t = new Uint8Array(n);
  crypto.getRandomValues(t);
  return base64url(t);
}

export async function defiPkce(verifier: string) {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return base64url(new Uint8Array(h));
}

export const urlRetour = () => `${config.appUrl}/auth/callback`;

export async function echangerCode(code: string, verifier: string) {
  const d = await decouverte();
  const corps = new URLSearchParams({
    grant_type: "authorization_code",
    client_id: config.caClientId,
    redirect_uri: urlRetour(),
    code,
    code_verifier: verifier,
  });
  const entetes: Record<string, string> = { "Content-Type": "application/x-www-form-urlencoded" };
  if (config.caClientSecret) {
    entetes.Authorization =
      "Basic " + Buffer.from(`${config.caClientId}:${config.caClientSecret}`).toString("base64");
  }
  const r = await fetch(d.token_endpoint, { method: "POST", headers: { ...entetes, "User-Agent": "KwelafeLecture/1.0", Origin: config.appUrl }, body: corps });
  if (!r.ok) throw new Error("Échange du code Shopify refusé : " + (await r.text()));
  return (await r.json()) as { access_token: string; refresh_token?: string; id_token?: string };
}

export async function profilClient(accessToken: string) {
  const url = await urlGraphqlClient();
  const r = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: accessToken },
    body: JSON.stringify({
      query: "{ customer { id firstName emailAddress { emailAddress } } }",
    }),
  });
  const j = await r.json();
  const c = j?.data?.customer;
  if (!c?.id) throw new Error("Profil client introuvable.");
  return { id: c.id as string, prenom: (c.firstName as string) || "", email: c.emailAddress?.emailAddress as string };
}

export async function renouvelerJeton(refreshToken: string) {
  const d = await decouverte();
  const entetes: Record<string, string> = { "Content-Type": "application/x-www-form-urlencoded" };
  if (config.caClientSecret) {
    entetes.Authorization = "Basic " + Buffer.from(`${config.caClientId}:${config.caClientSecret}`).toString("base64");
  }
  const r = await fetch(d.token_endpoint, {
    method: "POST",
    headers: { ...entetes, "User-Agent": "KwelafeLecture/1.0", Origin: config.appUrl },
    body: new URLSearchParams({ grant_type: "refresh_token", client_id: config.caClientId, refresh_token: refreshToken }),
  });
  if (!r.ok) throw new Error("Renouvellement refusé : " + (await r.text()));
  return (await r.json()) as { access_token: string; refresh_token?: string };
}

export type DroitsClient = {
  id: string;
  email: string;
  prenom: string;
  achats: string[];
  abonne: boolean;
  /** Abonnement Kwélafé Studio actif (contrat dont le produit contient le mot Studio). */
  studio?: boolean;
  cadeaux: { commande: string; sku: string; quantite: number }[];
  /** Commandes qui contiennent le Pass Studio. */
  pass: { commande: string; skus: string[]; etat: "payee" | "retiree" }[];
};

/** La requête du compte client. `lastPaymentStatus` n'est pas servi par toutes les versions
 *  de l'API : on le demande, et on repart sans lui si Shopify le refuse. */
const requeteClient = (avecPaiement: boolean, avecLignes = true) => `{
  customer {
    id firstName emailAddress { emailAddress }
    subscriptionContracts(first: 20) { nodes { status${avecPaiement ? " lastPaymentStatus" : ""}${avecLignes ? " lines(first: 5) { nodes { name } }" : ""} } }
    orders(first: 100, sortKey: PROCESSED_AT, reverse: true) {
      nodes { id cancelledAt financialStatus lineItems(first: 50) { nodes { productId sku quantity } } }
    }
  }
}`;

/** Lit, avec le jeton du client lui-même, ses commandes payées et ses abonnements. */
export async function droitsDepuisCompteClient(accessToken: string): Promise<DroitsClient> {
  const url = await urlGraphqlClient();
  const demander = async (avecPaiement: boolean, avecLignes = true) => {
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: accessToken, "User-Agent": "KwelafeLecture/1.0", Origin: config.appUrl },
      body: JSON.stringify({ query: requeteClient(avecPaiement, avecLignes) }),
    });
    return r.json();
  };
  let j = await demander(true);
  if (!j?.data?.customer?.id) j = await demander(false); // repli si le champ de paiement est refusé
  if (!j?.data?.customer?.id) j = await demander(false, false); // repli si les lignes du contrat sont refusées (Studio non détecté)
  const c = j?.data?.customer;
  if (!c?.id) throw new Error("Lecture du compte client impossible : " + JSON.stringify(j?.errors || j));
  const achats = new Set<string>();
  const cadeaux: DroitsClient["cadeaux"] = [];
  const pass: DroitsClient["pass"] = [];
  for (const o of c.orders?.nodes || []) {
    // Filet de sécurité si le webhook n'est pas passé. Remboursement partiel : c'est le webhook qui sait quelle ligne.
    const skus = (o.lineItems?.nodes || []).map((l: { sku?: string }) => l.sku || "").filter((s: string) => s === PASS.sku);
    if (skus.length) {
      if (o.cancelledAt || o.financialStatus === "REFUNDED") pass.push({ commande: o.id, skus, etat: "retiree" });
      else if (o.financialStatus === "PAID") pass.push({ commande: o.id, skus, etat: "payee" });
    }
    if (o.cancelledAt || !["PAID", "PARTIALLY_REFUNDED"].includes(o.financialStatus)) continue;
    for (const l of o.lineItems?.nodes || []) {
      if (l.productId) achats.add(l.productId);
      if (l.sku && l.sku.startsWith("KW-BIB-CADEAU-")) cadeaux.push({ commande: o.id, sku: l.sku, quantite: l.quantity || 1 });
    }
  }
  // Un contrat reste « actif » pendant que Shopify retente un paiement refusé (8 essais, environ
  // une semaine). On ferme l'accès dès le premier échec, sans attendre la fin des relances.
  const actifs = (c.subscriptionContracts?.nodes || []).filter(
    (s: { status?: string; lastPaymentStatus?: string | null }) => s.status === "ACTIVE" && s.lastPaymentStatus !== "FAILED"
  );
  // Un contrat dont le produit s'appelle « Studio » ouvre Kwélafé Studio, pas la bibliothèque.
  const estStudio = (s: { lines?: { nodes?: { name?: string }[] } }) =>
    (s.lines?.nodes || []).some((l) => (l.name || "").toLowerCase().includes(config.studioMot));
  const abonne = actifs.some((s: any) => !estStudio(s));
  const studio = actifs.some((s: any) => estStudio(s));
  return { id: c.id, email: c.emailAddress?.emailAddress, prenom: c.firstName || "", achats: [...achats], abonne, studio, cadeaux, pass };
}

/* ---------- API Admin (facultative) ---------- */

let jetonAdmin: { valeur: string; expire: number } | null = null;

async function obtenirJetonAdmin(): Promise<string> {
  if (config.adminToken) return config.adminToken;
  if (jetonAdmin && jetonAdmin.expire > Date.now() + 60_000) return jetonAdmin.valeur;
  if (!config.adminClientId || !config.adminClientSecret) {
    throw new Error("API Admin Shopify non configurée.");
  }
  // Applications du Dev Dashboard : jeton par « client credentials » (valable environ 24 h).
  const r = await fetch(`https://${config.storeDomain}/admin/oauth/access_token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: config.adminClientId,
      client_secret: config.adminClientSecret,
    }),
  });
  if (!r.ok) throw new Error("Jeton Admin refusé : " + (await r.text()));
  const j = (await r.json()) as { access_token: string; expires_in?: number };
  jetonAdmin = { valeur: j.access_token, expire: Date.now() + (j.expires_in || 3600) * 1000 };
  return jetonAdmin.valeur;
}

export function adminConfigure() {
  return Boolean(config.storeDomain && (config.adminToken || (config.adminClientId && config.adminClientSecret)));
}

export async function adminGraphql<T = any>(query: string, variables?: Record<string, unknown>): Promise<T> {
  const jeton = await obtenirJetonAdmin();
  const r = await fetch(`https://${config.storeDomain}/admin/api/${config.apiVersion}/graphql.json`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Shopify-Access-Token": jeton },
    body: JSON.stringify({ query, variables }),
    cache: "no-store",
  });
  const j = await r.json();
  if (j.errors) throw new Error("Erreur API Admin : " + JSON.stringify(j.errors));
  return j.data as T;
}

/** Calcule ce à quoi un client a droit : produits achetés + abonnement actif. */
export async function droitsDepuisShopify(customerId: string) {
  const data = await adminGraphql<any>(
    `query Droits($id: ID!) {
      customer(id: $id) {
        tags
        subscriptionContracts(first: 20) { nodes { status lines(first: 5) { nodes { title } } } }
        orders(first: 100, sortKey: CREATED_AT, reverse: true) {
          nodes {
            id name cancelledAt displayFinancialStatus
            lineItems(first: 50) { nodes { sku product { id } } }
          }
        }
      }
    }`,
    { id: customerId }
  );
  const c = data?.customer;
  const achats = new Set<string>();
  for (const o of c?.orders?.nodes || []) {
    const payee = ["PAID", "PARTIALLY_REFUNDED"].includes(o.displayFinancialStatus);
    if (!payee || o.cancelledAt) continue;
    for (const l of o.lineItems.nodes) if (l.product?.id) achats.add(l.product.id);
  }
  const tags: string[] = (c?.tags || []).map((t: string) => t.toLowerCase());
  const actifs = (c?.subscriptionContracts?.nodes || []).filter((s: any) => s.status === "ACTIVE");
  const estStudio = (s: any) => (s.lines?.nodes || []).some((l: any) => (l.title || "").toLowerCase().includes(config.studioMot));
  const abonne = actifs.some((s: any) => !estStudio(s)) || (actifs.length === 0 && tags.some((t) => config.abonneTags.includes(t)));
  const studio = actifs.some(estStudio);
  return { achats: [...achats], abonne, studio };
}
