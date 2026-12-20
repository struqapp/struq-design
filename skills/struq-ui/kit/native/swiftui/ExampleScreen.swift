// struq-ui native kit (SwiftUI): ExampleScreen.swift
// A short screen built only from the kit: a panel with a KPI tile and a list, a heavy delete that opens the takeover, an undo toast and
// a sheet. Copy it as a starting point. Not compiled in this repo (see platforms.md section 11); read it as the usage contract.

import SwiftUI

struct StruqExampleScreen: View {
    @Environment(\.colorScheme) private var scheme
    @State private var filters = false
    @State private var asking = false
    @State private var edited = false

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: StruqTokens.Gap.panel) {
                StruqPanel(title: "Openstaande facturen", glyph: "receipt", meta: "vs vorige maand", link: StruqPanelLink(label: "Open facturen") {}) {
                    StruqKpiTile(
                        label: "Openstaand", glyph: "receipt", value: "€ 14.200",
                        delta: StruqKpiDelta(text: "+3,0%", direction: .up, good: false),
                        spark: [3, 4, 4, 6, 5, 8, 9], sparkLabel: "Laatste zeven dagen", caption: "12 facturen"
                    )
                    StruqKpiTile(
                        label: "Betaald", glyph: "done", value: "27",
                        meter: StruqKpiTile.MeterSpec(value: 27, limit: 30, good: .floor), caption: "27 van 30"
                    )
                    StruqListRow(primary: "Factuur 1042", meta: "Website Vermeer", status: "late", time: "5 min", onTap: {})
                    StruqListRow(primary: "Factuur 1041", meta: "Studio Noord", status: "done", time: "gisteren", separator: false, onTap: {})
                }
                StruqButton(label: "Project verwijderen", glyph: "delete", danger: true) { asking = true }
                StruqButton(label: "Filters", glyph: "settings") { filters = true }
            }
            .padding(StruqTokens.Space.s4)
        }
        .background(StruqTokens.Colors.surface0.resolved(for: scheme))
        .struqConfirmTakeover(
            isPresented: $asking,
            request: StruqConfirmRequest(
                title: "Project Website verwijderen?",
                consequence: "Alle taken en bestanden gaan mee.",
                items: ["Taken (42)", "Bestanden (118)", "Facturen (9)"],
                total: 12,
                confirmLabel: "Project verwijderen"
            )
        ) {
            StruqToastCenter.shared.undo("Project verwijderd") { /* restore it */ }
        }
        .struqSheet(isPresented: $filters, title: "Filters", dirty: edited) {
            Toggle("Alleen mijn facturen", isOn: $edited)
        }
        .struqToastHost()
    }
}

@main
struct StruqExampleApp: App {
    var body: some Scene {
        WindowGroup {
            StruqExampleScreen()
                .struqTheme(StruqTheme(density: .touch, locale: .nl, variableFont: true))
        }
    }
}
