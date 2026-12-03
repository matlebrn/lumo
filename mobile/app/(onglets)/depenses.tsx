// Dépenses : chaque ligne (logement, chauffage, courses, voiture, plaisir…) depuis la paie, face à son budget.
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { usePret } from '@/donnees/Donnees';
import { lignes } from '@/donnees/lignes';
import { eur, leJour } from '@/i18n';
import { BoutonLumi } from '@/lumi/BoutonLumi';
import { C, F } from '@/theme';
import { Avis, Bouton, Carte, Doux, Ecran, Gros, Rail, T, Titre } from '@/ui/base';
import { Icone } from '@/ui/Icone';

export default function Depenses() {
  const { d, c } = usePret();
  const s = c.suivi;
  if (!s.avecBanque) return (
    <Ecran titre="Dépenses">
      <Carte>
        <T style={{ fontFamily: F.sansGras }}>Connecte ta banque</T>
        <Doux style={{ marginTop: 4, marginBottom: 14 }}>Lumo range chaque dépense dans sa ligne : logement, chauffage, courses, voiture, plaisir…</Doux>
        <Bouton texte="Connecter ma banque" onPress={() => router.push('/banque')} />
      </Carte>
    </Ecran>
  );
  const { lignes: L, total, totalBudget } = lignes(d, c);
  const temps = s.ecoules / s.duree, partBudget = totalBudget ? total / totalBudget : 0;
  const enAvance = totalBudget > 0 && partBudget > temps + 0.1;
  const depasses = L.filter((l) => l.depasse);
  return (
    <Ecran titre="Dépenses" sous={`Du ${leJour(s.debut)} au ${leJour(s.fin)}`}>
      <Carte eclat>
        <Doux>Dépensé depuis ta paie</Doux>
        <Gros>{eur(total)}</Gros>
        {totalBudget > 0 && <Doux>sur un budget de {eur(totalBudget)} · {total <= totalBudget ? `il reste ${eur(totalBudget - total)}` : `dépassé de ${eur(total - totalBudget)}`}</Doux>}
        <View style={{ marginTop: 14 }}><Rail part={partBudget} couleur={partBudget > 1 ? C.moins : enAvance ? C.alerte : C.or} repere={temps} /></View>
        <Doux style={{ fontSize: 12.5, marginTop: 8, color: C.pale }}>Le trait marque où tu en es du mois : {Math.round(temps * 100)} % écoulé, {s.joursRestants} jour{s.joursRestants > 1 ? 's' : ''} avant la paie.</Doux>
      </Carte>
      {depasses.length > 0 && <Avis ton="alerte">{depasses.length === 1 ? `${depasses[0].nom} : budget dépassé de ${eur(depasses[0].montant - depasses[0].budget)}.` : `${depasses.length} lignes ont dépassé leur budget : ${depasses.map((l) => l.nom.toLowerCase()).join(', ')}.`}</Avis>}

      <Titre action={<BoutonLumi question="Sur quelle ligne de dépense je peux économiser le plus facilement ?" texte="Où économiser ?" />}>Tes lignes</Titre>
      {L.map((l) => {
        const reste = l.budget - l.montant;
        return (
          <Pressable key={l.id} onPress={() => router.push({ pathname: '/ligne', params: { id: l.id } })} accessibilityRole="button">
            <Carte style={{ paddingVertical: 14 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: l.couleur }} />
                <T style={{ flex: 1, fontFamily: F.sansMoyen }} nb={1}>{l.nom}</T>
                <T style={{ fontFamily: F.sansGras, fontVariant: ['tabular-nums'] }}>{eur(l.montant)}{l.budget > 0 ? <Text style={{ color: C.pale, fontFamily: F.sans, fontSize: 13 }}>{` / ${eur(l.budget)}`}</Text> : null}</T>
                <Icone nom="suite" taille={16} couleur={C.pale} />
              </View>
              <View style={{ marginTop: 10 }}><Rail part={l.budget ? l.montant / l.budget : 0} couleur={l.depasse ? C.moins : l.budget && l.montant / l.budget > temps + 0.15 ? C.alerte : l.couleur} repere={l.budget ? temps : undefined} /></View>
              <Doux style={{ fontSize: 12.5, marginTop: 6 }}>
                {l.budget <= 0 ? `${l.ops.length} opération${l.ops.length > 1 ? 's' : ''} · pas de budget` : reste >= 0 ? `Il reste ${eur(reste)}` : `Dépassé de ${eur(-reste)}`}
                {l.habituel > 0 ? ` · d’habitude ${eur(l.habituel)}` : ''}
              </Doux>
            </Carte>
          </Pressable>
        );
      })}
      <Doux style={{ fontSize: 12.5, color: C.pale, marginHorizontal: 4 }}>Touche une ligne pour voir ses opérations et changer son budget. Par défaut, le budget est ce que tu dépenses d’habitude.</Doux>
    </Ecran>
  );
}
