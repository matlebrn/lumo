// Livrets, placements et objectifs d'épargne : plafonds, progression, ce qu'il faut mettre chaque mois.
import type { Compte } from '@moteur';
import type { Calcul } from './calcul';
import type { Donnees, ObjectifEpargne } from './types';

/** Les produits d'épargne courants en France, avec leur plafond de versement quand il y en a un. */
export const PRODUITS = [
  { id: 'livret_a', nom: 'Livret A', plafond: 22950, type: 'epargne' },
  { id: 'ldds', nom: 'LDDS', plafond: 12000, type: 'epargne' },
  { id: 'lep', nom: 'LEP', plafond: 10000, type: 'epargne' },
  { id: 'pel', nom: 'PEL', plafond: 61200, type: 'epargne' },
  { id: 'cel', nom: 'CEL', plafond: 15300, type: 'epargne' },
  { id: 'livret_jeune', nom: 'Livret Jeune', plafond: 1600, type: 'epargne' },
  { id: 'livret', nom: 'Autre livret', plafond: null, type: 'epargne' },
  { id: 'assurance_vie', nom: 'Assurance vie', plafond: null, type: 'placement' },
  { id: 'pea', nom: 'PEA', plafond: 150000, type: 'placement' },
  { id: 'autre', nom: 'Autre placement', plafond: null, type: 'placement' },
] as const;
export type IdProduit = (typeof PRODUITS)[number]['id'];
export const produit = (id?: string | null) => PRODUITS.find((p) => p.id === id) ?? null;

/** Reconnaît le produit d'un compte d'après son nom quand il n'a pas été choisi. */
export function produitDe(c: Compte) {
  if (c.produit) return produit(c.produit);
  const n = c.nom.toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  if (/LIVRET A\b|\bLA\b/.test(n)) return produit('livret_a');
  if (/\bLDDS?\b|DEVELOPPEMENT DURABLE/.test(n)) return produit('ldds');
  if (/\bLEP\b/.test(n)) return produit('lep');
  if (/\bPEL\b/.test(n)) return produit('pel');
  if (/\bCEL\b/.test(n)) return produit('cel');
  if (/JEUNE/.test(n)) return produit('livret_jeune');
  if (/\bPEA\b/.test(n)) return produit('pea');
  if (/ASSURANCE.?VIE/.test(n)) return produit('assurance_vie');
  return c.type === 'placement' ? produit('autre') : produit('livret');
}

export const livrets = (d: Donnees) => d.comptes.filter((c) => c.type === 'epargne' || c.type === 'placement');

/** Ce que la personne met de côté en moyenne par mois (3 derniers mois complets). */
export function rythme(c: Calcul) {
  const m = (c.bilan.mois ?? []).filter((x) => !x.enCours).slice(-3);
  return m.length ? Math.round(m.reduce((s, x) => s + x.misDeCote, 0) / m.length) : 0;
}

const moisEntre = (a: Date, b: Date) => (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth();

/** Où en est un objectif : montant atteint, reste, effort par mois, date d'arrivée. */
export function avancement(o: ObjectifEpargne, d: Donnees, rythmeMois: number, auj = new Date()) {
  const compte = o.compte_id ? d.comptes.find((c) => c.id === o.compte_id) : null;
  const actuel = Math.max(0, compte ? +compte.solde : o.deja);
  const part = Math.min(1, actuel / o.cible), reste = Math.max(0, o.cible - actuel);
  const atteint = reste <= 0;
  let parMois: number | null = null, moisRestants: number | null = null;
  if (!atteint && o.date_cible) {
    moisRestants = Math.max(1, moisEntre(auj, new Date(o.date_cible)));
    parMois = Math.ceil(reste / moisRestants / 5) * 5;
  } else if (!atteint && rythmeMois > 0) {
    moisRestants = Math.ceil(reste / rythmeMois);
  }
  const arrivee = moisRestants != null ? new Date(auj.getFullYear(), auj.getMonth() + moisRestants, 1) : null;
  return { compte, actuel, part, reste, atteint, parMois, moisRestants, arrivee };
}

/** Des idées d'objectif à créer en un geste. */
export function modeles(c: Calcul) {
  const dep = Math.round((c.bilan.depenses ?? 0) / 100) * 100;
  return [
    { nom: 'Matelas de sécurité', cible: Math.max(1000, dep * 3), mois: 12 },
    { nom: 'Vacances', cible: 1500, mois: 6 },
    { nom: 'Voiture', cible: 5000, mois: 24 },
    { nom: 'Apport maison', cible: 20000, mois: 36 },
    { nom: 'Cadeaux de Noël', cible: 400, mois: 3 },
  ];
}
