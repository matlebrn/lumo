import type { Compte, Flux, Operation, Projet, Regles } from '@moteur';
import type { Plan } from '@/droits';
import type { StyleLumi } from '@/lumi/styles';

export type Situation = 'etudiant' | 'salarie' | 'famille' | 'independant' | 'retraite';
export type Objectif = 'finDeMois' | 'projet' | 'grossir' | 'sortir';

export interface Profil {
  prenom: string; coussin: number; courant_manuel: number | null; ignores: string[]; pret: boolean;
  situation: Situation | null; objectif: Objectif | null; style_lumi: StyleLumi; jour_paie?: number | null; budgets?: Record<string, number>;
}
/** Un accès à une banque (DSP2) : valable environ 180 jours, à renouveler ensuite. */
export interface Session { session_id: string; bank: string; status: string; last_sync: string | null; valid_until: string | null; error: string | null }
/** Un objectif d'épargne : suivi sur un livret (compte_id) ou compté à la main (deja). */
export interface ObjectifEpargne { id: string; nom: string; cible: number; deja: number; date_cible: string | null; compte_id: string | null; ordre?: number }
export interface Donnees {
  profil: Profil; comptes: Compte[]; flux: Flux[]; projets: Projet[]; operations: Operation[]; objectifs: ObjectifEpargne[];
  classements: Regles; plan: Plan; sessions: Session[];
}
