/*
 * Фоновые картинки и пасхалки схем подгруппы «с пасхалками» — только в
 * «Звонках» (решение владельца 10.12.2026: в остальных приложениях эти схемы
 * — цвета и черты, см. packages/ui/src/styles/themes/easter-group.css).
 *
 * Здесь — только факты об ассетах: какой файл, его пропорции и какие слои к
 * нему. Размер, цвет и прозрачность на разных экранах — в theme-backdrop.css.
 *
 * «Кокетки» здесь нет нарочно: у неё только цвета (решение владельца).
 */
import type { ColorScheme } from '@workspace/theme';

export type BackdropArtId =
    | 'black-lettering'
    | 'sociopath-mark'
    | 'mediterranean-waves'
    | 'cristal-facets';

/** Сплошной слой под картинкой: зерно «Чёрной», «фото» «Кристалла». */
export type BackdropWash = 'grain' | 'photo';

/** Мелкая пасхалка поверх картинки. */
export type BackdropExtra = 'blood-drop' | 'signature';

export interface BackdropArt {
    id: BackdropArtId;
    /** Путь в public/ (без basePath — его добавляет компонент). */
    src: string;
    /** Ширина / высота по viewBox SVG: рамка картинки повторяет её форму. */
    ratio: number;
    wash?: BackdropWash;
    extra?: BackdropExtra;
}

export const THEME_BACKDROP_ART: Partial<Record<ColorScheme, BackdropArt>> = {
    // Леттеринг из gran-kush (apps/crm/public/brand), viewBox 1519×855.
    black: {
        id: 'black-lettering',
        src: '/theme-art/black-lettering.svg',
        ratio: 1519 / 855,
        wash: 'grain',
        extra: 'blood-drop',
    },
    // Смайлик Red John из gran-kush (apps/crm/public/skins/sociopath), 33×40.
    sociopath: {
        id: 'sociopath-mark',
        src: '/theme-art/sociopath-mark.svg',
        ratio: 33 / 40,
        extra: 'signature',
    },
    mediterranean: {
        id: 'mediterranean-waves',
        src: '/theme-art/mediterranean-waves.svg',
        ratio: 600 / 360,
    },
    cristal: {
        id: 'cristal-facets',
        src: '/theme-art/cristal-facets.svg',
        ratio: 1,
        wash: 'photo',
    },
};

export const getBackdropArt = (scheme: ColorScheme): BackdropArt | null =>
    THEME_BACKDROP_ART[scheme] ?? null;
