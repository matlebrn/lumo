// Ajouter ou mettre à jour un livret (ou un placement) saisi à la main.
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { usePret } from '@/donnees/Donnees';
import { PRODUITS, produitDe, type IdProduit } from '@/donnees/epargne';
import { eur } from '@/i18n';
import { C, F } from '@/theme';
import { Bouton, Champ, Doux, lireNombre, Titre } from '@/ui/base';
import { Feuille } from '@/ui/Feuille';

export default function Livret() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { d, sauverCompte, supprimerCompte } = usePret();
  const x = id ? d.comptes.find((k) => k.id === id) : undefined;
  const banque = x?.source === 'banque';
  const [prod, setProd] = useState<IdProduit>((x ? produitDe(x)?.id : 'livret_a') ?? 'livret');
  const [nom, setNom] = useState(x?.nom ?? '');
  const [etab, setEtab] = useState(x?.banque ?? '');
  const [solde, setSolde] = useState(x ? String(+x.solde) : '');
  const [erreur, setErreur] = useState(''), [occupe, setOccupe] = useState(false);
  const p = PRODUITS.find((k) => k.id === prod)!;
  const montant = lireNombre(solde);

  const enregistrer = async () => {
    if (!banque && montant == null) { setErreur('Indique le montant.'); return; }
    setOccupe(true); setErreur('');
    try {
      await sauverCompte(banque ? { id: x!.id, produit: prod } : { id: x?.id, produit: prod, type: p.type, nom: nom.trim() || p.nom, banque: etab.trim() || null, solde: montant! });
      router.back();
    } catch { setErreur('Enregistrement impossible. Réessaie.'); setOccupe(false); }
  };
  const supprimer = async () => { setOccupe(true); try { await supprimerCompte(x!.id); router.back(); } catch { setErreur('Suppression impossible.'); setOccupe(false); } };

  return (
    <Feuille titre={x ? x.nom : 'Ajouter un livret'}>
      <Titre>Type</Titre>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 6 }}>
        {PRODUITS.map((k) => (
          <Pressable key={k.id} onPress={() => setProd(k.id)} accessibilityRole="button" accessibilityState={{ selected: k.id === prod }}
            style={{ paddingVertical: 8, paddingHorizontal: 12, borderRadius: 999, backgroundColor: k.id === prod ? C.or : C.carte2, borderWidth: 1, borderColor: k.id === prod ? C.or : C.trait }}>
            <Text style={{ color: k.id === prod ? C.surOr : C.texte, fontFamily: F.sansMoyen, fontSize: 13.5 }}>{k.nom}</Text>
          </Pressable>
        ))}
      </View>
      <Doux style={{ fontSize: 12.5, marginBottom: 16 }}>{p.plafond ? `Plafond : ${eur(p.plafond)}. La barre montre où tu en es.` : 'Pas de plafond : relie-le à un objectif pour avoir une barre.'}</Doux>

      {banque ? <Doux style={{ marginBottom: 16 }}>Ce compte vient de ta banque : son montant se met à jour tout seul.</Doux> : (
        <>
          <Champ nom="Montant aujourd’hui" valeur={solde} onChange={setSolde} nombre suffixe="€" placeholder="0" />
          <Champ nom="Nom (facultatif)" valeur={nom} onChange={setNom} placeholder={p.nom} />
          <Champ nom="Banque (facultatif)" valeur={etab} onChange={setEtab} placeholder="Caisse d’Épargne, Boursorama…" />
        </>
      )}
      {!!erreur && <Text style={{ color: C.moins, fontFamily: F.sans, marginBottom: 10 }}>{erreur}</Text>}
      <Bouton texte={x ? 'Enregistrer' : 'Ajouter'} onPress={enregistrer} desactive={occupe} />
      {x && !banque && <View style={{ marginTop: 8 }}><Bouton second texte="Supprimer ce livret" onPress={supprimer} desactive={occupe} /></View>}
    </Feuille>
  );
}
