import { useLang } from '@/lib/i18n';
import { TEXTS } from './texts';

/** The words of the homepage in the chosen language. It opens in German, whatever language the browser has. */
export function useTexts() {
  const { lang, setLang } = useLang({ germanFirst: true });
  return { lang, setLang, t: TEXTS[lang] };
}
