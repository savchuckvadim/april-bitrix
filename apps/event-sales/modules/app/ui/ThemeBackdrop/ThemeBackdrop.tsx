'use client';

import type { CSSProperties } from 'react';
import { useColorScheme } from '@workspace/theme';
import { getStaticAssetUrl } from '@/modules/app/lib/utills/static-asset';
import { getBackdropArt } from './theme-backdrop-art';
import './theme-backdrop.css';

export interface ThemeBackdropProps {
    /** Вкладка карточки CRM (isTight): картинка меньше, без сплошных слоёв. */
    compact: boolean;
    /**
     * Вкладка задачи (isSelfSized): фрейм растёт по контенту, его «окно» —
     * вся высота экрана дел, и центр уезжает вниз за видимую часть. Фон
     * ставится у верха, без подписи в нижнем углу.
     */
    selfSized?: boolean;
}

/** CSS-переменная пропорции картинки — её читает theme-backdrop.css. */
type BackdropStyle = CSSProperties & { '--art-ratio': number };

/**
 * Фон-призрак схемы «с пасхалками»: крупная бледная картинка по центру окна
 * позади контента. Рендерится только у схем из THEME_BACKDROP_ART, у
 * остальных — ничего.
 *
 * Слой `position: fixed` с `z-index: -1`: рисуется над фоном каркаса, но под
 * контентом — для этого каркас (AppFrame) изолирован (`isolation: isolate`).
 * Ловушка gran-kush: `transform`/`filter`/`backdrop-filter` у предка делают
 * fixed относительным к нему. Предки здесь — только каркас без них (стекло во
 * фрейме «Звонков» выключено), поэтому компонент ставится прямо в каркас, а
 * не внутрь карточек. Картинка — маской (`-webkit-mask` для Chrome 99–109):
 * её цвет берётся из темы, а не из файла.
 */
export const ThemeBackdrop = ({
    compact,
    selfSized = false,
}: ThemeBackdropProps) => {
    const { scheme } = useColorScheme();
    const art = getBackdropArt(scheme);
    if (!art) return null;

    const mask = `url("${getStaticAssetUrl(art.src)}")`;
    const style: BackdropStyle = {
        '--art-ratio': art.ratio,
        WebkitMaskImage: mask,
        maskImage: mask,
    };

    return (
        <div
            aria-hidden="true"
            className="es-theme-backdrop"
            data-art={art.id}
            data-compact={compact ? '' : undefined}
            data-self-sized={selfSized ? '' : undefined}
        >
            {art.wash && !compact && (
                <div
                    className="es-theme-backdrop__wash"
                    data-wash={art.wash}
                />
            )}
            <div className="es-theme-backdrop__figure" style={style}>
                <div className="es-theme-backdrop__art" />
                {art.extra === 'blood-drop' && (
                    <div className="es-theme-backdrop__drop" />
                )}
            </div>
            {art.extra === 'signature' && !compact && !selfSized && (
                <span className="es-theme-backdrop__signature">sociopath.</span>
            )}
        </div>
    );
};
