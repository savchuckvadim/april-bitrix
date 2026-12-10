/*
 * Итоговый масштаб с учётом черты fontBoost.
 *
 * Масштаб хранится как выбор (localStorage `ui-scale`), а на <html> уходит
 * ИТОГ: у схем с fontBoost — на ступень крупнее, пока пользователь сам не
 * крутил проценты. Явный выбор помечается отдельным ключом
 * (`ui-scale-explicit`): `ui-scale` провайдер пишет при каждом старте, по нему
 * одному «выбирал ли человек» не отличить.
 *
 * Сам выбор при этом не переписывается: вернулся на классическую схему —
 * получил ровно свой масштаб.
 */
import { UIScales, type UIScale } from './color-schemes';

/** Ключ хранения выбранного масштаба. */
export const UI_SCALE_STORAGE_KEY = 'ui-scale';

/** Пометка «масштаб выбран руками» (кнопки −/%/+). */
export const UI_SCALE_EXPLICIT_STORAGE_KEY = 'ui-scale-explicit';

/** Масштаб по умолчанию — совпадает в провайдере и инлайн-скрипте. */
export const DEFAULT_UI_SCALE: UIScale = 'compact';

/** На ступень крупнее; у самой крупной ступени — она же. */
export const nextUIScale = (scale: UIScale): UIScale => {
    const index = UIScales.indexOf(scale);
    if (index < 0) return scale;
    return UIScales[Math.min(index + 1, UIScales.length - 1)] ?? scale;
};

export interface EffectiveScaleInput {
    /** Сохранённый/программный масштаб. */
    scale: UIScale;
    /** Пользователь выбрал масштаб сам — его не трогаем. */
    explicit: boolean;
    /** Черта схемы. */
    fontBoost: boolean;
}

export const resolveEffectiveScale = ({
    scale,
    explicit,
    fontBoost,
}: EffectiveScaleInput): UIScale =>
    fontBoost && !explicit ? nextUIScale(scale) : scale;
