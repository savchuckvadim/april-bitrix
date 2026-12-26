import { customAxios } from '@workspace/nest-admin-api';
import { MAIL_API } from '../../consts/mail-settings.const';
import type { MailSettingsStatus, MailSettingsUpdate, MailTestResult } from '../../model';

/** Настройки почты вендора: пути руками поверх общего `customAxios`. */
export class MailSettingsHelper {
    status(): Promise<MailSettingsStatus> {
        return customAxios<MailSettingsStatus>({ url: MAIL_API, method: 'GET' });
    }

    save(data: MailSettingsUpdate): Promise<MailSettingsStatus> {
        return customAxios<MailSettingsStatus>({ url: MAIL_API, method: 'PUT', data });
    }

    /** Убрать настройки из админки: дальше действуют настройки сервера. */
    reset(): Promise<MailSettingsStatus> {
        return customAxios<MailSettingsStatus>({ url: MAIL_API, method: 'DELETE' });
    }

    test(email: string): Promise<MailTestResult> {
        return customAxios<MailTestResult>({
            url: `${MAIL_API}/test`,
            method: 'POST',
            data: { email },
        });
    }
}
