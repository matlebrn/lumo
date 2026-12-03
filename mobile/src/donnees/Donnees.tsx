// Les données de la personne, chargées une fois et partagées par tous les écrans.
// Deux sources : le serveur (son espace Lumo) ou l'exemple (en mémoire, rien n'est enregistré).
import type { Regles } from '@moteur';
import { AppState } from 'react-native';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { coffre } from '@/securite/stockage';
import type { Plan } from '@/droits';
import { calculer, type Calcul } from './calcul';
import { exemple } from './exemple';
import { sb, serveur } from './supabase';
import type { Compte } from '@moteur';
import type { Donnees, Objectif, ObjectifEpargne, Profil, Session, Situation } from './types';
import type { StyleLumi } from '@/lumi/styles';

type Etat = 'demarrage' | 'accueil' | 'pret' | 'erreur';
interface Valeur {
  etat: Etat; erreur: string; exemple: boolean; d: Donnees | null; c: Calcul | null;
  commencer: (choix: { situation: Situation; objectif: Objectif; style: StyleLumi }) => Promise<void>;
  voirExemple: () => Promise<void>;
  quitterExemple: () => Promise<void>;
  recharger: (actualiser?: boolean) => Promise<void>;
  ranger: (cle: string, categorie: string | null) => Promise<void>;
  changerProfil: (patch: Partial<Profil>) => Promise<void>;
  sauverCompte: (c: Partial<Compte>) => Promise<void>;
  supprimerCompte: (id: string) => Promise<void>;
  sauverObjectif: (o: Partial<ObjectifEpargne>) => Promise<void>;
  supprimerObjectif: (id: string) => Promise<void>;
}
const Ctx = createContext<Valeur | null>(null);
export const useDonnees = () => { const v = useContext(Ctx); if (!v) throw new Error('useDonnees hors de DonneesProvider'); return v; };
/** Les données et les calculs, quand ils sont prêts (écrans à onglets uniquement). */
export const usePret = () => { const v = useDonnees(); return { ...v, d: v.d as Donnees, c: v.c as Calcul }; };

const CLE_MODE = 'lumo.mode';
const PROFIL_VIDE: Profil = { prenom: '', coussin: 0, courant_manuel: null, ignores: [], pret: false, situation: null, objectif: null, style_lumi: 'coach', budgets: {} };

async function chargerServeur(): Promise<Donnees> {
  const depuis = new Date(Date.now() - 760 * 864e5).toISOString().slice(0, 10); // tout l'historique gardé (2 ans)
  const [p, c, f, pr, cl, dr, se, ob] = await Promise.all([
    sb.from('profils').select('*').maybeSingle(),
    sb.from('comptes').select('*').order('cree'),
    sb.from('flux').select('*').order('cree'),
    sb.from('projets').select('*').order('ordre').order('cree'),
    sb.from('classements').select('cle,categorie'),
    sb.from('droits').select('plan,valide_jusqu').maybeSingle(),
    sb.from('eb_sessions').select('session_id,bank,status,last_sync,valid_until,error').neq('status', 'REVOKED'),
    sb.from('objectifs').select('id,nom,cible,deja,date_cible,compte_id,ordre').order('ordre').order('cree'),
  ]);
  const err = [p, c, f, pr].find((r) => r.error);
  if (err?.error) throw new Error(err.error.message);
  const operations = [];
  for (let page = 0; page < 20; page++) {
    const r = await sb.from('operations').select('id,date,montant,libelle,compte_id,contrepartie,contrepartie_iban,mcc,statut').gte('date', depuis).order('date', { ascending: false }).range(page * 1000, page * 1000 + 999);
    if (r.error || !r.data.length) break;
    operations.push(...r.data);
    if (r.data.length < 1000) break;
  }
  const droit = dr.data as { plan: Plan; valide_jusqu: string | null } | null;
  const plan: Plan = droit && (!droit.valide_jusqu || new Date(droit.valide_jusqu) > new Date()) ? droit.plan : 'gratuit';
  return {
    profil: { ...PROFIL_VIDE, ...(p.data ?? {}) },
    comptes: c.data ?? [], flux: f.data ?? [], projets: pr.data ?? [], operations,
    classements: Object.fromEntries(((cl.data ?? []) as { cle: string; categorie: string }[]).map((x) => [x.cle, x.categorie])) as Regles,
    plan, sessions: (se.data ?? []) as Session[],
    objectifs: ((ob.data ?? []) as ObjectifEpargne[]).map((o) => ({ ...o, cible: +o.cible, deja: +o.deja })),
  };
}

