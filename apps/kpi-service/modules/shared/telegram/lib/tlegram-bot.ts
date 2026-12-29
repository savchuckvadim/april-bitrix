import { EnumTelegramApp, ITelegramBotDto } from '../type/telegram.type';
import { TelegramHelper } from './api/telegram-helper';

const telegramHelper = new TelegramHelper();

/** Уведомления в Telegram — через бэк kpi-report-service. */
export const telegramSendMessage = async (dto: ITelegramBotDto) => {
    try {
        await telegramHelper.send({
            app: EnumTelegramApp.KPI_SALES,
            text: dto.text,
            domain: dto.domain,
            userId: dto.userId,
        });
    } catch (error) {
        console.error('telegram send error:', error);
    }
};
