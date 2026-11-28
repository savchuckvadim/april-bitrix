'use client';

import { UsersRound } from 'lucide-react';
import { ContactFormDialog } from '@workspace/crm-contacts/ui';
import { EmptyState } from '@workspace/april-ui/feedback';
import { Button } from '@workspace/ui/components/button';
import { PagePreloader } from '@/modules/shared';
import { useContactsScreen } from '../hooks/use-contacts-screen';
import { dialogDescription, dialogTitle } from '../lib/contacts-dialog.util';
import { ContactsHeader } from './ContactsHeader';
import { ContactsList } from './ContactsList';
import { ContactsNotice } from './ContactsNotice';
import { ContactsSummary } from './ContactsSummary';

/**
 * Страница «Контакты»: контакты сделки и компании без повторов, у каждого
 * пометка источника. До пяти контактов карточками, больше таблицей с правкой
 * в ячейках; создание и правка с признаками открываются в окне.
 */
export const ContactsWidget = () => {
    const screen = useContactsScreen();

    if (!screen.hasScope) {
        return (
            <div className="space-y-4">
                <ContactsHeader canCreate={false} onBack={screen.back} onCreate={screen.openCreate} />
                <EmptyState
                    layout="section"
                    icon={UsersRound}
                    title="Нет сделки и компании"
                    description="Контакты берутся из сделки и компании клиента: откройте конструктор из сделки."
                />
            </div>
        );
    }
    if (screen.isLoading) {
        return <PagePreloader text="Загрузка контактов..." />;
    }
    if (screen.isFailed) {
        return (
            <div className="space-y-4">
                <ContactsHeader canCreate={false} onBack={screen.back} onCreate={screen.openCreate} />
                <EmptyState
                    layout="section"
                    icon={UsersRound}
                    tone="warning"
                    title="Контакты не загружены"
                    description={screen.error ?? 'Проверьте доступ к Битриксу и повторите.'}
                    actions={<Button onClick={screen.reload}>Повторить</Button>}
                />
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <ContactsHeader canCreate onBack={screen.back} onCreate={screen.openCreate} />
            {screen.notice ? <ContactsNotice text={screen.notice} onDismiss={screen.dismissNotice} /> : null}
            <ContactsSummary
                countText={screen.countText}
                sourceParts={screen.sourceParts}
                gapParts={screen.gapParts}
                hiddenText={screen.hiddenText}
            />
            <ContactsList
                layout={screen.layout}
                contacts={screen.contacts}
                traitFields={screen.traitFields}
                busyIds={screen.busyIds}
                resetTokens={screen.resetTokens}
                onPatch={screen.patchContact}
                onEdit={screen.openEdit}
            />
            {screen.dialog ? (
                <ContactFormDialog
                    open
                    onOpenChange={open => (open ? undefined : screen.closeDialog())}
                    title={dialogTitle(screen.dialog)}
                    description={dialogDescription(screen.dialog)}
                    mode={screen.dialog.mode}
                    initial={screen.dialog.draft}
                    traitFields={screen.traitFields}
                    saving={screen.isSaving}
                    error={screen.formError}
                    onSubmit={screen.submitDialog}
                    onCancel={screen.closeDialog}
                />
            ) : null}
        </div>
    );
};
