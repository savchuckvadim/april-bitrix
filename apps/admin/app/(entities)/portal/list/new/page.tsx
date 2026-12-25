'use client';

import { useRouter } from 'next/navigation';
import { PortalForm } from '@/modules/widgets/portal/portal-form';
import { useCreatePortal } from '@/modules/entities/portal';
import { CreatePortalDto, UpdatePortalDto } from '@workspace/nest-admin-api';

export default function NewPortalPage() {
    const router = useRouter();
    const createPortal = useCreatePortal();

    const handleSubmit = (data: CreatePortalDto) => {
        createPortal.mutate(data, {
            onSuccess: () => {
                router.push('/portal/list');
            },
        });
    };

    const handleCancel = () => {
        router.push('/portal/list');
    };

    return (
        <div className="container mx-auto py-8 max-w-2xl">
            <PortalForm
                mode="create"
                onSubmit={(data: CreatePortalDto | UpdatePortalDto) => handleSubmit(data as CreatePortalDto)}
                onCancel={handleCancel}
                isLoading={createPortal.isPending}
            />
        </div>
    );
}
