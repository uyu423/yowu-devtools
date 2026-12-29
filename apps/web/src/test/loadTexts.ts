import { SUPPORTED_LOCALES } from '@/lib/constants';
import { textLoader } from '@/lib/textLoader';

// Import this file in a test that uses I18nProvider without renderApp():
// it loads all languages, so that tests need not wait for them
await Promise.all(SUPPORTED_LOCALES.map(({ code }) => textLoader.load(code)));
