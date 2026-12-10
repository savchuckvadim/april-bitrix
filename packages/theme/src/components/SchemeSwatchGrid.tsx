'use client';

import type { ColorScheme } from '../model/color-schemes';
import { COLOR_SCHEME_SWATCH } from '../model/color-schemes';
import { COLOR_SCHEME_LABEL } from '../model/scheme-catalog';

/**
 * Колонок 7: 21 схема — ровно три ряда, ширина панели от числа схем не
 * зависит (см. picker-side.ts).
 */
export const SCHEME_GRID_COLUMNS = 7;

export interface SchemeSwatchGridProps {
    schemes: readonly ColorScheme[];
    current: ColorScheme;
    onSelect: (scheme: ColorScheme) => void;
}

/**
 * Ровная матрица свотчей — одна на всю палитру, без заголовков и
 * подгрупп (решение владельца 10.12.2026): название схемы — в подсказке.
 */
export const SchemeSwatchGrid = ({
    schemes,
    current,
    onSelect,
}: SchemeSwatchGridProps) => (
        <div
            role="group"
            aria-label="Цветовые схемы"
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
);
