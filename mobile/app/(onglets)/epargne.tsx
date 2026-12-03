// Épargne : tous les livrets avec leur barre de progression, puis les objectifs.
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { usePret } from '@/donnees/Donnees';
import { avancement, livrets, modeles, produitDe, rythme } from '@/donnees/epargne';
import { eur, leJour, MOIS } from '@/i18n';
import { BoutonLumi } from '@/lumi/BoutonLumi';
import { C, F } from '@/theme';
import { Bouton, Carte, Doux, Ecran, Gros, Rail, T, Titre } from '@/ui/base';
import { Icone } from '@/ui/Icone';

const moisAn = (x: Date) => `${MOIS[x.getMonth()]} ${x.getFullYear()}`;

function Ajouter({ texte, onPress }: { texte: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <Icone nom="ajouter" taille={15} couleur={C.or} /><Text style={{ color: C.or, fontFamily: F.sansMoyen, fontSize: 13 }}>{texte}</Text>
    </Pressable>
  );
}

export default function Epargne() {
  const { d, c, sauverObjectif } = usePret();
  const [occupe, setOccupe] = useState('');
  const L = livrets(d), r = rythme(c);
  const total = L.reduce((s, x) => s + +x.solde, 0);
  const lies = new Map(d.objectifs.filter((o) => o.compte_id).map((o) => [o.compte_id!, o]));

  const verser = async (id: string, deja: number, v: number) => {
    setOccupe(id);
    try { await sauverObjectif({ id, deja: Math.max(0, deja + v) }); } finally { setOccupe(''); }
  };

  return (
    <Ecran titre="Épargne">
      <Carte>
        <Doux>Ton épargne</Doux>
        <Gros>{eur(total)}</Gros>
        <View style={{ flexDirection: 'row', marginTop: 10 }}>
          <View style={{ flex: 1 }}><Doux style={{ fontSize: 12 }}>Mis de côté ce mois</Doux><T style={{ fontFamily: F.sansGras, color: C.or }}>{eur(c.suivi.misDeCote)}</T></View>
          <View style={{ flex: 1 }}><Doux style={{ fontSize: 12 }}>En moyenne</Doux><T style={{ fontFamily: F.sansGras }}>{eur(r)} / mois</T></View>
        </View>
      </Carte>

      <Titre action={<Ajouter texte="Ajouter" onPress={() => router.push('/livret')} />}>Tes livrets</Titre>
      {!L.length && (
        <Carte>
          <T style={{ fontFamily: F.sansGras }}>Ajoute tes livrets</T>
          <Doux style={{ marginTop: 4, marginBottom: 14 }}>Ta banque ne partage que tes comptes courants avec Lumo. Ajoute tes livrets à la main : 10 secondes chacun, et tu mets le montant à jour d’un geste.</Doux>
          <Bouton texte="Ajouter un livret" onPress={() => router.push('/livret')} />
        </Carte>
      )}
      {L.map((x) => {
        const p = produitDe(x), o = lies.get(x.id), solde = +x.solde;
        const cible = o?.cible ?? p?.plafond ?? null;
        return (
          <Pressable key={x.id} onPress={() => router.push({ pathname: '/livret', params: { id: x.id } })} accessibilityRole="button">
            <Carte style={{ paddingVertical: 14 }}>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <T style={{ fontFamily: F.sansMoyen }} nb={1}>{x.nom}</T>
                  <Doux style={{ fontSize: 12.5 }}>{x.source === 'banque' ? (x.banque ?? 'Banque') : `${x.banque ? `${x.banque} · ` : ''}mis à jour le ${leJour(String(x.maj ?? new Date().toISOString()).slice(0, 10))}`}</Doux>
                </View>
                <T style={{ fontFamily: F.serif, fontSize: 26, lineHeight: 32 }}>{eur(solde)}</T>
              </View>
              {cible ? (
                <>
                  <View style={{ marginTop: 10 }}><Rail part={solde / cible} couleur={solde >= cible ? C.plus : C.or} /></View>
                  <Doux style={{ fontSize: 12.5, marginTop: 6 }}>{o ? `Objectif « ${o.nom} » : ${Math.min(100, Math.round((solde / cible) * 100))} % de ${eur(cible)}` : `${Math.min(100, Math.round((solde / cible) * 100))} % du plafond (${eur(cible)})`}</Doux>
                </>
              ) : null}
            </Carte>
          </Pressable>
        );
      })}

      <Titre action={<Ajouter texte="Nouvel objectif" onPress={() => router.push('/objectif')} />}>Tes objectifs</Titre>
      {!d.objectifs.length && (
        <Carte>
          <T style={{ fontFamily: F.sansGras }}>Fixe-toi un objectif</T>
          <Doux style={{ marginTop: 4, marginBottom: 12 }}>Lumo te dit combien mettre chaque mois et quand tu y seras. Un geste pour commencer :</Doux>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {modeles(c).map((m) => (
              <Pressable key={m.nom} onPress={() => router.push({ pathname: '/objectif', params: { nom: m.nom, cible: String(m.cible), mois: String(m.mois) } })} accessibilityRole="button"
                style={{ paddingVertical: 8, paddingHorizontal: 12, borderRadius: 999, backgroundColor: C.carte2, borderWidth: 1, borderColor: C.trait }}>
                <Text style={{ color: C.texte, fontFamily: F.sansMoyen, fontSize: 13.5 }}>{m.nom}</Text>
              </Pressable>
            ))}
          </View>
        </Carte>
      )}
      {d.objectifs.map((o) => {
        const a = avancement(o, d, r);
        return (
          <Pressable key={o.id} onPress={() => router.push({ pathname: '/objectif', params: { id: o.id } })} accessibilityRole="button">
            <Carte>
              <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
                <T style={{ flex: 1, fontFamily: F.sansGras, fontSize: 17 }} nb={1}>{o.nom}</T>
                <T style={{ fontVariant: ['tabular-nums'] }}>{eur(a.actuel)}<Text style={{ color: C.pale, fontSize: 13 }}>{` / ${eur(o.cible)}`}</Text></T>
              </View>
              <View style={{ marginVertical: 10 }}><Rail part={a.part} couleur={a.atteint ? C.plus : C.or} /></View>
              <Doux style={{ fontSize: 13.5 }}>
                {a.atteint ? 'Objectif atteint. Bravo !'
                  : a.parMois != null ? `Encore ${eur(a.reste)} · ${eur(a.parMois)} par mois pour ${moisAn(a.arrivee!)}`
                  : a.arrivee ? `Encore ${eur(a.reste)} · à ton rythme, atteint en ${moisAn(a.arrivee)}`
                  : `Encore ${eur(a.reste)}`}
              </Doux>
              {a.compte ? <Doux style={{ fontSize: 12.5, color: C.pale, marginTop: 4 }}>Suit ton {a.compte.nom}</Doux> : !a.atteint && (
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
                  {[20, 50, 100].map((v) => (
                    <Pressable key={v} disabled={occupe === o.id} onPress={() => verser(o.id, o.deja, v)} accessibilityRole="button" accessibilityLabel={`Ajouter ${v} euros`}
                      style={{ flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 999, backgroundColor: 'rgba(217,181,108,0.12)', borderWidth: 1, borderColor: 'rgba(217,181,108,0.25)', opacity: occupe === o.id ? 0.5 : 1 }}>
                      <Text style={{ color: C.or, fontFamily: F.sansGras, fontSize: 13.5 }}>+{v} €</Text>
                    </Pressable>
                  ))}
                </View>
              )}
            </Carte>
          </Pressable>
        );
      })}
      {d.objectifs.length > 0 && <BoutonLumi question="Comment atteindre mes objectifs d’épargne plus vite ?" texte="Aller plus vite ?" />}
    </Ecran>
  );
}
