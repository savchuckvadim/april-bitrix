'use client';

import { FieldCombobox } from '@workspace/april-ui/fields';
import { ALL_CLIENTS_PARAMS, useClients } from '@/modules/entities/client';
import { START_TEXT as TEXT } from '../../../consts/connect.const';
import type { StartFormState } from '../../../lib/hooks/use-start-form';
import { clientOptions } from '../../../lib/start-form';

/** Уже заведённая организация: поиск по названию, email или номеру. */
export const ExistingClientField = ({ state }: { state: StartFormState }) => {
    const { form, errors, change } = state;
    const clients = useClients(ALL_CLIENTS_PARAMS);

    return (
        <FieldCombobox
            id="connect-client"
            label={TEXT.client}
            options={clientOptions(clients.data ?? [])}
            value={form.clientId === null ? undefined : String(form.clientId)}
            onChange={value => change({ clientId: Number(value) }, 'client')}
            placeholder={
                clients.isLoading ? TEXT.clientsLoading : TEXT.clientPlaceholder
            }
            searchPlaceholder={TEXT.clientSearch}
            emptyText={TEXT.clientEmpty}
            disabled={clients.isLoading}
            error={
                errors.client ??
                (clients.isError ? TEXT.clientsFailed : undefined)
            }
        />
    );
};
