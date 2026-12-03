// Une ligne de dépense : ses opérations depuis la paie, les 3 derniers mois, et son budget.
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { usePret } from '@/donnees/Donnees';
import { lignes } from '@/donnees/lignes';
import { eur, leJour, MOIS_COURT } from '@/i18n';
import { C, F } from '@/theme';
import { Bouton, Carte, Champ, Doux, Ligne, lireNombre, Rail, T, Titre } from '@/ui/base';
import { Feuille } from '@/ui/Feuille';

export default function LigneDepense() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { d, c, changerProfil } = usePret();
  const l = lignes(d, c).lignes.find((x) => x.id === id);
  const [budget, setBudget] = useState(l ? String(l.budget || '') : '');
  const [erreur, setErreur] = useState('');
  if (!l) return <Feuille titre="Dépenses"><Doux>Rien sur cette ligne pour l’instant.</Doux></Feuille>;
  const maxSerie = Math.max(1, ...l.serie.map((x) => x.montant), l.montant);

  const enregistrer = async (v: number | null) => {
    try {
      const budgets = { ...(d.profil.budgets ?? {}) };
      if (v == null) delete budgets[l.id]; else budgets[l.id] = Math.max(0, Math.round(v));
      await changerProfil({ budgets }); router.back();
    } catch { setErreur('Enregistrement impossible. Réessaie.'); }
  };
  const cle = (opId?: string) => c.ops.find((o) => o.id === opId)?.cle;

  return (
    <Feuille titre={l.nom}>
      <Carte>
        <Doux>Depuis ta paie</Doux>
        <T style={{ fontFamily: F.serif, fontSize: 40, lineHeight: 50 }}>{eur(l.montant)}</T>
        {l.budget > 0 && <Doux>{l.montant <= l.budget ? `Il reste ${eur(l.budget - l.montant)} sur ${eur(l.budget)}` : `Dépassé de ${eur(l.montant - l.budget)} (budget ${eur(l.budget)})`}</Doux>}
        {l.serie.length > 0 && (
          <View style={{ marginTop: 16, gap: 10 }}>
            {l.serie.map((x) => (
              <View key={x.mois} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Doux style={{ width: 48, fontSize: 13 }}>{MOIS_COURT[+x.mois.slice(5, 7) - 1]}</Doux>
                <View style={{ flex: 1 }}><Rail part={x.montant / maxSerie} couleur={l.couleur} /></View>
                <Text style={{ color: C.texte, fontFamily: F.sans, fontSize: 13.5, width: 70, textAlign: 'right' }}>{eur(x.montant)}</Text>
              </View>
            ))}
          </View>
        )}
      </Carte>

      <Titre>Ton budget pour cette ligne</Titre>
      <Champ nom="Par mois (de paie à paie)" valeur={budget} onChange={setBudget} nombre suffixe="€" placeholder={String(l.habituel)} />
      {!!erreur && <Text style={{ color: C.moins, fontFamily: F.sans, marginBottom: 10 }}>{erreur}</Text>}
      <Bouton texte="Enregistrer le budget" onPress={() => enregistrer(lireNombre(budget))} />
      {l.budgetChoisi && <View style={{ marginTop: 8 }}><Bouton second texte={`Revenir à l’habitude (${eur(l.habituel)})`} onPress={() => enregistrer(null)} /></View>}

      <Titre>{`Opérations · ${l.ops.length}`}</Titre>
      <Carte style={{ paddingVertical: 4 }}>
        {l.ops.length ? l.ops.map((o, i) => (
          <Ligne key={o.id ?? i} nom={o.libelle || 'Opération'} detail={`${leJour(o.date)}${o.enCours ? ' · en cours' : ''}`} somme={eur(o.montant)}
            onPress={cle(o.id) ? () => router.push({ pathname: '/operation', params: { cle: cle(o.id)!, id: o.id! } }) : undefined} />
        )) : <Doux style={{ textAlign: 'center', paddingVertical: 18 }}>Aucune dépense depuis ta paie.</Doux>}
      </Carte>
      <Doux style={{ fontSize: 12.5, color: C.pale }}>Une opération mal rangée ? Touche-la pour la changer de ligne.</Doux>
    </Feuille>
  );
}
