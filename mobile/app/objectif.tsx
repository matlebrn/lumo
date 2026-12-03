// Créer ou modifier un objectif d'épargne : combien, pour quand, où est l'argent.
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { usePret } from '@/donnees/Donnees';
import { livrets, rythme } from '@/donnees/epargne';
import { eur, MOIS } from '@/i18n';
import { C, F } from '@/theme';
import { Bouton, Carte, Champ, Doux, lireNombre, Puces, T, Titre } from '@/ui/base';
import { Feuille } from '@/ui/Feuille';

type Delai = '3' | '6' | '12' | '24' | '36' | '0';
const DELAIS: [Delai, string][] = [['3', '3 mois'], ['6', '6 mois'], ['12', '1 an'], ['24', '2 ans'], ['36', '3 ans'], ['0', 'Libre']];
const dans = (k: number) => { const a = new Date(); return new Date(a.getFullYear(), a.getMonth() + k, 1); };
const isoMois = (x: Date) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-01`;
const moisEntre = (b: Date) => { const a = new Date(); return (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth(); };
const proche = (k: number): Delai => (['3', '6', '12', '24', '36'] as Delai[]).reduce((m, x) => (Math.abs(+x - k) < Math.abs(+m - k) ? x : m), '12');

function Choix({ actif, texte, onPress }: { actif: boolean; texte: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: actif }}
      style={{ paddingVertical: 8, paddingHorizontal: 12, borderRadius: 999, backgroundColor: actif ? C.or : C.carte2, borderWidth: 1, borderColor: actif ? C.or : C.trait }}>
      <Text style={{ color: actif ? C.surOr : C.texte, fontFamily: F.sansMoyen, fontSize: 13.5 }}>{texte}</Text>
    </Pressable>
  );
}

export default function Objectif() {
  const q = useLocalSearchParams<{ id?: string; nom?: string; cible?: string; mois?: string }>();
  const { d, c, sauverObjectif, supprimerObjectif } = usePret();
  const o = q.id ? d.objectifs.find((x) => x.id === q.id) : undefined;
  const L = livrets(d);
  const [nom, setNom] = useState(o?.nom ?? q.nom ?? '');
  const [cible, setCible] = useState(o ? String(o.cible) : q.cible ?? '');
  const [delai, setDelai] = useState<Delai>(o ? (o.date_cible ? proche(moisEntre(new Date(o.date_cible))) : '0') : ((q.mois as Delai) ?? '12'));
  const [compte, setCompte] = useState<string | null>(o?.compte_id ?? null);
  const [deja, setDeja] = useState(o ? String(o.deja || '') : '');
  const [erreur, setErreur] = useState(''), [occupe, setOccupe] = useState(false);

  const montant = lireNombre(cible) ?? 0;
  const lie = compte ? L.find((x) => x.id === compte) : null;
  const actuel = lie ? +lie.solde : lireNombre(deja) ?? 0;
  const reste = Math.max(0, montant - actuel), r = rythme(c);
  // garder la date d'origine si le délai n'a pas changé
  const date = delai === '0' ? null : o?.date_cible && proche(moisEntre(new Date(o.date_cible))) === delai ? o.date_cible : isoMois(dans(+delai));
  const parMois = date && reste > 0 ? Math.ceil(reste / Math.max(1, moisEntre(new Date(date))) / 5) * 5 : null;

  const enregistrer = async () => {
    if (!nom.trim()) { setErreur('Donne un nom à ton objectif.'); return; }
    if (montant <= 0) { setErreur('Indique le montant à atteindre.'); return; }
    setOccupe(true); setErreur('');
    try {
      await sauverObjectif({ id: o?.id, nom: nom.trim(), cible: montant, date_cible: date, compte_id: compte, deja: lie ? 0 : Math.max(0, lireNombre(deja) ?? 0) });
      router.back();
    } catch { setErreur('Enregistrement impossible. Réessaie.'); setOccupe(false); }
  };
  const supprimer = async () => { setOccupe(true); try { await supprimerObjectif(o!.id); router.back(); } catch { setErreur('Suppression impossible.'); setOccupe(false); } };

  return (
    <Feuille titre={o ? o.nom : 'Nouvel objectif'}>
      <Champ nom="Ton objectif" valeur={nom} onChange={setNom} placeholder="Vacances, voiture, matelas…" />
      <Champ nom="Montant à atteindre" valeur={cible} onChange={setCible} nombre suffixe="€" placeholder="1 500" />
      <Titre>Pour quand ?</Titre>
      <View style={{ gap: 8 }}>
        <Puces choix={DELAIS.slice(0, 3)} valeur={delai} onChange={setDelai} />
        <Puces choix={DELAIS.slice(3)} valeur={delai} onChange={setDelai} />
      </View>

      <Titre>Où est l’argent ?</Titre>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
        <Choix actif={!compte} texte="Je compte moi-même" onPress={() => setCompte(null)} />
        {L.map((x) => <Choix key={x.id} actif={compte === x.id} texte={`${x.nom} · ${eur(+x.solde)}`} onPress={() => setCompte(x.id)} />)}
      </View>
      {!compte && <Champ nom="Déjà mis de côté" valeur={deja} onChange={setDeja} nombre suffixe="€" placeholder="0" />}
      {!L.length && <Doux style={{ fontSize: 12.5, marginTop: -6, marginBottom: 14 }}>Ajoute un livret dans l’onglet Épargne pour que l’objectif suive son montant tout seul.</Doux>}

      {montant > 0 && (
        <Carte style={{ borderColor: 'rgba(217,181,108,0.25)' }}>
          {reste <= 0 ? <T>C’est déjà atteint.</T> : parMois != null ? (
            <>
              <Doux>Pour y être en {MOIS[new Date(date!).getMonth()]} {new Date(date!).getFullYear()}, mets de côté</Doux>
              <T style={{ fontFamily: F.serif, fontSize: 34, lineHeight: 44, color: C.orClair }}>{eur(parMois)} par mois</T>
              {r > 0 && <Doux style={{ fontSize: 13 }}>{parMois <= r ? `Tu mets déjà ${eur(r)} de côté par mois en moyenne : c’est faisable.` : `Tu mets ${eur(r)} de côté par mois en moyenne : il faudra ${eur(parMois - r)} de plus.`}</Doux>}
            </>
          ) : <Doux>{r > 0 ? `À ton rythme (${eur(r)} par mois), tu y es dans ${Math.ceil(reste / r)} mois.` : `Il reste ${eur(reste)} à mettre de côté.`}</Doux>}
        </Carte>
      )}
      {!!erreur && <Text style={{ color: C.moins, fontFamily: F.sans, marginBottom: 10 }}>{erreur}</Text>}
      <Bouton texte={o ? 'Enregistrer' : 'Créer l’objectif'} onPress={enregistrer} desactive={occupe} />
      {o && <View style={{ marginTop: 8 }}><Bouton second texte="Supprimer l’objectif" onPress={supprimer} desactive={occupe} /></View>}
    </Feuille>
  );
}
