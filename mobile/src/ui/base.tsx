// Les briques de tous les écrans : écran qui défile, cartes, titres, lignes, boutons, avis.
import { router } from 'expo-router';
import { useId, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDonnees } from '@/donnees/Donnees';
import { t } from '@/i18n';
import { C, E, F, R, ton as TON, surTheme } from '@/theme';
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useAmbiance } from './Ambiance';
import { Icone } from './Icone';

/** Halo doré, doux et lumineux, posé derrière un contenu. */
export function Lueur({ x = '85%', y = '0%', rayon = '75%', force = 1 }: { x?: string; y?: string; rayon?: string; force?: number }) {
  const id = useId().replace(/:/g, '');
  return (
    <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs><RadialGradient id={id} cx={x} cy={y} r={rayon} gradientUnits="objectBoundingBox">
        <Stop offset="0" stopColor={C.orHaut} stopOpacity={0.30 * force} /><Stop offset="0.45" stopColor={C.or} stopOpacity={0.10 * force} /><Stop offset="1" stopColor={C.or} stopOpacity={0} />
      </RadialGradient></Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}
/** Dégradé or : lumière en haut à gauche, or profond en bas à droite. */
function Or({ rayon = 0 }: { rayon?: number }) {
  const id = useId().replace(/:/g, '');
  return (
    <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs><LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
        <Stop offset="0" stopColor={C.orHaut} /><Stop offset="0.55" stopColor={C.or} /><Stop offset="1" stopColor={C.orBas} />
      </LinearGradient></Defs>
      <Rect width="100%" height="100%" rx={rayon} fill={`url(#${id})`} />
    </Svg>
  );
}

export function Ecran({ titre, sous, droite, children }: { titre: string; sous?: string; droite?: ReactNode; children: ReactNode }) {
  const haut = useSafeAreaInsets().top;
  const { exemple, quitterExemple } = useDonnees();
  return (
    <ScrollView style={s.fond} contentContainerStyle={{ paddingTop: haut + 14, paddingHorizontal: 18, paddingBottom: 40 }}>
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 380 }} pointerEvents="none"><Lueur x="90%" y="0%" rayon="85%" force={0.9} /></View>
      {exemple && (
        <View style={s.bandeau}>
          <Text style={s.bandeauTexte}>{t('commun.exemple')}</Text>
          <Pressable onPress={quitterExemple} accessibilityRole="button"><Text style={s.bandeauLien}>Commencer</Text></Pressable>
        </View>
      )}
      <View style={s.entete}>
        <View style={{ flex: 1 }}>
          <Text style={s.h1} accessibilityRole="header">{titre}</Text>
          {sous ? <Text style={s.sous}>{sous}</Text> : null}
        </View>
        {droite ?? (
          <Pressable style={s.rond} onPress={() => router.push('/reglages')} accessibilityLabel={t('reglages.titre')} accessibilityRole="button">
            <Icone nom="reglages" taille={20} couleur={C.doux} />
          </Pressable>
        )}
      </View>
      {children}
    </ScrollView>
  );
}

/** Une carte. eclat : la carte principale d'un écran, bordée d'or avec un halo lumineux. */
export function Carte({ children, style, eclat }: { children: ReactNode; style?: StyleProp<ViewStyle>; eclat?: boolean }) {
  useAmbiance();
  if (!eclat) return <View style={[s.carte, style]}>{children}</View>;
  return (
    <View style={[s.carte, s.eclat, style]}>
      <View style={[StyleSheet.absoluteFill, { borderRadius: R.carte, overflow: 'hidden' }]} pointerEvents="none"><Lueur /></View>
      {children}
    </View>
  );
}

export function Titre({ children, action }: { children: string; action?: ReactNode }) {
  return <View style={s.titre}><Text style={s.titreTexte}>{children.toUpperCase()}</Text>{action}</View>;
}

