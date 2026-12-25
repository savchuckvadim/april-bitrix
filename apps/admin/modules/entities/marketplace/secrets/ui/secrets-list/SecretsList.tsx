'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { AppSecretDto } from '@workspace/nest-admin-api';
import { Button } from '@workspace/ui/components/button';
import { ConfirmDialog } from '@/modules/shared';
import { Plus } from 'lucide-react';
import { DEFAULT_SECRET_KIND } from '../../consts/secret-kind.const';
import { useDeleteSecret, useSecrets } from '../../lib/hooks/use-secrets';
import { filterSecretsByKind, type SecretKind } from '../../lib/secret-kind';
import { SecretKindSwitch } from '../secret-kind-switch';
import { SecretsTable } from '../secrets-table';

/**
 * «Ключи приложений»: client_id и client_secret локальных приложений порталов
 * либо общие ключи — по переключателю; добавление, изменение и удаление.
 */
export function SecretsList() {
    const router = useRouter();
    const { data, isLoading } = useSecrets();
    const deleteSecret = useDeleteSecret();

    const [kind, setKind] = React.useState<SecretKind>(DEFAULT_SECRET_KIND);
    const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false);
    const [secretToDelete, setSecretToDelete] = React.useState<string | null>(null);

    const handleEdit = (secret: AppSecretDto) => {
        router.push(`/marketplace/secrets/${secret.code}/edit`);
    };

    const handleDelete = (secret: AppSecretDto) => {
        setSecretToDelete(secret.code);
        setDeleteDialogOpen(true);
    };

    const confirmDelete = () => {
        if (secretToDelete) {
            deleteSecret.mutate(secretToDelete, {
                onSuccess: () => {
                    setDeleteDialogOpen(false);
                    setSecretToDelete(null);
                },
            });
        }
    };

    return (
        <>
            <div className="flex items-center justify-between mb-4">
                <h1 className="text-3xl font-bold">Ключи приложений</h1>
                <Button onClick={() => router.push('/marketplace/secrets/new')}>
                    <Plus className="w-4 h-4" />
                    Добавить
                </Button>
            </div>

            <div className="mb-4">
                <SecretKindSwitch value={kind} onChange={setKind} />
            </div>

            <SecretsTable
                data={filterSecretsByKind(Array.isArray(data) ? data : [], kind)}
                isLoading={isLoading}
                onEdit={handleEdit}
                onDelete={handleDelete}
            />

            <ConfirmDialog
                open={deleteDialogOpen}
                onOpenChange={setDeleteDialogOpen}
                title="Удалить ключи приложения?"
                description={`Запись «${secretToDelete ?? ''}» будет удалена. Рефреш токенов перейдёт на env-фолбэк (или начнёт падать с понятной ошибкой).`}
                onConfirm={confirmDelete}
                confirmLabel="Удалить"
                variant="destructive"
                isLoading={deleteSecret.isPending}
            />
        </>
    );
}
