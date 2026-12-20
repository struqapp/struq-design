// struq-ui native kit (React Native): ExampleScreen.tsx
// A short screen built only from the kit: a panel with two KPI tiles and a list, a heavy delete that opens the takeover, an undo
// toast and a sheet. Copy it as a starting point. It is typechecked with the kit, so it stays honest.

import { useRef, useState } from "react";
import { ScrollView, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import type { ViewRef } from "./a11y";
import { Button, ConfirmHeavyHost, StruqThemeProvider, KpiTile, ListRow, Panel, Sheet, ToastHost, confirmHeavy, notify, useStruqTheme } from "./index";

function Screen() {
  const { c } = useStruqTheme();
  const [sheet, setSheet] = useState(false);
  const opener = useRef<ViewRef>(null);
  return (
    <View style={{ flex: 1, backgroundColor: c["surface-0"] }}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
        <Panel title="Openstaande facturen" glyph="receipt" meta="vs vorige maand" link={{ label: "Open facturen", onPress: () => undefined }}>
          <KpiTile label="Openstaand" glyph="receipt" value="€ 14.200" delta={{ text: "+3,0%", direction: "up", good: false }} spark={[3, 4, 4, 6, 5, 8, 9]} sparkLabel="Laatste zeven dagen" caption="12 facturen" />
          <KpiTile label="Betaald" glyph="done" value="27" meter={{ value: 27, limit: 30, good: "up" }} caption="27 van 30" />
          <ListRow primary="Factuur 1042" meta="Website Vermeer" status="late" time="5 min" onPress={() => undefined} />
          <ListRow primary="Factuur 1041" meta="Studio Noord" status="done" time="gisteren" separator={false} onPress={() => undefined} />
        </Panel>
        <Button
          label="Project verwijderen"
          glyph="delete"
          danger
          buttonRef={opener}
          onPress={async () => {
            const ok = await confirmHeavy({ title: "Project Website verwijderen?", consequence: "Alle taken en bestanden gaan mee.", items: ["Taken (42)", "Bestanden (118)", "Facturen (9)"], total: 12, confirmLabel: "Project verwijderen" });
            if (ok) notify.undo("Project verwijderd", () => undefined);
          }}
        />
        <Button label="Filters" glyph="settings" onPress={() => setSheet(true)} />
      </ScrollView>
      <Sheet open={sheet} onOpenChange={setSheet} title="Filters" returnFocusTo={opener}>
        <View />
      </Sheet>
      <ToastHost />
      <ConfirmHeavyHost />
    </View>
  );
}

export function ExampleApp() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StruqThemeProvider>
          <Screen />
        </StruqThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
