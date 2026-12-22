'use client';

import { Loader2 } from 'lucide-react';
import { GlassDialog } from '@workspace/april-ui';
import { Button } from '@workspace/ui/components/button';
import {
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@workspace/ui/components/dialog';
import { RqLookupNote } from '@/modules/entities/bx-rq';
import type { RqFromInnDialogModel } from '../model/types';
import { RqFromInnPartyCard } from './RqFromInnPartyCard';
import { RqFromInnPartyChoice } from './RqFromInnPartyChoice';
import { RqFromInnTypeChoice } from './RqFromInnTypeChoice';

export interface RqFromInnDialogProps {
    dialog: RqFromInnDialogModel;
}

/**
 * Окно «Реквизиты по ИНН»: найденное в реестре и выбор типа клиента. Данных
 * нет: пометка о ручном заполнении, «Продолжить» открывает новый реквизит с
 * ИНН. Тип клиента запишется в компанию до создания реквизита.
 */
export const RqFromInnDialog = ({ dialog }: RqFromInnDialogProps) => (
    <GlassDialog
        open
        onOpenChange={next => (next ? undefined : dialog.close())}
        size="sm"
        intensity="soft"
        cardClassName="gap-4"
    >
        <DialogHeader>
            <DialogTitle>Реквизиты по ИНН</DialogTitle>
            <DialogDescription>
                ИНН {dialog.inn} из компании. Тип клиента запишется в компанию: от него зависят реквизиты и
                документы.
            </DialogDescription>
        </DialogHeader>
        {dialog.partyChoices.length > 0 ? (
            <RqFromInnPartyChoice
                choices={dialog.partyChoices}
                value={dialog.partyValue}
                disabled={dialog.saving}
                onChange={dialog.selectParty}
            />
        ) : null}
        {dialog.party ? <RqFromInnPartyCard party={dialog.party} /> : null}
        {dialog.manualNote ? <RqLookupNote tone="info">{dialog.manualNote}</RqLookupNote> : null}
        {dialog.reason ? <RqLookupNote tone="info">{dialog.reason}</RqLookupNote> : null}
        <RqFromInnTypeChoice
            types={dialog.types}
            value={dialog.typeValue}
            hint={dialog.innHint}
            disabled={dialog.saving}
            onChange={dialog.selectType}
        />
        {dialog.mismatchNote ? <RqLookupNote tone="warning">{dialog.mismatchNote}</RqLookupNote> : null}
        {dialog.personNote ? <RqLookupNote tone="info">{dialog.personNote}</RqLookupNote> : null}
        {dialog.error ? <RqLookupNote tone="error">{dialog.error}</RqLookupNote> : null}
        <DialogFooter>
            <Button variant="outline" onClick={dialog.close} disabled={dialog.saving}>
                Отмена
            </Button>
            <Button onClick={dialog.submit} disabled={!dialog.canSubmit || dialog.saving}>
                {dialog.saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {dialog.submitLabel}
            </Button>
        </DialogFooter>
    </GlassDialog>
);
