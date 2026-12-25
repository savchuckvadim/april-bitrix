'use client';

import { useParams } from 'next/navigation';
import { ConfirmEmailForm } from '@/modules/features/client-cabinet';

/**
 * Подтверждение почты по ссылке из письма:
 * https://bitrix.april-app.ru/auth/confirm-email/<токен>.
 */
export default function ConfirmEmailPage() {
    const params = useParams<{ token: string }>();
    return <ConfirmEmailForm token={params.token} />;
}
