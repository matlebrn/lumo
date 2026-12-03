// Les lignes de dépense de l'onglet Dépenses : chaque ligne regroupe une ou plusieurs catégories du moteur.
import type { Calcul } from './calcul';
import type { Donnees } from './types';

export const LIGNES = [
  { id: 'logement', nom: 'Logement', cats: ['logement'], couleur: '#B08734' },
  { id: 'energie', nom: 'Chauffage et énergie', cats: ['energie'], couleur: '#E9B872' },
  { id: 'courses', nom: 'Courses', cats: ['courses'], couleur: '#8FCFA8' },
  { id: 'voiture', nom: 'Voiture et transports', cats: ['carburant', 'transport'], couleur: '#6FA8DC' },
  { id: 'factures', nom: 'Assurances, santé, téléphone', cats: ['assurances', 'sante', 'telecom'], couleur: '#9C8ADE' },
  { id: 'abonnements', nom: 'Abonnements', cats: ['abonnements'], couleur: '#5E83D1' },
  { id: 'plaisir', nom: 'Dépenses plaisir', cats: ['sorties', 'enligne', 'vetements', 'maison', 'retraits'], couleur: '#E79382' },
  { id: 'proches', nom: 'Virements à des proches', cats: ['proches'], couleur: '#C9A0C9' },
  { id: 'banque', nom: 'Banque, impôts, crédits', cats: ['frais', 'impots', 'credits'], couleur: '#77716A' },
  { id: 'autres', nom: 'Autres', cats: ['autres'], couleur: '#55514A' },
] as const;
export type IdLigne = (typeof LIGNES)[number]['id'];
export const ligneDe = (cat: string) => LIGNES.find((l) => (l.cats as readonly string[]).includes(cat)) ?? LIGNES[LIGNES.length - 1];

const arrondi = (v: number) => (v <= 0 ? 0 : Math.max(10, Math.round(v / 10) * 10));

/** Chaque ligne sur la période en cours (depuis la paie) : dépensé, habituel, budget, opérations. */
export function lignes(d: Donnees, c: Calcul) {
  const s = c.suivi, budgets = d.profil.budgets ?? {};
  const mois = (c.bilan.mois ?? []).filter((m) => !m.enCours).slice(-3);
  const L = LIGNES.map((l) => {
    const cats = s.categories.filter((x) => (l.cats as readonly string[]).includes(x.id));
    const montant = cats.reduce((t, x) => t + x.montant, 0);
    const habituel = cats.reduce((t, x) => t + (x.habituel ?? 0), 0);
    const serie = mois.map((m) => ({ mois: m.mois, montant: Math.round(l.cats.reduce((t, k) => t + (m.cats[k] ?? 0), 0)) }));
    const choisi = budgets[l.id];
    const budget = choisi != null ? choisi : arrondi(habituel);
    const ops = s.operations.filter((o) => o.montant < 0 && (l.cats as readonly string[]).includes(o.categorie));
    return { ...l, montant: Math.round(montant), habituel: Math.round(habituel), budget, budgetChoisi: choisi != null, serie, ops, depasse: budget > 0 && montant > budget };
  }).filter((l) => l.montant > 0 || l.budget > 0 || l.habituel > 0);
  const total = L.reduce((t, l) => t + l.montant, 0), totalBudget = L.reduce((t, l) => t + l.budget, 0);
  return { lignes: L.sort((a, b) => Math.max(b.montant, b.budget) - Math.max(a.montant, a.budget)), total, totalBudget };
}
