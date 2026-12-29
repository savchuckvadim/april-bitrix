import { FC } from 'react';
import { Comment } from '@/modules/entities/EventComment';
import { ServiceSignalReport } from '@/modules/features/ServiceSiganal';

/** Открыт текст сигнала: комментарий рядом, без него отчёт не отправить. */
const SignalMenu: FC = () => (
    <>
        <ServiceSignalReport type="info" withClose={true} />
        <div className="w-full md:flex-1 md:min-w-[280px]">
            <Comment />
        </div>
    </>
);

export default SignalMenu;
