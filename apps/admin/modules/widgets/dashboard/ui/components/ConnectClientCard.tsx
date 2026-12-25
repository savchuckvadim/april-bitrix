import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { SectionCard } from '@workspace/april-ui/surfaces';
import { Button } from '@workspace/ui/components/button';
import { CONNECT_NEW_PATH } from '@/modules/entities/connect/consts/connect-routes.const';
import { GuideLink } from '@/modules/shared/ui/guide';
import {
    CONNECT_GUIDE_LINK,
    DASHBOARD_CONNECT_STEPS,
    DASHBOARD_TEXT,
} from '../../consts/dashboard.const';
import { ConnectClientStep } from './ConnectClientStep';

const TEXT = DASHBOARD_TEXT.connect;

/** Главный блок: четыре шага подключения клиента и «Новое подключение». */
export const ConnectClientCard = () => (
    <SectionCard title={TEXT.title} description={TEXT.description}>
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {DASHBOARD_CONNECT_STEPS.map((step, index) => (
                <ConnectClientStep
                    key={step.title}
                    number={index + 1}
                    step={step}
                />
            ))}
        </ol>
        <div className="flex flex-wrap items-center gap-4 pt-1">
            <Button asChild>
                <Link href={CONNECT_NEW_PATH}>
                    {TEXT.open}
                    <ArrowRight className="size-4" />
                </Link>
            </Button>
            <GuideLink link={CONNECT_GUIDE_LINK} />
        </div>
    </SectionCard>
);
