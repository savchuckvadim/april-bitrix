import { withBasePath } from './base-path';

/**
 * Папки `public/`, которые прод отдаёт с долгим кэшем
 * (`Cache-Control: public, max-age=31536000, immutable`, см. `headers()` в
 * next.config.ts). Браузер не перезапрашивает такие файлы год — поэтому
 * адрес обязан меняться вместе с содержимым (см. STATIC_ASSET_VERSION).
 *
 * next.config.ts держит этот же список строками: в рантайм-образ копируется
 * один конфиг без `modules/`, импортировать отсюда он не может. Совпадение
 * проверяет static-asset.test.ts.
 */
export const IMMUTABLE_STATIC_DIRS = ['/process', '/theme-art'] as const;

/**
 * Версия файлов из IMMUTABLE_STATIC_DIRS. Заменили или поправили картинку в
 * этих папках — поднимите значение: у всех ссылок сменится `?v=`, и браузеры
 * скачают новый файл вместо закэшированного на год.
 */
export const STATIC_ASSET_VERSION = '2026-12-11';

/** Адрес статики из долгокэшируемых папок: basePath + версия. */
export const getStaticAssetUrl = (path: string): string =>
    `${withBasePath(path)}?v=${STATIC_ASSET_VERSION}`;
