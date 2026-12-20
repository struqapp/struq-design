// struq-ui kit: components/desktop/index.ts
// The desktop layer (D-254, D-255, D-260): the working surface (a list with an inspector) with its context above it (figures
// and next actions), the one action registry, right-click menus, the bulk bar and the record page. Importing it brings its styles, so an app that uses any of it gets them.
// components/index.ts re-exports this folder; import from there, never from a file in here.

import "./desktop.css";

export { actionMenuItems, type ActionMenuOptions } from "./actionMenu";
export { BULK_FROM, BULK_VISIBLE, BulkBar, type BulkBarProps } from "./BulkBar";
export { ContextMenu, type ContextMenuProps } from "./ContextMenu";
export { desktopCopy, type DesktopStrings } from "./copy";
export { CARD_STATES, EntityCards, type EntityCardsProps, type EntityCardsState } from "./EntityCards";
export { FilterMenu, type FilterGroup, type FilterMenuProps } from "./FilterMenu";
export { LIST_MIN_ROWS, ListContext, useListRoom, type ListContextProps } from "./ListContext";
export { NEXT_ROWS, NextList, NextRow, type NextListProps, type NextRowProps } from "./NextList";
export { RECORD_FACTS, RecordPage, type RecordFact, type RecordPageProps, type RecordPager, type RecordTab } from "./RecordPage";
export { patternsCopy, type PatternStrings } from "./patternsCopy";
export { Reader, type ReaderProps, type ReaderSource, type ReaderState } from "./Reader";
export { ListInspector, type ListInspectorProps } from "./ListInspector";
export { ListView, VIRTUALISE_ABOVE, type ListColumn, type ListStatusColumn, type ListViewProps, type ListViewState } from "./ListView";
export { clickSort, cycleSort, sortRows, type ListSort, type SortValue } from "./sort";
export { WeekAgenda, type AgendaEvent, type AgendaPerson, type WeekAgendaProps, type WeekAgendaState } from "./WeekAgenda";
export { between, useListSelection, type ListSelection, type SelectMode } from "./useListSelection";
// The action registry lives in the key table (keys.tsx) because an action is a key binding with a label.
export {
  ACTION_SECTIONS,
  actionReason,
  appliesTo,
  reportAction,
  runAction,
  runHeld,
  useActions,
  useActiveActions,
  type Action,
  type ActionApplies,
  type ActionSection,
  type ActionResult,
  type BoundAction,
  type UseActionsOptions,
} from "../keys";
export { resolveItems, type MenuItems } from "../Menu";
