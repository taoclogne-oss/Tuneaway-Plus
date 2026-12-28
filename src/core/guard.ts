/* Ce qu'on a le droit de porter (logo, couleur, platine, matière, disque). Sans Tuneaway+ branché, tout est permis.
   La règle est posée par features/plus/plus.ts. Elle s'applique À LA LECTURE : le choix rangé n'est jamais effacé, mais une apparence réservée ne s'affiche pas sans le droit,
   même si elle arrive par un lien « ?logo= », une sauvegarde importée, le compte, ou un abonnement fini. */
export type Worn = "logo" | "accent" | "deck" | "mat" | "vinyl";
let rule: (t: Worn, id: string) => boolean = () => true;
export const setGuard = (f: typeof rule) => { rule = f; };
export const permitted = (t: Worn, id: string) => rule(t, id);
