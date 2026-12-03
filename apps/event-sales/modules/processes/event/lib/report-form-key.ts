import type { RootState } from '@/modules/app/model/store';
import { presentationReportEventKey } from '@/modules/features/AfterPresentation/lib/check-presentation.event-key';

/**
 * Чья форма отчёта сейчас открыта: дело и клиент. `null` — формы нет
 * (менеджер на списке). Отправка, ждавшая сеть, сверяет ключ до и после
 * ожидания: сменился — продолжать по уже чужому стейту нельзя.
 */
export const reportFormKey = (state: RootState): string | null =>
    state.eventItemMenu.isActive ? presentationReportEventKey(state) : null;