// Une actualisation quand la personne ouvre Lumo : la banque n'impose pas de limite quand elle est là
const vieille = (d: Donnees) => d.sessions.some((x) => x.status === 'AUTHORIZED' && (!x.last_sync || Date.now() - new Date(x.last_sync).getTime() > 3600e3));

export function DonneesProvider({ children }: { children: ReactNode }) {
  const [etat, setEtat] = useState<Etat>('demarrage');
  const [erreur, setErreur] = useState('');
  const [estExemple, setExemple] = useState(false);
  const [d, setD] = useState<Donnees | null>(null);

  const recharger = useCallback(async (actualiser = false) => {
    try {
      let x = await chargerServeur();
      setD(x); setEtat('pret');
      if (actualiser && vieille(x)) {
        const r = await serveur('bank/u/sync').catch(() => null);
        if (r?.ok) { x = await chargerServeur(); setD(x); }
      }
    } catch (e) { setErreur(e instanceof Error ? e.message : String(e)); setEtat('erreur'); }
  }, []);
  const c = useMemo(() => (d ? calculer(d) : null), [d]);
  // Lumo retient le jour de la paie : le serveur regarde la banque plus tôt et plus souvent ce jour-là
  useEffect(() => {
    const jp = c?.bilan.paie?.jourHabituel;
    if (!d || estExemple || !jp || d.profil.jour_paie === jp) return;
    d.profil.jour_paie = jp;
    sb.auth.getUser().then(({ data }) => data.user && sb.from('profils').upsert({ user_id: data.user.id, jour_paie: jp })).catch(() => {});
  }, [c, d, estExemple]);

  useEffect(() => {
    (async () => {
      if ((await coffre.getItem(CLE_MODE)) === 'exemple') { setExemple(true); setD(exemple()); setEtat('pret'); return; }
      const { data } = await sb.auth.getSession();
      if (data.session) await recharger(true); else setEtat('accueil');
    })();
  }, [recharger]);

  // retour dans l'appli après un moment : on actualise aussi
  useEffect(() => {
    const ab = AppState.addEventListener('change', (e) => { if (e === 'active' && d && !estExemple && vieille(d)) recharger(true); });
    return () => ab.remove();
  }, [d, estExemple, recharger]);

  const commencer: Valeur['commencer'] = async ({ situation, objectif, style }) => {
    setErreur('');
    const { data: s } = await sb.auth.getSession();
    if (!s.session) {
      const { error } = await sb.auth.signInAnonymously();
      if (error) { setErreur(/anonymous.*disabled|not enabled/i.test(error.message) ? 'L’ouverture sans compte n’est pas encore activée sur le serveur de Lumo.' : 'Pas de connexion. Réessaie.'); return; }
    }
    const { data: u } = await sb.auth.getUser();
    const r = await sb.from('profils').upsert({ user_id: u.user!.id, situation, objectif, style_lumi: style, pret: true });
    if (r.error) { setErreur('Enregistrement impossible. Réessaie.'); return; }
    await coffre.removeItem(CLE_MODE); setExemple(false);
    await recharger();
  };

  const voirExemple = async () => { await coffre.setItem(CLE_MODE, 'exemple'); setExemple(true); setD(exemple()); setEtat('pret'); };
  const quitterExemple = async () => {
    await coffre.removeItem(CLE_MODE); setExemple(false); setD(null);
    const { data } = await sb.auth.getSession();
    if (data.session) await recharger(); else setEtat('accueil');
  };

  const ranger: Valeur['ranger'] = async (cle, categorie) => {
    if (!d) return;
    if (!estExemple) {
      const { data: u } = await sb.auth.getUser();
      const r = categorie
        ? await sb.from('classements').upsert({ user_id: u.user!.id, cle, categorie, maj: new Date().toISOString() })
        : await sb.from('classements').delete().eq('cle', cle);
      if (r.error) throw new Error(r.error.message);
    }
    const classements = { ...d.classements };
    if (categorie) classements[cle] = categorie; else delete classements[cle];
    setD({ ...d, classements });
  };

  const changerProfil: Valeur['changerProfil'] = async (patch) => {
    if (!d) return;
    const profil = { ...d.profil, ...patch };
    if (!estExemple) {
      const { data: u } = await sb.auth.getUser();
      const r = await sb.from('profils').upsert({ user_id: u.user!.id, ...patch });
      if (r.error) throw new Error(r.error.message);
    }
    setD({ ...d, profil });
  };

  // id temporaire pour l'exemple (rien n'est enregistré)
  const idLocal = () => `ex-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const userId = async () => { const { data: u } = await sb.auth.getUser(); return u.user!.id; };

  /** Un livret ou un compte saisi à la main : création ou mise à jour. Un compte de la banque ne change que de produit. */
  const sauverCompte: Valeur['sauverCompte'] = async (x) => {
    if (!d) return;
    const avant = x.id ? d.comptes.find((k) => k.id === x.id) : undefined;
    const patch = avant?.source === 'banque' ? { produit: x.produit ?? null } : { ...x, solde: x.solde != null ? +x.solde : undefined, maj: new Date().toISOString() };
    let ligne: Compte;
    if (estExemple) ligne = { ...(avant ?? { id: idLocal(), type: 'epargne', source: 'manuel', inclus: true, solde: 0, nom: '' }), ...patch } as Compte;
    else if (avant) {
      const r = await sb.from('comptes').update(patch).eq('id', avant.id).select('*').single();
      if (r.error) throw new Error(r.error.message); ligne = r.data as Compte;
    } else {
      const r = await sb.from('comptes').insert({ user_id: await userId(), source: 'manuel', type: 'epargne', inclus: true, ...patch }).select('*').single();
      if (r.error) throw new Error(r.error.message); ligne = r.data as Compte;
    }
    setD({ ...d, comptes: avant ? d.comptes.map((k) => (k.id === avant.id ? ligne : k)) : [...d.comptes, ligne] });
  };
  const supprimerCompte: Valeur['supprimerCompte'] = async (id) => {
    if (!d) return;
    if (!estExemple) { const r = await sb.from('comptes').delete().eq('id', id).eq('source', 'manuel'); if (r.error) throw new Error(r.error.message); }
    setD({ ...d, comptes: d.comptes.filter((k) => k.id !== id), objectifs: d.objectifs.map((o) => (o.compte_id === id ? { ...o, compte_id: null } : o)) });
  };
  const sauverObjectif: Valeur['sauverObjectif'] = async (x) => {
    if (!d) return;
    const avant = x.id ? d.objectifs.find((o) => o.id === x.id) : undefined;
    const { id: _id, ...patch } = x;
    let ligne: ObjectifEpargne;
    if (estExemple) ligne = { ...(avant ?? { id: idLocal(), nom: '', cible: 0, deja: 0, date_cible: null, compte_id: null }), ...patch } as ObjectifEpargne;
    else {
      const r = avant
        ? await sb.from('objectifs').update(patch).eq('id', avant.id).select('id,nom,cible,deja,date_cible,compte_id,ordre').single()
        : await sb.from('objectifs').insert({ user_id: await userId(), ordre: d.objectifs.length, ...patch }).select('id,nom,cible,deja,date_cible,compte_id,ordre').single();
      if (r.error) throw new Error(r.error.message);
      ligne = { ...(r.data as ObjectifEpargne), cible: +r.data.cible, deja: +r.data.deja };
    }
    setD({ ...d, objectifs: avant ? d.objectifs.map((o) => (o.id === avant.id ? ligne : o)) : [...d.objectifs, ligne] });
  };
  const supprimerObjectif: Valeur['supprimerObjectif'] = async (id) => {
    if (!d) return;
    if (!estExemple) { const r = await sb.from('objectifs').delete().eq('id', id); if (r.error) throw new Error(r.error.message); }
    setD({ ...d, objectifs: d.objectifs.filter((o) => o.id !== id) });
  };

  return (
    <Ctx.Provider value={{ etat, erreur, exemple: estExemple, d, c, commencer, voirExemple, quitterExemple, recharger, ranger, changerProfil, sauverCompte, supprimerCompte, sauverObjectif, supprimerObjectif }}>
      {children}
    </Ctx.Provider>
  );
}
