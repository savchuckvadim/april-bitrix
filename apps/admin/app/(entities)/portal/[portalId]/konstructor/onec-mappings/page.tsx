'use client';

import { useParams } from 'next/navigation';
import { OnecMappingsPanel } from '@/modules/entities/konstructor/onec-mappings';

export default function PortalKonstructorOnecMappingsPage() {
    const params = useParams<{ portalId: string }>();
    return <OnecMappingsPanel portalId={Number(params.portalId)} />;
}
