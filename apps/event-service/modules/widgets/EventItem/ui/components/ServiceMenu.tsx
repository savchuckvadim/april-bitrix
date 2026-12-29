import { FC } from 'react';
import { Comment } from '@/modules/entities/EventComment';
import { PlanService } from '@/modules/entities/EventPlan';
import { useTask } from '@/modules/entities/EventServiceTask';
import { ServiceResults } from '@/modules/entities/ServiceResults/ui/ServiceResults';
import { ServiceSignalReport } from '@/modules/features/ServiceSiganal';

interface ServiceMenuProps {
    isSmallDisplay: boolean;
}

const AREA = 'w-full md:flex-1 md:min-w-[280px]';

const ServiceMenu: FC<ServiceMenuProps> = ({ isSmallDisplay }) => {
    const { isSS } = useTask();

    return (
        <>
            <div className={AREA}>
                <ServiceResults />
                {isSS && (
                    <div className="mt-2">
                        <ServiceSignalReport
                            type="checkList"
                            withClose={false}
                        />
                    </div>
                )}
                {!isSS && (
                    <div className="mt-2">
                        <Comment />
                    </div>
                )}
            </div>

            <div className={AREA}>
                <PlanService />
                {isSS && !isSmallDisplay && (
                    <div className="mt-2">
                        <Comment />
                    </div>
                )}
            </div>
        </>
    );
};

export default ServiceMenu;
