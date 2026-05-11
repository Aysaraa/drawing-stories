/**
 * PDF report template using @react-pdf/renderer.
 * Rendered server-side via /api/drawings/[drawingId]/pdf route.
 */
import {
  Document,
  Page,
  Text,
  View,
  Image,
  StyleSheet,
  Font,
} from '@react-pdf/renderer'
import type { AnalysisReport } from '@/lib/ai/prompts/analysis-v1'

// ─── Fonts ────────────────────────────────────────────────────────────────────
// Use built-in Helvetica — no external font loading needed
Font.register({
  family: 'Helvetica',
  fonts: [
    { src: 'Helvetica' },
    { src: 'Helvetica-Bold', fontWeight: 700 },
    { src: 'Helvetica-Oblique', fontStyle: 'italic' },
  ],
})

// ─── Palette ──────────────────────────────────────────────────────────────────
const C = {
  violet:      '#7c3aed',
  violetLight: '#ede9fe',
  indigo:      '#4f46e5',
  indigoLight: '#eef2ff',
  emerald:     '#059669',
  emeraldLight:'#d1fae5',
  amber:       '#d97706',
  amberLight:  '#fef3c7',
  blue:        '#2563eb',
  blueLight:   '#dbeafe',
  rose:        '#e11d48',
  roseLight:   '#ffe4e6',
  gray900:     '#111827',
  gray700:     '#374151',
  gray500:     '#6b7280',
  gray300:     '#d1d5db',
  gray100:     '#f3f4f6',
  white:       '#ffffff',
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  page: {
    fontFamily: 'Helvetica',
    backgroundColor: C.white,
    paddingTop: 0,
    paddingBottom: 32,
    paddingHorizontal: 0,
    fontSize: 9,
    color: C.gray700,
  },

  // Cover header
  header: {
    backgroundColor: C.violet,
    paddingTop: 28,
    paddingBottom: 24,
    paddingHorizontal: 36,
    marginBottom: 0,
  },
  headerApp: { fontSize: 9, color: 'rgba(255,255,255,0.65)', fontWeight: 700, letterSpacing: 2, marginBottom: 6 },
  headerTitle: { fontSize: 22, color: C.white, fontWeight: 700, marginBottom: 4 },
  headerMeta: { fontSize: 9, color: 'rgba(255,255,255,0.7)' },

  // Drawing image
  drawingWrap: { marginHorizontal: 36, marginTop: 20, marginBottom: 20, borderRadius: 8, overflow: 'hidden', backgroundColor: C.gray100 },
  drawingImg: { width: '100%', maxHeight: 220, objectFit: 'contain' },

  // Content container
  content: { paddingHorizontal: 36 },

  // Section
  section: { marginBottom: 16, borderRadius: 8, overflow: 'hidden' },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 8 },
  sectionLabel: { fontSize: 7, fontWeight: 700, letterSpacing: 1.5, textTransform: 'uppercase' },
  sectionTitle: { fontSize: 13, fontWeight: 700, color: C.gray900, paddingHorizontal: 14, paddingBottom: 10, paddingTop: 2 },
  sectionBody: { paddingHorizontal: 14, paddingBottom: 14 },

  // At a Glance
  glanceCard: { borderRadius: 8, backgroundColor: C.violet, padding: 16, marginBottom: 14 },
  glanceLabel: { fontSize: 7, color: 'rgba(255,255,255,0.65)', fontWeight: 700, letterSpacing: 2, marginBottom: 8 },
  glanceTitle: { fontSize: 14, color: C.white, fontWeight: 700, marginBottom: 12 },
  glanceItem: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 6, padding: 10, marginBottom: 6 },
  glanceNum: { fontSize: 9, fontWeight: 700, color: C.white, width: 18 },
  glanceText: { fontSize: 9, color: 'rgba(255,255,255,0.93)', flex: 1, lineHeight: 1.5 },

  // Visual snapshot
  snapshotGrid: { flexDirection: 'row', gap: 6, marginBottom: 10 },
  snapshotBadge: { flex: 1, backgroundColor: C.indigoLight, borderRadius: 6, padding: 8, alignItems: 'center' },
  snapshotBadgeLabel: { fontSize: 7, color: C.indigo, fontWeight: 700, letterSpacing: 1, marginBottom: 3 },
  snapshotBadgeValue: { fontSize: 8, color: '#3730a3', fontWeight: 700 },
  atmosphereBox: { backgroundColor: C.indigoLight, borderRadius: 6, padding: 10, marginTop: 6 },
  atmosphereLabel: { fontSize: 7, color: C.indigo, fontWeight: 700, letterSpacing: 1, marginBottom: 3 },
  atmosphereValue: { fontSize: 9, color: '#3730a3', fontWeight: 700 },

  // Color swatches
  swatchRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  swatchItem: { alignItems: 'center', width: 48 },
  swatchCircle: { width: 20, height: 20, borderRadius: 10, marginBottom: 3, borderWidth: 1, borderColor: C.gray300 },
  swatchLabel: { fontSize: 7, color: C.gray500, textAlign: 'center' },

  // Pill tags
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  tag: { borderRadius: 99, paddingHorizontal: 8, paddingVertical: 3, fontSize: 8 },
  tagAmber: { backgroundColor: C.amberLight, color: '#92400e' },
  tagGray: { backgroundColor: C.gray100, color: C.gray700 },
  tagOutline: { borderWidth: 1, borderColor: C.gray300, color: C.gray700 },

  // Body text
  bodyText: { fontSize: 9, lineHeight: 1.6, color: C.gray700, marginBottom: 8 },

  // Developmental context
  devBox: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: C.blueLight, borderRadius: 6, padding: 10, marginTop: 8 },
  devLabel: { fontSize: 7, color: C.blue, fontWeight: 700, letterSpacing: 1, marginBottom: 2 },
  devText: { fontSize: 9, color: '#1e3a8a', lineHeight: 1.5 },

  // Strength card
  strengthCard: { marginBottom: 10, borderRadius: 6, overflow: 'hidden' },
  strengthHeader: { flexDirection: 'row', alignItems: 'center', padding: 10 },
  strengthName: { fontSize: 10, fontWeight: 700, color: C.white, flex: 1 },
  strengthEvidence: { fontSize: 9, color: C.gray700, lineHeight: 1.5, paddingHorizontal: 10, paddingVertical: 6 },
  celebrateBox: { backgroundColor: C.gray100, borderRadius: 6, margin: 10, marginTop: 0, padding: 8 },
  celebrateLabel: { fontSize: 7, color: C.gray500, fontWeight: 700, letterSpacing: 1, marginBottom: 2 },
  celebrateText: { fontSize: 9, color: C.gray700, fontStyle: 'italic', lineHeight: 1.5 },

  // Conversation
  convCard: { backgroundColor: C.blueLight, borderRadius: 6, padding: 10, marginBottom: 8 },
  convNum: { fontSize: 7, color: C.blue, fontWeight: 700, marginBottom: 4 },
  convQuestion: { fontSize: 10, color: '#1e3a8a', fontWeight: 700, lineHeight: 1.5, marginBottom: 6 },
  convRowLabel: { fontSize: 7, color: C.blue, fontWeight: 700, letterSpacing: 1, marginBottom: 2 },
  convRowText: { fontSize: 9, color: '#1e40af', lineHeight: 1.5 },

  // Activity
  actCard: { backgroundColor: C.amberLight, borderRadius: 6, padding: 10, marginBottom: 8 },
  actName: { fontSize: 10, color: '#92400e', fontWeight: 700, marginBottom: 4 },
  actDesc: { fontSize: 9, color: '#78350f', lineHeight: 1.5, marginBottom: 8 },
  actLabel: { fontSize: 7, color: C.amber, fontWeight: 700, letterSpacing: 1, marginBottom: 4 },
  actMaterials: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginBottom: 8 },
  actMaterial: { fontSize: 7, backgroundColor: C.white, borderRadius: 99, paddingHorizontal: 6, paddingVertical: 2, color: '#92400e' },
  actStep: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 4 },
  actStepNum: { fontSize: 8, color: C.amber, fontWeight: 700, width: 16 },
  actStepText: { fontSize: 8, color: '#78350f', flex: 1, lineHeight: 1.5 },

  // Try next
  techCard: { backgroundColor: C.violetLight, borderRadius: 6, padding: 10, flex: 1 },
  techName: { fontSize: 10, color: '#4c1d95', fontWeight: 700, marginBottom: 4 },
  techWhy: { fontSize: 9, color: '#5b21b6', lineHeight: 1.5, marginBottom: 6 },
  techHowLabel: { fontSize: 7, color: C.violet, fontWeight: 700, letterSpacing: 1, marginBottom: 3 },
  techHow: { fontSize: 9, color: '#4c1d95', lineHeight: 1.5 },

  // Keepsake
  keepCard: { borderWidth: 1, borderColor: C.gray300, borderRadius: 8, padding: 20, marginTop: 4 },
  keepLabel: { fontSize: 7, color: C.rose, fontWeight: 700, letterSpacing: 2, marginBottom: 8 },
  keepText: { fontSize: 11, color: C.gray700, fontStyle: 'italic', lineHeight: 1.6 },

  // Footer
  footer: { marginTop: 24, paddingHorizontal: 36, borderTopWidth: 1, borderTopColor: C.gray300, paddingTop: 10 },
  footerText: { fontSize: 7, color: C.gray500, textAlign: 'center', lineHeight: 1.5 },

  // Row helper
  row: { flexDirection: 'row', gap: 10 },
})

