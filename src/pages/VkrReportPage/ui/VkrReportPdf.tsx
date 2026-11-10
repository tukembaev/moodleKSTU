/* eslint-disable react-refresh/only-export-components -- файл собирает PDF, это не экран */
import {
  Document,
  Font,
  Page,
  StyleSheet,
  Text,
  View,
  pdf,
} from "@react-pdf/renderer";
import {
  formatReportPercent,
  groupReportRows,
  reportBandLabel,
} from "../model/format";
import { VkrReport, VkrReportRow } from "../model/types";

const CONTENT_WIDTH = 784;
const COLS = {
  num: 28,
  student: 116,
  supervisor: 130,
  topic: 198,
  percent: 76,
  note: 84,
} as const;

let fontsRegistered = false;

function ensureFonts() {
  if (fontsRegistered) return;
  Font.register({
    family: "DejaVu",
    fonts: [
      { src: "/fonts/DejaVuSans.ttf", fontWeight: 400 },
      { src: "/fonts/DejaVuSans-Bold.ttf", fontWeight: 700 },
    ],
  });
  Font.registerHyphenationCallback((word) => [word]);
  fontsRegistered = true;
}

const styles = StyleSheet.create({
  page: {
    fontFamily: "DejaVu",
    fontSize: 8,
    paddingTop: 22,
    paddingBottom: 22,
    paddingHorizontal: 28,
    color: "#111827",
  },
  title: {
    fontSize: 12,
    fontWeight: 700,
    textAlign: "center",
    marginBottom: 4,
  },
  meta: {
    fontSize: 9,
    textAlign: "center",
    marginBottom: 2,
  },
  period: {
    fontSize: 9,
    textAlign: "center",
    marginTop: 2,
    marginBottom: 8,
  },
  table: {
    borderTopWidth: 0.6,
    borderLeftWidth: 0.6,
    borderColor: "#111827",
  },
  row: {
    flexDirection: "row",
  },
  headerText: {
    fontSize: 7,
    fontWeight: 700,
    textAlign: "center",
    lineHeight: 1.2,
  },
  cellText: {
    fontSize: 8,
    textAlign: "left",
    lineHeight: 1.25,
  },
  centerText: {
    fontSize: 8,
    textAlign: "center",
    lineHeight: 1.25,
  },
  bandText: {
    fontSize: 8,
    fontWeight: 700,
    textAlign: "left",
  },
  empty: {
    marginTop: 8,
    fontSize: 9,
    textAlign: "center",
  },
});

export interface VkrReportPdfLabels {
  title: string;
  direction: string;
  profile: string;
  period: string;
  number: string;
  student: string;
  supervisor: string;
  topic: string;
  result: string;
  initial: string;
  repeat: string;
  onRequest: string;
  note: string;
  group: string;
  empty: string;
}

interface DownloadArgs {
  report: VkrReport;
  periodLabel: string;
  fileName: string;
  labels: VkrReportPdfLabels;
}