export const T = ({ children, style, nb }: { children: ReactNode; style?: StyleProp<TextStyle>; nb?: number }) => <Text style={[s.texte, style]} numberOfLines={nb}>{children}</Text>;
export const Doux = ({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) => <Text style={[s.doux, style]}>{children}</Text>;
export const Gros = ({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) => <Text style={[s.gros, style]} adjustsFontSizeToFit numberOfLines={1}>{children}</Text>;

export function Ligne({ nom, detail, somme, sommeStyle, onPress }: { nom: string; detail?: ReactNode; somme?: string; sommeStyle?: StyleProp<TextStyle>; onPress?: () => void }) {
  const corps = (
    <View style={s.ligne}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={s.ligneNom} numberOfLines={1}>{nom}</Text>
        {detail ? <Text style={s.ligneDetail} numberOfLines={1}>{detail}</Text> : null}
      </View>
      {somme ? <Text style={[s.somme, sommeStyle]}>{somme}</Text> : null}
    </View>
  );
  return onPress ? <Pressable onPress={onPress} accessibilityRole="button">{corps}</Pressable> : corps;
}

export function Rail({ part, couleur = C.or, repere }: { part: number; couleur?: string; repere?: number }) {
  return (
    <View style={s.rail}>
      <View style={{ width: `${Math.max(0, Math.min(1, part)) * 100}%`, height: '100%', borderRadius: 3, backgroundColor: couleur, overflow: 'hidden' }}>{couleur === C.or ? <Or rayon={3} /> : null}</View>
      {repere != null && <View style={[s.repere, { left: `${Math.max(0, Math.min(1, repere)) * 100}%` }]} />}
    </View>
  );
}

export function Puces<K extends string>({ choix, valeur, onChange, verrous }: { choix: [K, string][]; valeur: K; onChange: (k: K) => void; verrous?: K[] }) {
  return (
    <View style={s.puces}>
      {choix.map(([k, nom]) => {
        const actif = k === valeur, ferme = verrous?.includes(k);
        return (
          <Pressable key={k} onPress={() => onChange(k)} style={[s.puce, actif && s.puceActive]} accessibilityRole="button" accessibilityState={{ selected: actif }}>
            <Text style={[s.puceTexte, actif && { color: C.surOr }]}>{nom}</Text>
            {ferme && !actif ? <Icone nom="cadenas" taille={12} couleur={C.pale} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

export function Bouton({ texte, onPress, second, desactive }: { texte: string; onPress: () => void; second?: boolean; desactive?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={desactive} style={({ pressed }) => [s.bouton, second && s.boutonSecond, desactive && { opacity: 0.5 }, pressed && { transform: [{ scale: 0.985 }], opacity: 0.92 }]} accessibilityRole="button">
      {!second && <Or rayon={16} />}
      <Text style={[s.boutonTexte, second && { color: C.texte }]}>{texte}</Text>
    </Pressable>
  );
}

export function Avis({ ton, children }: { ton: 'bon' | 'alerte' | 'rouge'; children: ReactNode }) {
  const c = TON[ton];
  return (
    <View style={[s.avis, { borderColor: c + '50', backgroundColor: c + '14' }]}>
      <Icone nom="alerte" taille={20} couleur={c} />
      <Text style={[s.texte, { flex: 1, fontSize: 14.5 }]}>{children}</Text>
    </View>
  );
}

/** Un champ de saisie avec son nom. nombre : clavier chiffré, « 1 200,50 » accepté. */
export function Champ({ nom, valeur, onChange, nombre, suffixe, placeholder }: { nom: string; valeur: string; onChange: (v: string) => void; nombre?: boolean; suffixe?: string; placeholder?: string }) {
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={[s.doux, { fontSize: 13, marginBottom: 6 }]}>{nom}</Text>
      <View style={s.champ}>
        <TextInput value={valeur} onChangeText={onChange} keyboardType={nombre ? 'decimal-pad' : 'default'} placeholder={placeholder} placeholderTextColor={C.pale}
          style={{ flex: 1, color: C.texte, fontFamily: F.sansMoyen, fontSize: 17, paddingVertical: 12 }} accessibilityLabel={nom} />
        {suffixe ? <Text style={[s.doux, { fontSize: 16 }]}>{suffixe}</Text> : null}
      </View>
    </View>
  );
}
/** « 1 200,50 » → 1200.5 ; vide ou illisible → null */
export const lireNombre = (v: string) => { const x = parseFloat(v.replace(/[\s\u202f\u00a0]/g, '').replace(',', '.')); return isFinite(x) ? x : null; };

/** Ce que la version gratuite ne montre pas : on le laisse deviner, avec une invitation à Lumo Plus. */
export function Verrouille({ texte }: { texte: string }) {
  return (
    <Pressable style={s.verrouille} onPress={() => router.push('/plus')} accessibilityRole="button">
      <Icone nom="cadenas" taille={18} couleur={C.or} />
      <Text style={[s.texte, { flex: 1, fontSize: 14 }]}>{texte}</Text>
      <Text style={s.plusTexte}>{t('commun.plus')}</Text>
    </Pressable>
  );
}

const feuille_s = () => StyleSheet.create({
  fond: { flex: 1, backgroundColor: C.fond },
  bandeau: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: C.orBord, backgroundColor: C.orVoile, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 14, marginBottom: 16 },
  bandeauTexte: { color: C.orClair, fontFamily: F.sans, fontSize: 13.5, flex: 1 },
  bandeauLien: { color: C.or, fontFamily: F.sansGras, fontSize: 13.5 },
  entete: { flexDirection: 'row', alignItems: 'center', marginBottom: 18, minHeight: 40 },
  h1: { color: C.texte, fontFamily: F.serif, fontSize: 32, letterSpacing: -0.3 },
  sous: { color: C.doux, fontFamily: F.sans, fontSize: 14 },
  rond: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.carte, borderWidth: 1, borderColor: C.trait, alignItems: 'center', justifyContent: 'center' },
  carte: { backgroundColor: C.carte, borderWidth: 1, borderColor: C.trait, borderRadius: R.carte, padding: 18, marginBottom: 14, shadowColor: C.ombre, shadowOpacity: C.ombreForce * 0.5, shadowRadius: 18, shadowOffset: { width: 0, height: 6 }, elevation: 2 },
  eclat: { borderColor: C.orBord, shadowColor: C.or, shadowOpacity: 0.28, shadowRadius: 26, shadowOffset: { width: 0, height: 8 } },
  titre: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 22, marginBottom: 10, marginHorizontal: 4 },
  titreTexte: { color: C.pale, fontFamily: F.sansGras, fontSize: 12, letterSpacing: 1.1 },
  texte: { color: C.texte, fontFamily: F.sans, fontSize: 15.5, lineHeight: 22 },
  doux: { color: C.doux, fontFamily: F.sans, fontSize: 14, lineHeight: 20 },
  gros: { color: C.texte, fontFamily: F.serif, fontSize: 54, letterSpacing: -1, marginVertical: 2 },
  ligne: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: C.trait },
  ligneNom: { color: C.texte, fontFamily: F.sansMoyen, fontSize: 15.5 },
  ligneDetail: { color: C.doux, fontFamily: F.sans, fontSize: 13 },
  somme: { color: C.texte, fontFamily: F.sansMoyen, fontSize: 15.5, fontVariant: ['tabular-nums'] },
  rail: { height: 6, borderRadius: 3, backgroundColor: C.carte2, position: 'relative' },
  repere: { position: 'absolute', top: -3, width: 2, height: 12, marginLeft: -1, backgroundColor: C.texte, opacity: 0.55, borderRadius: 1 },
  puces: { flexDirection: 'row', gap: 6 },
  puce: { flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 4, paddingVertical: 8, borderRadius: R.puce, backgroundColor: C.carte2 },
  puceActive: { backgroundColor: C.or },
  puceTexte: { color: C.doux, fontFamily: F.sansMoyen, fontSize: 13.5 },
  bouton: { backgroundColor: C.or, borderRadius: 16, paddingVertical: 15, alignItems: 'center', shadowColor: C.or, shadowOpacity: 0.45, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 4 },
  boutonSecond: { backgroundColor: C.carte2, borderWidth: 1, borderColor: C.trait, shadowOpacity: 0, elevation: 0 },
  boutonTexte: { color: C.surOr, fontFamily: F.sansGras, fontSize: 16 },
  avis: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', borderWidth: 1, borderRadius: 16, padding: 14, marginBottom: 14 },
  verrouille: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: C.orBord, borderStyle: 'dashed', borderRadius: 14, padding: 12, marginTop: 10 },
  champ: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.carte2, borderRadius: R.champ, borderWidth: 1, borderColor: C.trait, paddingHorizontal: 14 },
  plusTexte: { color: C.or, fontFamily: F.sansGras, fontSize: 13 },
});
export const s = {} as ReturnType<typeof feuille_s>;
surTheme(() => Object.assign(s, feuille_s()));
