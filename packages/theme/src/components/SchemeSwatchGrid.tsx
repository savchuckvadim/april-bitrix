'use client';

import type { ColorScheme } from '../model/color-schemes';
import { COLOR_SCHEME_SWATCH } from '../model/color-schemes';
import { COLOR_SCHEME_LABEL } from '../model/scheme-catalog';

/**
 * Колонок 7: «Классические» (14) — ровно два ряда, «Новые» растут рядами
 * под ними. Ширина панели от числа схем не зависит (см. picker-side.ts).
 */
export const SCHEME_GRID_COLUMNS = 7;

export interface SchemeSwatchGridProps {
    /** Подпись над сеткой (группа или подгруппа). */
    label: string;
    schemes: readonly ColorScheme[];
    current: ColorScheme;
    onSelect: (scheme: ColorScheme) => void;
    /** Подгруппа — подпись тише группы. */
    nested?: boolean;
}

/** Подпись и ровная матрица свотчей одной группы палитры. */
export const SchemeSwatchGrid = ({
    label,
    schemes,
    current,
    onSelect,
    nested = false,
}: SchemeSwatchGridProps) => (
    <div role="group" aria-label={label} className="flex flex-col gap-1">
        <span
            className={`text-[0.625rem] leading-none text-muted-foreground ${
                nested ? 'opacity-80' : 'font-medium'
            }`}
        >
            {label}
        </span>
        <div
            className="grid gap-1.5"
            style={{
                gridTemplateColumns: `repeat(${SCHEME_GRID_COLUMNS}, 1.25rem)`,
            }}
        >
            {schemes.map(value => (
                <button
                    key={value}
                    type="button"
                    className={`cursor-pointer rounded-md border border-border transition hover:scale-110 ${
                        current === value
                            ? 'ring-2 ring-foreground ring-offset-1 ring-offset-popover'
                            : ''
                    }`}
                    style={{
                        width: '1.25rem',
                        height: '1.25rem',
                        backgroundColor: COLOR_SCHEME_SWATCH[value],
                    }}
                    title={COLOR_SCHEME_LABEL[value]}
                    aria-label={`Цветовая схема «${COLOR_SCHEME_LABEL[value]}»`}
                    aria-pressed={current === value}
                    onClick={() => onSelect(value)}
                />
            ))}
        </div>
    </div>
);
