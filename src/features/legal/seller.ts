/* =====================================================================
   QUI VEND TUNEAWAY+. Obligatoire dès qu'un vrai paiement existe (LCEN art. 6, code de la consommation L111-1, L221-5, L612-1) :
   un professionnel ne peut pas rester anonyme. À remplir par Tao quand la micro-entreprise existe ; rien n'est inventé ici.
   tests/legal.test.ts refuse APPLE_READY = true tant que SELLER est vide.
   ===================================================================== */
export interface Seller { /** « Prénom Nom, entrepreneur individuel (EI) » */ name: string; address: string; siret: string; phone: string; /** médiateur de la consommation choisi : nom, adresse, site */ mediator: string }
export const SELLER: Seller | null = null;
