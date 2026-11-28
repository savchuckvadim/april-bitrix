'use client';

import { ArrowLeft, Plus } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import { ScreenHeader } from '@/modules/shared';

export interface ContactsHeaderProps {
    /** Новый контакт доступен, когда контакты загружены. */
    canCreate: boolean;
    onBack: () => void;
    onCreate: () => void;
}

/** Заголовок страницы «Контакты»: назад и новый контакт. */
export const ContactsHeader = ({ canCreate, onBack, onCreate }: ContactsHeaderProps) => (
    <ScreenHeader
        title="Контакты"
        description="Люди клиента: контакты сделки и компании без повторов, с признаками для отчёта о поставке."
        actions={
            <>
                <Button variant="ghost" onClick={onBack}>
                    <ArrowLeft aria-hidden />
                    Назад
                </Button>
                <Button onClick={onCreate} disabled={!canCreate}>
                    <Plus aria-hidden />
                    Новый контакт
                </Button>
            </>
        }
    />
);
