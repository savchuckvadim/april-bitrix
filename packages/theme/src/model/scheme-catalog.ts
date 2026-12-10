/*
 * Каталог схем для палитры: русские названия и порядок показа.
 *
 * Палитра — одна сетка кружков без заголовков и подгрупп (решение владельца
 * 10.12.2026, после просмотра вживую): сначала 14 классических схем (только
 * цвета), за ними новые — «как часть Битрикса» и «с пасхалками» (они меняют
 * ещё и поведение, см. theme-traits.ts). 21 схема — ровно три ряда по 7.
 */
import type { ColorScheme } from './color-schemes';

export const COLOR_SCHEME_LABEL: Record<ColorScheme, string> = {
    default: 'Графит',
    blue: 'Синяя',
    violet: 'Фиолетовая',
    pink: 'Розовая',
    green: 'Зелёная',
    yellow: 'Жёлтая',
    orange: 'Оранжевая',
    red: 'Красная',
    bx: 'Голубая',
    beige: 'Бежевая',
    'explosive-pink': 'Фуксия',
    air: 'Воздух',
    claude: 'Терракота',
    aurora: 'Аврора',
    bitrix: 'Битрикс',
    white: 'Белая',
    black: 'Чёрная',
    sociopath: 'Социопат',
    coqueta: 'Кокетка',
    mediterranean: 'Средиземноморье',
    cristal: 'Кристалл',
};

/** Классические схемы: меняют только цвета. */
const CLASSIC_SCHEMES: readonly ColorScheme[] = [
    'default',
    'blue',
    'violet',
    'pink',
    'green',
    'yellow',
    'orange',
    'red',
    'bx',
    'beige',
    'explosive-pink',
    'air',
    'claude',
    'aurora',
];

/** Новые: «как часть Битрикса», затем «с пасхалками». */
const NEW_SCHEMES: readonly ColorScheme[] = [
    'bitrix',
    'white',
    'black',
    'sociopath',
    'coqueta',
    'mediterranean',
    'cristal',
];

/** Порядок кружков в палитре. Каждая доступная схема — ровно один раз. */
export const COLOR_SCHEME_ORDER: readonly ColorScheme[] = [
    ...CLASSIC_SCHEMES,
    ...NEW_SCHEMES,
];
