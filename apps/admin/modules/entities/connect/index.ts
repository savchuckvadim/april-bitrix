/** Раздел «Подключение»: доска подключений и начало нового. */
export * from './model';
export {
    CONNECT_BOARD_PATH,
    CONNECT_NEW_PATH,
    connectNewHref,
    connectPortalHref,
} from './consts/connect-routes.const';
export { useConnectionBoard } from './lib/hooks/use-connection-board';
export { portalTitle, unfinishedPortals } from './lib/view/board.view';
export { ConnectBoardPage } from './ui/ConnectBoardPage/ConnectBoardPage';
export { ConnectStartPage } from './ui/ConnectStartPage/ConnectStartPage';
