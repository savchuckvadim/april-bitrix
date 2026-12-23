// Последние цифры из браузера: при повторном открытии тот же период, тот же
// пользователь и портал показываются сразу — с подписью «Цифры на … —
// обновляем…», свежий расчёт идёт всегда и молча их заменяет. Неудачный
// расчёт виден («Не удалось обновить…»). Не работает на публичной ссылке и в
// «Смотреть как…»; снимок старше 7 суток не показывается. Слайс и listeners
// стор подключает прямыми путями (model/…).
export { SnapshotNote } from './ui/SnapshotNote';
export { selectIsSnapshotShown } from './model/report-snapshot.selectors';
export type { SnapshotNoteScope } from './lib/snapshot-note.util';
