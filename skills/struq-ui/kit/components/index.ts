// struq-ui kit: components/index.ts
// The public surface of the kit components. Import from here, never from a component file.

export { ActivityList, type ActivityEvent, type ActivityListProps } from "./ActivityList";
export { APPEARANCE_KEYS, defaultDensity, getDensity, getReducedMotion, getTheme, setDensity, setReducedMotion, setTheme, useAppearance, type Density, type Theme } from "./appearance";
export { ActionCluster, ObjectSwitcher, type ActionClusterProps, type ObjectSwitcherItem, type ObjectSwitcherProps } from "./ActionCluster";
export { AppShell, HeaderAction, HeaderSlot, useNavMode, useShell, type AppShellProps, type HeaderSlotName, type NavMode, type PaneRegistration } from "./AppShell";
export { InlineEdit, SaveLine, useAutosave, type InlineEditProps, type SaveStatus } from "./Autosave";
export { ARM_MS, AskTwiceButton, type AskTwiceButtonProps } from "./AskTwiceButton";
export { Avatar } from "./Avatar";
export { Banner, type BannerMeaning, type BannerProps } from "./Banner";
export { CapacityBar, type CapacityBarProps, type CapacitySegment } from "./CapacityBar";
export { Chip, type ChipProps } from "./Chip";
export { ArtifactCard, Composer, Thread, Turn, type ArtifactCardProps, type ComposerProps, type TurnAction, type TurnProps } from "./Conversation";
export { Button, type ButtonProps, type ButtonVariant } from "./Button";
export { Bars, ChartTwin, Heatmap, Line, Meter, Ring, Spark, SplitMeter, type BarItem, type BarsProps, type HeatmapProps, type LineMarker, type LinePoint, type LineProps, type LineReference, type LineSeries, type LineTarget, type MeterGood, type MeterProps, type RingShare, type SparkProps, type SplitSegment } from "./Charts";
export { changedAttr, useChangedKeys, useChangedMark } from "./changed";
export { CommandPalette, placeItem, type PaletteItem } from "./CommandPalette";
export { ChoiceGroup, Field, FoldsInToolbar, Segmented, Select, SettingsRow, SettingsSection, Switch, TextArea, type Choice, type FieldProps, type SegmentedProps, type SegmentOption, type SelectOption, type SelectProps, type SettingsRowProps, type SwitchProps, type TextAreaProps } from "./Controls";
export { SettingsActions, SettingsDangerButton, SettingsFieldRow, SettingsLayout, useSettingsTest, type SettingsFieldRowProps, type SettingsLayoutProps, type SettingsSectionItem, type SettingsTestResult } from "./SettingsLayout";
// The confirm takeover (D-267): ask with `await confirmHeavy({ ... })`, mount one ConfirmHeavyHost beside the Toaster.
export { confirmHeavy, defaultHeavy, type ConfirmHeavyOptions } from "./confirmHeavy";
export { ConfirmHeavyHost, ConfirmTakeover, TAKEOVER_ITEMS, type ConfirmTakeoverProps } from "./ConfirmTakeover";
export { copy, dismissLabel } from "./copy";
export { Dialog, type DialogProps } from "./Dialog";
export { FilterSelect, type FilterOption, type FilterSelectProps } from "./FilterSelect";
export { FoldContext, useFold, type Fold } from "./fold";
export { FitList, type FitListProps } from "./FitList";
export { Figure, type FigureProps } from "./Figure";
export { FreshnessControl, type FreshnessControlProps } from "./FreshnessControl";
export { haptic, hapticsEnabled, setHapticsEnabled, type WebHaptic } from "./haptics";
export { HoldButton, type HoldButtonProps, type HoldLevel } from "./HoldButton";
export { Icon, type IconProps, type IconSizeName } from "./Icon";
export { IconButton, type IconButtonProps } from "./IconButton";
export { Kbd } from "./Kbd";
export { KpiBand, KpiTwin, type KpiCell, type KpiDelta, type KpiMeter } from "./KpiBand";
export { canonKeys, comboParts, formatCombo, HelpSheet, isMac, KeyCaps, keyOf, runHeld, useKeys, type KeyDef, type KeyHandlers, type KeyId } from "./keys";
export { Menu, type MenuItem, type MenuProps } from "./Menu";
export { ObjectHead, type ObjectHeadProps } from "./ObjectHead";
export { isActive, splitTabs, visiblePlaces, type Place, type PlaceGroup } from "./nav";
export { PANEL_LIMITS, Panel, Tabs, type KeyFigure, type PanelAction, type PanelFrame, type PanelLink, type PanelProps, type PanelState, type PanelTab } from "./Panel";
export { RankList, RankRow, type RankItem } from "./RankList";
export { Popup, type PopupProps } from "./Popup";
export { RegistryProvider, useGlyph, useMeaning, useRegistry, useWord } from "./RegistryProvider";
// The registry and its types, so an app imports its meanings from one place (D-013, D-211).
export { createRegistry, defineMeanings, glyphOf, identityColour, initials, kitMeanings, registry as kitRegistry, validateRegistry, wordOf } from "../meanings";
export type { AliasMeaning, GlyphName, Kind, KitMeaningId, Locale, Meaning, MeaningId, MeaningInput, Registry, ResolvedMeanings, Slot, Tone, Words } from "../meanings";
export { EmptyState, ResultFace, type ResultAction, type ResultFaceProps, type ResultKind } from "./ResultFace";
export { readScrollFade, useScrollFade, type ScrollFade } from "./scrollFade";
export { Sheet, type SheetProps } from "./Sheet";
export { lineOf, ReadState, Skeleton, SkeletonRows, useDelayedFlag } from "./Skeleton";
export { Mark, StatusGlyph, type MarkProps, type StatusGlyphProps } from "./StatusGlyph";
export { SplitView, type SplitViewProps } from "./SplitView";
export { StatusShape } from "./StatusShape";
export { SwipeRow, type SwipeAction, type SwipeRowProps } from "./SwipeRow";
export { useFormat } from "./useFormat";
export { notify, keepNotificationsOpen, setKeepNotificationsOpen, Toaster, type ToasterProps } from "./Toaster";
export { notifyUndo, runUndo, undoDepth } from "./undo";
export { Wizard, type FieldErrors, type StepContext, type WizardProps, type WizardStep } from "./Wizard";
export { Tooltip, TooltipProvider, type TooltipProps } from "./Tooltip";
export { cx, LocaleProvider, useCoarsePointer, useFinePointer, useLocale, useMedia, useResolvedTheme, useSheetMode, wordCount } from "./util";
// The desktop layer (D-254, D-255): list with inspector, right-click menus, the action registry, bulk bar.
export * from "./desktop";
// The auth screens (D-271 to D-274): layouts, the stage, the form parts and the sign-in reveal.
export * from "./auth";
