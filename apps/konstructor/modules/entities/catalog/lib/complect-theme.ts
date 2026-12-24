import type { CSSProperties } from 'react';
import type { LucideIcon } from 'lucide-react';
import {
    Briefcase,
    Building2,
    Calculator,
    Layers,
    Scale,
    ShieldCheck,
} from 'lucide-react';
import type { ComplectTone } from '@workspace/april-ui/tones';
import type { KComplect } from '../model/types';

/**
 * Цвет/иконка комплекта (аналог event-type-token.ts из event-sales).
 * Механика: контейнер получает data-complect — токены
 * --complect-current/*-foreground переключаются в april-tokens.css и
 * наследуются вниз по DOM (utility-классы bg-complect-current и т.п.).
 * Значение атрибута — семейство комплекта (getComplectAttr): новый код
 * добавляется в FAMILY_BY_CODE и сразу получает цвет своей линейки.
 * Если админ задал complect.color в БД — он побеждает токен через
 * инлайн-переменную (getComplectStyleOverride).
 */

/**
 * Инлайн-override цвета из БД: вешается на тот же контейнер, что и
 * data-complect. Пустой color → undefined (работает токен-палитра).
 */
export const getComplectStyleOverride = (
    complect: Pick<KComplect, 'color'> | null | undefined,
): CSSProperties | undefined => {
    const color = complect?.color;
    // легаси-значения вида 'btn__expert' — это css-классы, не цвета
    if (!color || !/^(#|oklch|rgb|hsl)/.test(color)) return undefined;
    return { '--complect-current': color } as CSSProperties;
};

type ComplectFamily = 'buh' | 'ur' | 'expert' | 'office' | 'universal';

const ICON_BY_FAMILY: Record<ComplectFamily, LucideIcon> = {
    buh: Calculator,
    ur: Scale,
    expert: ShieldCheck,
    office: Building2,
    universal: Layers,
};

const FAMILY_BY_CODE: Record<string, ComplectFamily> = {
    buh: 'buh',
    buhgos: 'buh',
    glavbuh: 'buh',
    glavbuhgos: 'buh',
    ur: 'ur',
    expert: 'expert',
    exzak: 'expert',
    exbuild: 'expert',
    exjobsec: 'expert',
    office: 'office',
    company: 'office',
    companyPro: 'office',
    classic: 'universal',
    classicPlus: 'universal',
    universal: 'universal',
    universalPlus: 'universal',
    professional: 'universal',
    master: 'universal',
    analyst: 'universal',
    analystPlus: 'universal',
    maximum: 'universal',
    maximumRussia: 'universal',
};

/**
 * Значение data-complect для контейнера. Цвет в april-tokens.css общий на
 * семейство, а имя семейства совпадает с кодом комплекта, для которого там есть
 * селектор (buh, ur, expert, office, universal). Поэтому атрибутом идёт
 * семейство: комплект, которого в списке селекторов нет («Максимум. Вся
 * Россия»), красится как вся его линейка. Неизвестный код отдаётся как есть.
 */
export const getComplectAttr = (
    code: string | null | undefined,
): string | undefined => (code ? (FAMILY_BY_CODE[code] ?? code) : undefined);

/** Иконка карточки комплекта: по семейству кода, fallback — портфель */
export const getComplectIcon = (
    code: string | null | undefined,
): LucideIcon => {
    if (!code) return Briefcase;
    const family = FAMILY_BY_CODE[code];
    return family ? ICON_BY_FAMILY[family] : Briefcase;
};

/**
 * Тон дизайн-системы для комплекта (плитки, бэйджи) — по семейству кода.
 * Неизвестный код — «текущий комплект», цвет от ближайшего data-complect.
 */
export const getComplectTone = (
    code: string | null | undefined,
): ComplectTone => {
    const family = code ? FAMILY_BY_CODE[code] : undefined;
    return family ? `complect-${family}` : 'complect';
};
