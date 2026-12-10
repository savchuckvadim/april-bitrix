'use client';

import { useState, useRef, useLayoutEffect } from 'react';
import { useColorScheme } from '../hook/useColorScheme';
import { motion, AnimatePresence } from 'framer-motion';
import { useOutsideClick } from '../hook/useOutsideClick';
import { COLOR_SCHEME_SWATCH } from '../model/color-schemes';
import {
    COLOR_SCHEME_GROUPS,
    COLOR_SCHEME_LABEL,
} from '../model/scheme-catalog';
import {
    PICKER_VIEWPORT_PADDING_PX,
    PickerSide,
    resolvePickerSide,
} from '../model/picker-side';

/**
 * Колонок 7: «Классические» (14) — ровно два ряда, «Новые» растут рядами
 * под ними. Ширина панели от числа схем не зависит (см. picker-side.ts).
 */
const GRID_COLUMNS = 7;

export interface ColorSchemePickerProps {
    /**
     * К какому краю кнопки прижат дропдаун: 'start' растёт вправо
     * (кнопка у левого края экрана), 'end' — влево (кнопка у правого).
     *
     * Это пожелание, а не приказ: если с выбранной стороны панель не
     * помещается в окно, она откроется с другой (см. `resolvePickerSide`).
     * Кнопка переключателя почти всегда стоит в правом конце шапки, поэтому
     * по умолчанию — 'end'.
     */
    align?: PickerSide;
}

/**
 * Цветовая схема: точка текущего цвета, по клику — матрица всех схем.
 *
 * Два уровня намеренно: в свёрнутой панели настроек хватает одной точки —
 * «какой сейчас цвет», а вся палитра выезжает только когда её позвали.
 * Раскрытая сетка ОБЯЗАНА быть ровной матрицей: `w-max` не даёт трекам
 * схлопнуться (панель абсолютная, её контейнинг-блок шириной в кнопку — без
 * этого квадратики наезжали друг на друга), фиксированное число колонок
 * держит одинаковые ряды.
 */
export const ColorSchemePicker = ({
    align = 'end',
}: ColorSchemePickerProps) => {
    const { scheme, setScheme } = useColorScheme();
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const [side, setSide] = useState<PickerSide>(align);

    useOutsideClick(ref, () => setOpen(false));

    /*
     * Сторону выбираем в момент раскрытия, до отрисовки: на узкой шапке или
     * у самого края окна панель с желаемой стороны не помещается, и её надо
     * отзеркалить. useLayoutEffect, а не useEffect, чтобы пользователь не
     * увидел кадр с панелью за краем экрана.
     */
    useLayoutEffect(() => {
        if (!open) return;
        const trigger = triggerRef.current;
        if (!trigger || typeof window === 'undefined') return;
        const rect = trigger.getBoundingClientRect();
        setSide(
            resolvePickerSide({
                preferred: align,
                triggerLeft: rect.left,
                triggerRight: rect.right,
                viewportWidth: window.innerWidth,
            }),
        );
    }, [open, align]);

    return (
        // flex items-center: кнопка-свотч без содержимого внутри — как
        // inline-элемент она садилась на базовую линию строки и висела ниже
        // соседней иконки темы.
        <div className="relative flex items-center" ref={ref}>
            {/* Триггер — сама точка текущего цвета: она и есть ответ на
                вопрос «какая схема сейчас», иконка палитры была лишним
                посредником. */}
            <button
                ref={triggerRef}
                type="button"
                aria-label="Цветовая схема"
                aria-expanded={open}
                title="Цветовая схема"
                onClick={() => setOpen(!open)}
                className="block cursor-pointer rounded-md border border-border transition hover:scale-110"
                // Размер и цвет — инлайном: кнопка без иконки внутри, и
                // пропади утилита размера из сборки, свотч схлопнулся бы в
                // ноль (ровно так переключатель цвета и исчезал с экрана).
                style={{
                    width: '1.25rem',
                    height: '1.25rem',
                    backgroundColor: COLOR_SCHEME_SWATCH[scheme],
                }}
            />

            <AnimatePresence>
                {open && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{ duration: 0.15 }}
                        className={`absolute top-full z-50 mt-1 flex w-max flex-col gap-2 rounded-lg border border-border bg-popover p-2 shadow-lg ${
                            side === 'end' ? 'right-0' : 'left-0'
                        }`}
                        style={{
                            // Страховка для совсем узких экранов: даже
                            // отзеркалив панель, места может не хватить —
                            // тогда она ужимается, а не уезжает за край.
                            maxWidth: `calc(100vw - ${2 * PICKER_VIEWPORT_PADDING_PX}px)`,
                        }}
                    >
                        {COLOR_SCHEME_GROUPS.filter(
                            group => group.schemes.length > 0,
                        ).map(group => (
                            <div
                                key={group.id}
                                role="group"
                                aria-label={group.label}
                                className="flex flex-col gap-1"
                            >
                                <span className="text-[0.625rem] font-medium leading-none text-muted-foreground">
                                    {group.label}
                                </span>
                                <div
                                    className="grid gap-1.5"
                                    style={{
                                        gridTemplateColumns: `repeat(${GRID_COLUMNS}, 1.25rem)`,
                                    }}
                                >
                                    {group.schemes.map(value => (
                                        <button
                                            key={value}
                                            type="button"
                                            className={`cursor-pointer rounded-md border border-border transition hover:scale-110 ${
                                                scheme === value
                                                    ? 'ring-2 ring-foreground ring-offset-1 ring-offset-popover'
                                                    : ''
                                            }`}
                                            style={{
                                                width: '1.25rem',
                                                height: '1.25rem',
                                                backgroundColor:
                                                    COLOR_SCHEME_SWATCH[value],
                                            }}
                                            title={COLOR_SCHEME_LABEL[value]}
                                            aria-label={`Цветовая схема «${COLOR_SCHEME_LABEL[value]}»`}
                                            aria-pressed={scheme === value}
                                            onClick={() => {
                                                setScheme(value);
                                                setOpen(false);
                                            }}
                                        />
                                    ))}
                                </div>
                            </div>
                        ))}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};
