import type { PortalAppSettingsBlock } from '@/modules/entities/portal/app-settings';
import { QUESTIONNAIRE_CODE, type QuestionnaireAppCode } from '../model';

const QUESTIONNAIRE_APPS: ReadonlySet<string> = new Set(
    Object.values(QUESTIONNAIRE_CODE.appCode),
);

const isQuestionnaireApp = (code: string): code is QuestionnaireAppCode =>
    QUESTIONNAIRE_APPS.has(code);

/**
 * Приложения, для которых заводят анкеты, — по блокам настроек портала:
 * своего реестра у анкет нет. Отдел сервиса анкеты не показывает, поэтому в
 * форме его не предлагаем: такую анкету никто бы не увидел.
 */
export const questionnaireAppCodes = (
    blocks: readonly PortalAppSettingsBlock[],
): QuestionnaireAppCode[] =>
    blocks.map(block => block.appCode).filter(isQuestionnaireApp);
