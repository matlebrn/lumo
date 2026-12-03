// Lumo · deux ambiances, un même or : sombre (noir profond) et clair (ivoire lumineux).
// C est mis à jour en place quand l'ambiance change ; les feuilles de style s'abonnent avec surTheme().
export type Ambiance = 'sombre' | 'clair';

const SOMBRE = {
  fond: '#09090A', feuille: '#0E0D10', carte: '#131215', carte2: '#1A191D', trait: 'rgba(255,255,255,0.07)',
  texte: '#F3EFE6', doux: '#A39E93', pale: '#6F6B63',
  or: '#D9B56C', orClair: '#F6E3B0', orFonce: '#9C7A3C', surOr: '#1A1408', orTexte: '#E7C783',
  // dégradé des boutons et des barres : de la lumière vers l'ombre
  orHaut: '#F6DFA3', orBas: '#B8913F',
  orVoile: 'rgba(217,181,108,0.11)', orBord: 'rgba(217,181,108,0.26)', lueur: 'rgba(217,181,108,0.20)',
  barre: 'rgba(9,9,10,0.94)', neutre: '#55514a', grille: 'rgba(255,255,255,0.08)', survol: 'rgba(255,255,255,0.04)',
  interrupteur: '#34322e', pouce: '#c9c5bc', ombre: '#000000', ombreForce: 0.5,
  plus: '#8FCFA8', moins: '#E79382', alerte: '#E9B872',
  besoin: '#B08734', envie: '#5E83D1', epargne: '#2E9D6B', sorties: '#77716A',
};
const CLAIR: typeof SOMBRE = {
  fond: '#F7F3EA', feuille: '#FBF8F2', carte: '#FFFFFF', carte2: '#F3EEE3', trait: 'rgba(70,52,20,0.10)',
  texte: '#1C1812', doux: '#6B6355', pale: '#9A9081',
  or: '#C49A45', orClair: '#8A6420', orFonce: '#7A5A22', surOr: '#21180A', orTexte: '#9A7326',
  orHaut: '#F2D48C', orBas: '#C2963F',
  orVoile: 'rgba(196,154,69,0.12)', orBord: 'rgba(176,135,52,0.30)', lueur: 'rgba(232,192,104,0.32)',
  barre: 'rgba(251,248,242,0.95)', neutre: '#CFC6B6', grille: 'rgba(60,45,20,0.10)', survol: 'rgba(60,45,20,0.05)',
  interrupteur: '#DCD4C6', pouce: '#FFFFFF', ombre: '#8A6A2A', ombreForce: 0.12,
  plus: '#2E8B57', moins: '#C4553E', alerte: '#B7791F',
  besoin: '#B08734', envie: '#4F74C4', epargne: '#2E9D6B', sorties: '#A49C90',
};

export const C = { ...SOMBRE };
export let ambiance: Ambiance = 'sombre';

const abonnes = new Set<() => void>();
/** Une feuille de style qui dépend des couleurs : recalculée à chaque changement d'ambiance. */
export function surTheme(maj: () => void) { abonnes.add(maj); maj(); }
export function appliquerAmbiance(a: Ambiance) {
  if (a === ambiance) return;
  ambiance = a; Object.assign(C, a === 'clair' ? CLAIR : SOMBRE);
  abonnes.forEach((f) => f());
}

export const ton = {
  get bon() { return C.plus; }, get alerte() { return C.alerte; }, get rouge() { return C.moins; },
};

export const F = {
  serif: 'InstrumentSerif_400Regular',
  sans: 'Geist_400Regular',
  sansMoyen: 'Geist_500Medium',
  sansGras: 'Geist_600SemiBold',
} as const;

export const E = { xs: 4, s: 8, m: 12, l: 16, xl: 20, xxl: 28 } as const;
export const R = { carte: 20, champ: 14, puce: 999 } as const;
