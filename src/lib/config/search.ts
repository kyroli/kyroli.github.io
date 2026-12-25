import BingIcon from '../../assets/bing.webp';
import DuckDuckGoIcon from '../../assets/duckduckgo.webp';
import GoogleIcon from '../../assets/google.webp';
import YandexIcon from '../../assets/yandex.webp';
import { resolveEngineSampleUrl } from '../search';
import type { SearchEngine } from '../types';
import { getDomain } from '../url';

export { DEFAULT_ENGINE_ID, DEFAULT_SEARCH_ENGINES } from '../search';

const PRESET_ENGINE_ICONS: Record<string, { icon: string; host: string }> = {
  bing: { icon: BingIcon, host: 'bing.com' },
  google: { icon: GoogleIcon, host: 'google.com' },
  duckduckgo: { icon: DuckDuckGoIcon, host: 'duckduckgo.com' },
  yandex: { icon: YandexIcon, host: 'yandex.com' }
};

export function getPresetEngineIcon(engine: SearchEngine): string | null {
  const preset = PRESET_ENGINE_ICONS[engine.id];
  if (!preset) return null;

  const domain = getDomain(resolveEngineSampleUrl(engine.url));
  return domain === preset.host || domain.endsWith(`.${preset.host}`) ? preset.icon : null;
}
