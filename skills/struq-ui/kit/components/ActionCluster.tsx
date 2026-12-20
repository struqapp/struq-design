// struq-ui kit: components/ActionCluster.tsx
// Implements D-234 (an object view's header holds one action cluster in a quiet frame: up to 3 related icon actions and
// the ObjectSwitcher; Close follows the cluster, then the global slot) and D-237 (icon-only, faint ink at rest, the
// accent on hover and focus). The frame is a hairline and radius 8. ObjectSwitcher is the kit Menu behind a
// "name · version" trigger with a chevron; it opens the versions and siblings of the object. Versions read "V" plus a
// number ("V4").

import type { ReactNode } from "react";
import { copy } from "./copy";
import { Icon } from "./Icon";
import { Menu, type MenuItem } from "./Menu";
import { useLocale } from "./util";

export type ActionClusterProps = {
  /** IconButtons and the ObjectSwitcher. */
  children: ReactNode;
};

export function ActionCluster({ children }: ActionClusterProps) {
  return (
    <div className="action-cluster" role="group" aria-label={copy[useLocale()].actionsFor} data-action-cluster="">
      {children}
    </div>
  );
}

export type ObjectSwitcherItem = { id: string; name: string; version: string };

export type ObjectSwitcherProps = {
  name: string;
  /** "V4": a V and a number. */
  version: string;
  items: readonly ObjectSwitcherItem[];
  onSelect(id: string): void;
};

export function ObjectSwitcher({ name, version, items, onSelect }: ObjectSwitcherProps) {
  const t = copy[useLocale()];
  const menu: MenuItem[] = items.map((it) => ({
    id: it.id,
    label: `${it.name} \u00b7 ${it.version}`,
    // Only the current version carries a glyph: the check. The names already say the rest (D-114, D-250).
    glyph: it.name === name && it.version === version ? "check" : undefined,
    run: () => onSelect(it.id),
  }));
  return (
    <Menu
      title={t.objectVersions}
      items={menu}
      trigger={
        <button type="button" className="ctl switcher" aria-label={`${name} \u00b7 ${version}`} data-object-switcher="">
          <span className="switcher-name t-body">{`${name} \u00b7 ${version}`}</span>
          <Icon glyph="chevron-down" size="md" />
        </button>
      }
    />
  );
}