export async function downloadVkrReportPdf({
  report,
  periodLabel,
  fileName,
  labels,
}: DownloadArgs) {
  ensureFonts();
  const blob = await pdf(
    <VkrReportDocument report={report} periodLabel={periodLabel} labels={labels} />
  ).toBlob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function VkrReportDocument({
  report,
  periodLabel,
  labels,
}: Omit<DownloadArgs, "fileName">) {
  const lines = [
    report.institute,
    report.direction ? `${labels.direction}: ${report.direction}` : "",
    report.profile ? `${labels.profile}: ${report.profile}` : "",
    report.university,
  ].filter(Boolean);
  const sections = groupReportRows(report.rows);

  return (
    <Document title={labels.title}>
      <Page size="A4" orientation="landscape" style={styles.page}>
        <Text style={styles.title}>{labels.title}</Text>
        {lines.map((line) => (
          <Text key={line} style={styles.meta}>
            {line}
          </Text>
        ))}
        <Text style={styles.period}>
          {labels.period}: {periodLabel}
        </Text>

        {sections.length === 0 ? (
          <Text style={styles.empty}>
            {report.department_name}. {labels.empty}
          </Text>
        ) : (
          <View style={styles.table}>
            <Header labels={labels} />
            {sections.map((section, sectionIndex) => (
              <View key={`${section.group ?? "all"}-${sectionIndex}`}>
                <Band
                  label={reportBandLabel(
                    report.department_name,
                    section.group,
                    labels.group
                  )}
                />
                {section.rows.map((row, index) => (
                  <DataRow key={`${section.group ?? "all"}-${index}`} row={row} index={index} />
                ))}
              </View>
            ))}
          </View>
        )}
      </Page>
    </Document>
  );
}

function Header({ labels }: { labels: VkrReportPdfLabels }) {
  return (
    <View style={styles.row}>
      <HeaderCell width={COLS.num} height={48}>
        {labels.number}
      </HeaderCell>
      <HeaderCell width={COLS.student} height={48}>
        {labels.student}
      </HeaderCell>
      <HeaderCell width={COLS.supervisor} height={48}>
        {labels.supervisor}
      </HeaderCell>
      <HeaderCell width={COLS.topic} height={48}>
        {labels.topic}
      </HeaderCell>
      <View style={{ width: COLS.percent * 3 }}>
        <HeaderCell width={COLS.percent * 3} height={22}>
          {labels.result}
        </HeaderCell>
        <View style={styles.row}>
          <HeaderCell width={COLS.percent} height={26}>
            {labels.initial}
          </HeaderCell>
          <HeaderCell width={COLS.percent} height={26}>
            {labels.repeat}
          </HeaderCell>
          <HeaderCell width={COLS.percent} height={26}>
            {labels.onRequest}
          </HeaderCell>
        </View>
      </View>
      <HeaderCell width={COLS.note} height={48}>
        {labels.note}
      </HeaderCell>
    </View>
  );
}

function HeaderCell({
  width,
  height,
  children,
}: {
  width: number;
  height: number;
  children: string;
}) {
  return (
    <View
      style={{
        width,
        height,
        borderRightWidth: 0.6,
        borderBottomWidth: 0.6,
        borderColor: "#111827",
        backgroundColor: "#f3f4f6",
        paddingHorizontal: 3,
        justifyContent: "center",
      }}
    >
      <Text style={styles.headerText}>{children}</Text>
    </View>
  );
}

function Band({ label }: { label: string }) {
  return (
    <View
      style={{
        width: CONTENT_WIDTH,
        borderRightWidth: 0.6,
        borderBottomWidth: 0.6,
        borderColor: "#111827",
        backgroundColor: "#e5e7eb",
        paddingHorizontal: 4,
        paddingVertical: 3,
      }}
    >
      <Text style={styles.bandText}>{label}</Text>
    </View>
  );
}

function DataRow({ row, index }: { row: VkrReportRow; index: number }) {
  return (
    <View wrap={false} style={styles.row}>
      <DataCell width={COLS.num} align="center">
        {String(index + 1)}
      </DataCell>
      <DataCell width={COLS.student}>{row.student_name}</DataCell>
      <DataCell width={COLS.supervisor}>{row.supervisor_name}</DataCell>
      <DataCell width={COLS.topic}>{row.topic}</DataCell>
      <DataCell width={COLS.percent} align="center">
        {formatReportPercent(row.initial_percent)}
      </DataCell>
      <DataCell width={COLS.percent} align="center">
        {formatReportPercent(row.repeat_percent)}
      </DataCell>
      <DataCell width={COLS.percent} align="center">
        {formatReportPercent(row.on_request_percent)}
      </DataCell>
      <DataCell width={COLS.note}>{row.note || " "}</DataCell>
    </View>
  );
}

function DataCell({
  width,
  children,
  align = "left",
}: {
  width: number;
  children: string;
  align?: "left" | "center";
}) {
  return (
    <View
      style={{
        width,
        borderRightWidth: 0.6,
        borderBottomWidth: 0.6,
        borderColor: "#111827",
        paddingHorizontal: 3,
        paddingVertical: 3,
        justifyContent: "center",
      }}
    >
      <Text style={align === "center" ? styles.centerText : styles.cellText}>
        {children}
      </Text>
    </View>
  );
}
