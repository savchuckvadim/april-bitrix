import {
    isKpiBreakdownCode,
    kpiBreakdownBaseCode,
} from '@/modules/shared/lib/kpi-breakdown-codes.util';
import type { StaticFilterInnerCode } from '../model/types/report/report-type';
import { breakdownShadeFactor, shadeColor } from './color-shade';

export const getChartColorsArray = (colors: string) => {
    const parsedColors = JSON.parse(colors);
    return Array.isArray(parsedColors)
        ? parsedColors.map((value: string) => {
              const newValue = value.replace(' ', '');
              if (newValue.indexOf(',') === -1) {
                  const color = getComputedStyle(
                      document.documentElement,
                  ).getPropertyValue(newValue);
                  if (color.indexOf('#') !== -1) return color.replace(' ', '');
                  return color || newValue;
              } else {
                  const val = value.split(',');
                  if (val.length === 2) {
                      const rgbaColor = (getComputedStyle(
                          document.documentElement,
                      ).getPropertyValue(val?.[0] || '') || '') as string;
                      return `rgba(${rgbaColor},${val[1]})`;
                  }
                  return newValue;
              }
          })
        : [];
};

/**
 * Цвета показателей по коду (innerCode). Порядок записей ни на что не
 * влияет: цвет берётся по коду показателя, а не по его месту среди колонок,
 * поэтому колонки, которых у портала нет (например, «К исполнению» или
 * заявка с сайта), не сдвигают цвета соседних. Подколонки здесь не
 * перечислены: их цвет — оттенок базовой колонки (color-shade).
 */
const ACTION_COLORS: Record<StaticFilterInnerCode, string> = {
    result_communication_plan: 'rgba(160, 200, 220, 0.81)',
    result_communication_done: 'rgba(120, 180, 220, 0.76)',
    // «К исполнению» — один оттенок (индиго) на блок, светлее по группам.
    result_communication_due: 'rgba(79, 70, 229, 0.85)',
    call_due: 'rgba(99, 102, 241, 1)',
    site_due: 'rgba(129, 140, 248, 1)',
    presentation_due: 'rgba(165, 180, 252, 1)',
    call_plan: 'rgba(135, 206, 250, 1)',
    call_done: 'rgba(30, 144, 255, 1)',
    call_expired: 'rgba(200, 200, 200, 1)',
    call_pound: 'rgba(180, 180, 180, 1)',
    call_act_noresult_fail: 'rgba(160, 160, 160, 1)',
    // Звонок по решению отдельно — «в т. ч.» к звонку: тот же синий, глубже.
    call_in_progress_plan: 'rgba(125, 170, 230, 1)',
    call_in_progress_done: 'rgba(37, 99, 235, 1)',
    // Заявка с сайта — свой оттенок (лайм), не путается со звонком и презентацией.
    site_plan: 'rgba(190, 227, 110, 1)',
    site_done: 'rgba(132, 204, 22, 1)',
    presentation_plan: 'rgba(255, 215, 0, 1)',
    presentation_done: 'rgba(255, 140, 0, 1)',
    presentation_expired: 'rgba(255, 200, 0, 1)',
    presentation_pound: 'rgba(255, 180, 0, 1)',
    presentation_act_noresult_fail: 'rgba(255, 160, 0, 1)',
    presentation_uniq_plan: 'rgba(202, 176, 255, 1)',
    presentation_uniq_done: 'rgba(166, 110, 200, 1)',
    presentation_uniq_expired: 'rgba(180, 140, 220, 1)',
    presentation_uniq_pound: 'rgba(160, 120, 200, 1)',
    presentation_uniq_act_noresult_fail: 'rgba(140, 100, 180, 1)',
    presentation_contact_uniq_plan: 'rgb(255, 66, 163)',
    presentation_contact_uniq_done: 'rgb(255, 0, 140)',
    ev_offer_act_send: 'rgba(106, 180, 242, 1)',
    ev_offer_pres_act_send: 'rgba(48, 224, 226, 1)',
    ev_invoice_act_send: 'rgba(30, 178, 178, 1)',
    ev_invoice_pres_act_send: 'rgba(68, 213, 144, 1)',
    ev_contract_act_send: 'rgba(35, 186, 35, 1)',
    // Поставка — свой оттенок (тёмный циан) рядом с документами.
    ev_supply_done: 'rgba(14, 116, 144, 1)',
    ev_success_done: 'rgba(35, 186, 35, 1)',
    ev_fail_done: 'rgba(255, 96, 85, 1)',
    // Просрочено по задачам — свой тёмно-розовый, не путается с отказом.
    tasks_overdue: 'rgba(190, 18, 60, 1)',
    // Автоматические признаки: «Взято в работу» — бирюзовый (разрез —
    // оттенки), «На решение» — фиолетовый.
    taken_to_work: 'rgba(13, 148, 136, 1)',
    sent_to_decision: 'rgba(124, 58, 237, 1)',
};

/** Нейтральный серый для показателя, чьего кода фронт ещё не знает. */
export const NEUTRAL_ACTION_COLOR = 'rgba(176, 176, 176, 1)';

const isKnownActionCode = (innerCode: string): innerCode is StaticFilterInnerCode =>
    Object.hasOwn(ACTION_COLORS, innerCode);

/**
 * Резолв цвета показателя из темы: токен --kpi-action-<code> (см.
 * packages/ui/.../april-tokens.css), фолбэк — значение из словаря выше.
 * Canvas-чарты требуют готовую строку цвета, поэтому getComputedStyle.
 */
const resolveActionColor = (code: StaticFilterInnerCode, fallback: string): string => {
    if (typeof window === 'undefined') return fallback;
    const token = getComputedStyle(document.documentElement)
        .getPropertyValue(`--kpi-action-${code.replace(/_/g, '-')}`)
        .trim();
    return token || fallback;
};

/**
 * Цвет показателя отчёта по его коду — для чартов и легенды. Неизвестный
 * код (новая колонка бэка, которую фронт ещё не знает) — нейтральный серый:
 * колонка не остаётся без цвета и не берёт чужой.
 */
const colorOfStaticAction = (innerCode: string): string =>
    isKnownActionCode(innerCode)
        ? resolveActionColor(innerCode, ACTION_COLORS[innerCode])
        : NEUTRAL_ACTION_COLOR;

/**
 * Цвет показателя отчёта по его коду — для чартов и легенды. Подколонка —
 * оттенок цвета своей базовой колонки (светлее; разрез по типу клиента —
 * ещё светлее). Неизвестный код (новая колонка бэка, которую фронт ещё не
 * знает) — нейтральный серый: колонка не остаётся без цвета и не берёт чужой.
 */
export const colorOfAction = (innerCode: string): string =>
    isKpiBreakdownCode(innerCode)
        ? shadeColor(
              colorOfStaticAction(kpiBreakdownBaseCode(innerCode)),
              breakdownShadeFactor(innerCode),
          )
        : colorOfStaticAction(innerCode);
