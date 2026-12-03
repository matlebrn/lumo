// L'ambiance de Lumo : automatique (comme le téléphone), claire ou sombre. Le choix reste sur l'appareil.
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { coffre } from '@/securite/stockage';
import { ambiance as actuelle, appliquerAmbiance, type Ambiance } from '@/theme';

export type ChoixAmbiance = 'auto' | Ambiance;
const CLE = 'lumo.ambiance';
const Ctx = createContext<{ choix: ChoixAmbiance; ambiance: Ambiance; changer: (c: ChoixAmbiance) => void }>({ choix: 'auto', ambiance: 'sombre', changer: () => {} });
export const useAmbiance = () => useContext(Ctx);

export function AmbianceProvider({ children }: { children: ReactNode }) {
  const systeme = useColorScheme();
  const [choix, setChoix] = useState<ChoixAmbiance>('auto');
  const [pret, setPret] = useState(false);
  useEffect(() => { coffre.getItem(CLE).then((v) => { if (v === 'clair' || v === 'sombre' || v === 'auto') setChoix(v); setPret(true); }).catch(() => setPret(true)); }, []);
  const effective: Ambiance = choix === 'auto' ? (systeme === 'light' ? 'clair' : 'sombre') : choix;
  // appliqué avant le rendu des enfants : tout l'arbre lit les nouvelles couleurs
  if (effective !== actuelle) appliquerAmbiance(effective);
  const changer = (c: ChoixAmbiance) => { setChoix(c); coffre.setItem(CLE, c).catch(() => {}); };
  if (!pret) return null;
  return <Ctx.Provider value={{ choix, ambiance: effective, changer }}>{children}</Ctx.Provider>;
}