// ─── Helpers ──────────────────────────────────────────────────────────────────

function SectionWrap({
  color, labelColor, label, title, children,
}: { color: string; labelColor: string; label: string; title: string; children: React.ReactNode }) {
  return (
    <View style={[s.section, { borderWidth: 1, borderColor: color }]}>
      <View style={[s.sectionHeader, { backgroundColor: color }]}>
        <Text style={[s.sectionLabel, { color: labelColor }]}>{label}</Text>
      </View>
      <View style={{ backgroundColor: C.white, padding: 14 }}>
        <Text style={s.sectionTitle}>{title}</Text>
        {children}
      </View>
    </View>
  )
}

// ─── PDF Document ─────────────────────────────────────────────────────────────

export interface DrawingReportPDFProps {
  report: AnalysisReport
  drawingImageBase64: string
  drawingMimeType: string
  childName?: string
  uploadedAt: string
  appName?: string
}

export function DrawingReportPDF({
  report,
  drawingImageBase64,
  drawingMimeType,
  childName,
  uploadedAt,
  appName = 'Drawing Stories',
}: DrawingReportPDFProps) {
  const strengthGradients = [C.emerald, C.violet, C.amber]
  const strengthLights = [C.emeraldLight, C.violetLight, C.amberLight]
  const strengthTextColors = ['#064e3b', '#4c1d95', '#78350f']

  return (
    <Document
      title={`Drawing Report${childName ? ` — ${childName}` : ''}`}
      author={appName}
      subject="Child Drawing Analysis Report"
    >
      <Page size="A4" style={s.page}>

        {/* ── Header ── */}
        <View style={s.header}>
          <Text style={s.headerApp}>{appName.toUpperCase()}</Text>
          <Text style={s.headerTitle}>Drawing Analysis Report</Text>
          <Text style={s.headerMeta}>
            {childName ? `${childName} · ` : ''}{uploadedAt}
          </Text>
        </View>

        {/* ── Drawing image ── */}
        {drawingImageBase64 && (
          <View style={s.drawingWrap}>
            {/* @react-pdf Image doesn't use alt prop — decorative */}
            <Image
              src={`data:${drawingMimeType};base64,${drawingImageBase64}`}
              style={s.drawingImg}
            /> {/* eslint-disable-line jsx-a11y/alt-text */}
          </View>
        )}

        <View style={s.content}>

          {/* ── 1. At a Glance ── */}
          <View style={s.glanceCard}>
            <Text style={s.glanceLabel}>AT A GLANCE</Text>
            <Text style={s.glanceTitle}>3 things to notice</Text>
            {report.atAGlance.map((item, i) => (
              <View key={i} style={s.glanceItem}>
                <Text style={s.glanceNum}>{i + 1}.</Text>
                <Text style={s.glanceText}>{item}</Text>
              </View>
            ))}
          </View>

          {/* ── 2. Developmental Context ── */}
          <SectionWrap color={C.blueLight} labelColor={C.blue} label="DEVELOPMENTAL CONTEXT" title="About drawings at this age">
            <Text style={s.bodyText}>{report.developmentalContext.ageNote}</Text>
            <View style={s.devBox}>
              <View style={{ flex: 1 }}>
                <Text style={s.devLabel}>WHERE THIS DRAWING STANDS</Text>
                <Text style={s.devText}>{report.developmentalContext.whereTheyAre}</Text>
              </View>
            </View>
          </SectionWrap>

          {/* ── 3. Visual Snapshot ── */}
          <SectionWrap color={C.indigoLight} labelColor={C.indigo} label="VISUAL SNAPSHOT" title="Colors & composition">
            <Text style={[s.bodyText, { fontSize: 7, color: C.gray500, fontWeight: 700, letterSpacing: 1, marginBottom: 6 }]}>
              COLOR PALETTE
            </Text>
            <View style={s.swatchRow}>
              {report.visualSnapshot.colorPalette.slice(0, 6).map((c) => (
                <View key={c} style={s.swatchItem}>
                  <View style={[s.swatchCircle, { backgroundColor: c }]} />
                  <Text style={s.swatchLabel}>{c}</Text>
                </View>
              ))}
            </View>
            <View style={s.snapshotGrid}>
              {[
                ['Color variety', report.visualSnapshot.colorVariety],
                ['Detail level', report.visualSnapshot.detailLevel],
                ['Page coverage', report.visualSnapshot.pageCoverage],
                ['Layout', report.visualSnapshot.compositionStyle.replace(/-/g, ' ')],
              ].map(([label, value]) => (
                <View key={label} style={s.snapshotBadge}>
                  <Text style={s.snapshotBadgeLabel}>{label}</Text>
                  <Text style={s.snapshotBadgeValue}>{value}</Text>
                </View>
              ))}
            </View>
            <View style={s.atmosphereBox}>
              <Text style={s.atmosphereLabel}>VISUAL TONE</Text>
              <Text style={s.atmosphereValue}>{report.visualSnapshot.drawingAtmosphere}</Text>
            </View>
          </SectionWrap>

          {/* ── 3. What We See ── */}
          <SectionWrap color={C.amberLight} labelColor={C.amber} label="WHAT WE SEE" title="Figures, themes & techniques">
            {report.whatWeSee.figures.length > 0 && (
              <View style={{ marginBottom: 8 }}>
                <Text style={[s.bodyText, { fontSize: 7, color: C.gray500, fontWeight: 700, letterSpacing: 1, marginBottom: 5 }]}>IN THE DRAWING</Text>
                <View style={s.tagRow}>
                  {report.whatWeSee.figures.map((f) => (
                    <View key={f} style={[s.tag, s.tagAmber]}><Text>{f}</Text></View>
                  ))}
                </View>
              </View>
            )}
            {report.whatWeSee.themes.length > 0 && (
              <View style={{ marginBottom: 8 }}>
                <Text style={[s.bodyText, { fontSize: 7, color: C.gray500, fontWeight: 700, letterSpacing: 1, marginBottom: 5 }]}>THEMES</Text>
                <View style={s.tagRow}>
                  {report.whatWeSee.themes.map((t) => (
                    <View key={t} style={[s.tag, s.tagGray]}><Text>{t}</Text></View>
                  ))}
                </View>
              </View>
            )}
            {report.whatWeSee.techniques.length > 0 && (
              <View>
                <Text style={[s.bodyText, { fontSize: 7, color: C.gray500, fontWeight: 700, letterSpacing: 1, marginBottom: 5 }]}>TECHNIQUES</Text>
                <View style={s.tagRow}>
                  {report.whatWeSee.techniques.map((t) => (
                    <View key={t} style={[s.tag, s.tagOutline]}><Text>{t}</Text></View>
                  ))}
                </View>
              </View>
            )}
          </SectionWrap>

          {/* ── 5. Strengths ── */}
          <SectionWrap color={C.emeraldLight} labelColor={C.emerald} label="STRENGTHS SPOTLIGHT" title="Skills to celebrate">
            {report.strengthsSpotlight.map((strength, i) => {
              const bg = strengthGradients[i % strengthGradients.length]
              const light = strengthLights[i % strengthLights.length]
              const textColor = strengthTextColors[i % strengthTextColors.length]
              return (
                <View key={i} style={[s.strengthCard, { borderWidth: 1, borderColor: light }]}>
                  <View style={[s.strengthHeader, { backgroundColor: bg }]}>
                    <Text style={s.strengthName}>{strength.strength}</Text>
                  </View>
                  <Text style={s.strengthEvidence}>{strength.evidence}</Text>
                  <View style={[s.celebrateBox, { backgroundColor: light }]}>
                    <Text style={[s.celebrateLabel, { color: textColor }]}>SAY THIS TO YOUR CHILD</Text>
                    <Text style={[s.celebrateText, { color: textColor }]}>&quot;{strength.celebrate}&quot;</Text>
                  </View>
                </View>
              )
            })}
          </SectionWrap>

          {/* ── 6. Conversation Starters ── */}
          <SectionWrap color={C.blueLight} labelColor={C.blue} label="CONVERSATION STARTERS" title="Ask your child these">
            {report.conversationStarters.map((c, i) => (
              <View key={i} style={s.convCard}>
                <Text style={s.convNum}>QUESTION {i + 1}</Text>
                <Text style={s.convQuestion}>&quot;{c.question}&quot;</Text>
                <Text style={s.convRowLabel}>WHY THIS HELPS</Text>
                <Text style={[s.convRowText, { marginBottom: 6 }]}>{c.whyItHelps}</Text>
                <Text style={s.convRowLabel}>IF THEY SAY &quot;I DON&apos;T KNOW&quot;</Text>
                <Text style={s.convRowText}>{c.ifStuck}</Text>
              </View>
            ))}
          </SectionWrap>

          {/* ── 7. Activities ── */}
          <SectionWrap color={C.amberLight} labelColor={C.amber} label="THIS WEEK" title="Activities to try together">
            {report.activities.map((a, i) => (
              <View key={i} style={s.actCard}>
                <Text style={s.actName}>{i + 1}. {a.name}</Text>
                <Text style={s.actDesc}>{a.description}</Text>
                <Text style={s.actLabel}>YOU&apos;LL NEED</Text>
                <View style={s.actMaterials}>
                  {a.materials.map((m) => <View key={m} style={s.actMaterial}><Text>{m}</Text></View>)}
                </View>
                <Text style={s.actLabel}>HOW TO DO IT</Text>
                {a.steps.map((step, si) => (
                  <View key={si} style={s.actStep}>
                    <Text style={s.actStepNum}>{si + 1}.</Text>
                    <Text style={s.actStepText}>{step}</Text>
                  </View>
                ))}
              </View>
            ))}
          </SectionWrap>

          {/* ── 8. Try Next ── */}
          <SectionWrap color={C.violetLight} labelColor={C.violet} label="TRY NEXT" title="Art techniques to explore">
            <View style={s.row}>
              {report.tryNext.map((t, i) => (
                <View key={i} style={s.techCard}>
                  <Text style={s.techName}>{t.technique}</Text>
                  <Text style={s.techWhy}>{t.whyNow}</Text>
                  <Text style={s.techHowLabel}>HOW TO START</Text>
                  <Text style={s.techHow}>{t.howToIntroduce}</Text>
                </View>
              ))}
            </View>
          </SectionWrap>

          {/* ── 9. Keepsake ── */}
          <View style={s.keepCard}>
            <Text style={s.keepLabel}>KEEPSAKE NOTE</Text>
            <Text style={s.keepText}>{report.keepsakNote}</Text>
          </View>

        </View>

        {/* ── Footer ── */}
        <View style={s.footer}>
          <Text style={s.footerText}>
            Generated by {appName} · This is an observational guide, not a clinical or psychological assessment.
          </Text>
        </View>

      </Page>
    </Document>
  )
}