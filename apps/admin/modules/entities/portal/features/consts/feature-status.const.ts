import type { Tone } from '@workspace/april-ui/tones';
import type { FeatureStatus, RequirementStatus } from '../model';

/** Подпись и цвет значка статуса. */
export interface StatusView {
    label: string;
    tone: Tone;
}

export const FEATURE_STATUS_VIEW: Record<FeatureStatus, StatusView> = {
    ready: { label: 'готова', tone: 'success' },
    partial: { label: 'частично', tone: 'warning' },
    off: { label: 'не включена', tone: 'neutral' },
    unknown: { label: 'нет данных', tone: 'muted' },
};

/**
 * `unknown` у требования — сервер его не проверяет (группа настроек без
 * общего переключателя): это не пропажа данных, поэтому «не проверяется».
 */
export const REQUIREMENT_STATUS_VIEW: Record<RequirementStatus, StatusView> = {
    ok: { label: 'готово', tone: 'success' },
    todo: { label: 'нужно сделать', tone: 'warning' },
    unknown: { label: 'не проверяется', tone: 'muted' },
};
