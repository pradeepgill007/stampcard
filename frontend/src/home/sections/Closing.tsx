import { useTexts } from '../useTexts';
import { WhatsAppButton } from '../WhatsAppButton';

export function Closing() {
  const { t } = useTexts();
  return (
    <>
      <h2>{t.contact.title}</h2>
      <p>{t.contact.text}</p>
      <WhatsAppButton />
    </>
  );
}
