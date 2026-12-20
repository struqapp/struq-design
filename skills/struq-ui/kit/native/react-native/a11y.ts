// struq-ui native kit (React Native): a11y.ts
// Small accessibility helpers the kit components share: whether a screen reader is on (a hold button then answers a plain
// activation, D-126), and moving screen reader focus to a node (a takeover's dismiss twin gets the first focus, a closed sheet
// gives focus back to what opened it, D-162, D-267).

import { useEffect, useState, type ComponentRef, type RefObject } from "react";
import { AccessibilityInfo, findNodeHandle, type TextInput, type View } from "react-native";

/** What a ref to a View holds. In React Native 0.8x the View type is a component, so the instance type is its ComponentRef. */
export type ViewRef = ComponentRef<typeof View>;
/** The same for a TextInput, so a screen can move focus from one field to the next. */
export type InputRef = ComponentRef<typeof TextInput>;

export function useScreenReader(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let alive = true;
    void AccessibilityInfo.isScreenReaderEnabled().then((v) => {
      if (alive) setOn(v);
    });
    const sub = AccessibilityInfo.addEventListener("screenReaderChanged", setOn);
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);
  return on;
}

/** Moves screen reader focus to a node, if it is mounted. */
export function focusNode(ref: RefObject<ViewRef | null>): void {
  const tag = ref.current ? findNodeHandle(ref.current) : null;
  if (tag) AccessibilityInfo.setAccessibilityFocus(tag);
}
