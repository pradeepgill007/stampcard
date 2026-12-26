import { Scene } from '../Scene';
import { useTexts } from '../useTexts';

/** A full wallet empties itself into the phone. A tap sends the cards back and forth. */
export function Wallet() {
  const { t } = useTexts();
  return (
    <>
      <Scene picture="/home/card.webp" build={async (host) => (await import('../scenes/wallet')).wallet(host)} />
      <h2>{t.wallet.title}</h2>
    </>
  );
}
