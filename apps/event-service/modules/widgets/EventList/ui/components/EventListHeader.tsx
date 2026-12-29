import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { SkapImportControls } from '@workspace/skap';
import { getResultMenu } from '@/modules/widgets/EventItem';
import { EventItemResultType } from '@/modules/widgets/EventItem/model/EventItemSlice';
import { AButton } from '@workspace/april-ui';
import { RefreshCcw } from 'lucide-react';
import { motion } from 'framer-motion';
import { reloadApp } from '@/modules/app/model/thunk/AppThunk';

const EventListHeader = () => {
    const dispatch = useAppDispatch();
    const domain = useAppSelector(state => state.app.domain);

    const create = () => dispatch(getResultMenu(EventItemResultType.NEW, null));

    const reload = () => dispatch(reloadApp());

    return (
        <div className="mt-2 flex w-full items-center justify-between">
            <div className="flex items-center gap-3">
                <motion.div
                    whileTap={{ scale: 0.9 }}
                    onClick={reload}
                    className="cursor-pointer text-muted-foreground hover:text-foreground"
                >
                    <RefreshCcw className="h-4 w-4" />
                </motion.div>

                <SkapImportControls domain={domain} />
            </div>

            <div className="flex items-end justify-end">
                <div className="ms-2">
                    <AButton
                        title="+ создать"
                        align="center"
                        color="blue"
                        size="medium"
                        clickHendler={create}
                        isActive={true}
                    />
                </div>
            </div>
        </div>
    );
};

export default EventListHeader;
