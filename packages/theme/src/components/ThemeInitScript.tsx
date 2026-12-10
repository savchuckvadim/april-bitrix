import React from 'react';
import { buildThemeInitCode } from '../model/init-code';

export interface ThemeInitScriptProps {
    /**
     * Обязан совпадать с `defaultTheme` у next-themes в этом приложении.
     * Понимает простые темы (`light` | `dark` | `system`) и составные
     * (`<схема>-<light|dark>`, например `air-dark`).
     *
     * Если значения разойдутся, первый кадр будет нарисован не той темой,
     * которую через мгновение поставит провайдер, — то есть вернётся ровно та
     * перекраска, ради устранения которой этот скрипт и нужен.
     */
    defaultTheme?: string;
    /**
     * `off` — стекло в приложении выключено жёстко: сохранённый выбор
     * `ui-glass` не действует. Для часто открываемых рабочих фреймов, где
     * скорость отрисовки важнее эффекта. Тот же `data-glass="off"` ставьте и
     * на `<html>` в layout — он работает, даже если скрипт упадёт на
     * недоступном localStorage.
     */
    glass?: 'off';
}

/*
 * Инлайн-скрипт до гидратации: тема, схема, масштаб, стекло и черты схемы
 * ставятся на <html> до первой отрисовки. Сам код и его обоснование — в
 * model/init-code.ts (там он чистая функция и покрыт тестом).
 *
 * Рендерить в корневом layout ПЕРЕД контентом.
 */
export const ThemeInitScript = ({
    defaultTheme = 'air-light',
    glass,
}: ThemeInitScriptProps) => (
    <script
        dangerouslySetInnerHTML={{
            __html: buildThemeInitCode(defaultTheme, glass),
        }}
    />
);
