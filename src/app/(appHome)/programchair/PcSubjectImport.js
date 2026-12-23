import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  SEMESTERS,
  YEAR_LEVELS,
  getApiErrorMessage,
  getPcInstructorsAPI,
  getPcSectionsAPI,
  getSettingsAPI,
} from "../../../api/ProgramChair/programchair_api";
import StudentTemplateSheet from "../../../components/StudentTemplateSheet";
import axiosInstance from "../../../helpers/axiosInstance";
import { pickCsvFile } from "../../../helpers/csv";

const colors = {
  background: "#F1F4F9",
  text: "#172A45",
  secondary: "#68778C",
  blue: "#2D63D8",
  border: "#E1E7EF",
  white: "#FFFFFF",
  activeText: "#167552",
  errorText: "#B4233A",
};

const REQUIRED_COLUMNS = [
  "subject_code",
  "subject_name",
  "year_level",
  "section",
  "units",
  "semester",
  "school_year",
];
const OPTIONAL_COLUMNS = ["instructor_email", "description"];
const TEMPLATE_HEADERS = [
  "subject_code",
  "subject_name",
  "year_level",
  "section",
  "units",
  "semester",
  "school_year",
  "instructor_email",
  "description",
];
const TEMPLATE_ROWS = [
  [
    "IT101",
    "Introduction to Computing",
    "1st Year",
    "A",
    "3",
    "1st Semester",
    "2026-2027",
    "",
    "",
  ],
  [
    "IT102",
    "Computer Programming",
    "1st Year",
    "A",
    "3",
    "1st Semester",
    "2026-2027",
    "",
    "",
  ],
];

const YEAR_LEVEL_MAP = {
  1: "1st Year",
  2: "2nd Year",
  3: "3rd Year",
  4: "4th Year",
  "1st year": "1st Year",
  "2nd year": "2nd Year",
  "3rd year": "3rd Year",
  "4th year": "4th Year",
  "first year": "1st Year",
  "second year": "2nd Year",
  "third year": "3rd Year",
  "fourth year": "4th Year",
  "year 1": "1st Year",
  "year 2": "2nd Year",
  "year 3": "3rd Year",
  "year 4": "4th Year",
};

function normalizeYearLevel(value) {
  const key = String(value ?? "")
    .trim()
    .toLowerCase();
  return YEAR_LEVEL_MAP[key] || "";
}

function normalizeSection(value) {
  return String(value ?? "")
    .replace(/^section\s+/i, "")
    .trim()
    .toUpperCase();
}

function normalizeSemester(value) {
  const text = String(value ?? "").trim();
  return (
    SEMESTERS.find((option) => option.toLowerCase() === text.toLowerCase()) ||
    ""
  );
}

function normalizeSchoolYear(value) {
  return String(value ?? "")
    .trim()
    .replace(/[–—]/g, "-");
}

export default function PcSubjectImport() {
  const [templateVisible, setTemplateVisible] = useState(false);
  const [settings, setSettings] = useState({
    defaultSchoolYear: "",
    defaultSemester: "",
  });
  const [sectionsByYear, setSectionsByYear] = useState({});
  const [instructorsByEmail, setInstructorsByEmail] = useState(null);
  const [referenceError, setReferenceError] = useState("");
  const [file, setFile] = useState(null);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [results, setResults] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [settingsResult, instructorsResult, ...sectionLists] =
          await Promise.all([
            getSettingsAPI().catch(() => ({
              defaultSchoolYear: "",
              defaultSemester: "",
            })),
            getPcInstructorsAPI().catch(() => null),
            ...YEAR_LEVELS.map((year) =>
              getPcSectionsAPI(year).catch(() => []),
            ),
          ]);
        if (!active) return;

        setSettings({
          defaultSchoolYear: settingsResult.defaultSchoolYear || "",
          defaultSemester: settingsResult.defaultSemester || "",
        });

        if (instructorsResult) {
          const map = new Map();
          instructorsResult.forEach((instructor) => {
            const email = String(instructor.email ?? "")
              .trim()
              .toLowerCase();
            if (email) map.set(email, instructor);
          });
          setInstructorsByEmail(map);
        }

        const map = {};
        YEAR_LEVELS.forEach((year, index) => {
          map[year] = sectionLists[index] || [];
        });
        setSectionsByYear(map);
      } catch {
        if (!active) return;
        setReferenceError(
          "Could not load subjects reference data, so some checks were skipped.",
        );
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const validateRecords = useMemo(
    () => (records) => {
      const seenKeys = new Set();
      return records.map((record, index) => {
        const rowNumber = index + 2;
        const problems = [];

        REQUIRED_COLUMNS.forEach((column) => {
          if (!String(record[column] ?? "").trim())
            problems.push(`missing ${column}`);
        });

        const code = String(record.subject_code ?? "")
          .trim()
          .toUpperCase();
        const yearLevel = normalizeYearLevel(record.year_level);
        const section = normalizeSection(record.section);
        const units = Number(String(record.units ?? "").trim());
        const semester = normalizeSemester(record.semester);
        const schoolYear =
          normalizeSchoolYear(record.school_year) || settings.defaultSchoolYear;

        if (record.year_level && !yearLevel) {
          problems.push(
            `unknown year_level "${record.year_level}" (use 1st Year to 4th Year)`,
          );
        }
        if (section && !/^[A-Z]$/.test(section)) {
          problems.push("section must be a single letter, e.g. A");
        }
        if (!Number.isFinite(units) || units <= 0) {
          problems.push("units must be a positive number");
        }
        if (record.semester && !semester) {
          problems.push(`unknown semester "${record.semester}"`);
        }
        if (!schoolYear) {
          problems.push("missing school_year");
        }

        const key = `${code}|${yearLevel}|${section}|${semester}`;
        if (code) {
          if (seenKeys.has(key)) {
            problems.push(`duplicate subject "${code}" in this file`);
          }
          seenKeys.add(key);
        }

        if (yearLevel && section && sectionsByYear[yearLevel]) {
          const allowed = sectionsByYear[yearLevel];
          if (!allowed.includes(section)) {
            problems.push(
              `section "${section}" is not configured for ${yearLevel}${
                allowed.length ? ` (allowed: ${allowed.join(", ")})` : ""
              }`,
            );
          }
        }

        const instructorEmail = String(record.instructor_email ?? "")
          .trim()
          .toLowerCase();
        const instructor = instructorEmail
          ? instructorsByEmail?.get(instructorEmail)
          : null;
        if (instructorEmail && instructorsByEmail && !instructor) {
          problems.push(
            `unknown instructor_email "${record.instructor_email}"`,
          );
        }

        return {
          rowNumber,
          code,
          name: String(record.subject_name ?? "").trim(),
          yearLevel,
          section,
          problems,
          valid: problems.length === 0,
          payload: {
            subject_code: code,
            subject_name: String(record.subject_name ?? "").trim(),
            year_level: yearLevel,
            section,
            units: units || 3,
            semester: semester || settings.defaultSemester || "1st Semester",
            school_year: schoolYear,
            instructor_id: instructor?.id ?? null,
            description: String(record.description ?? "").trim() || null,
          },
        };
      });
    },
    [
      instructorsByEmail,
      sectionsByYear,
      settings.defaultSchoolYear,
      settings.defaultSemester,
    ],
  );

  const handlePickFile = async () => {
    try {
      const picked = await pickCsvFile();
      if (!picked) return;

      if (!picked.headers.length) {
        Alert.alert("Empty file", "The selected CSV has no readable content.");
        return;
      }

      if (!picked.headers.includes("subject_code")) {
        Alert.alert(
          "Wrong template",
          "This file does not look like a subjects CSV. Use the subjects template.",
        );
        return;
      }

      setResults(null);
      setFile({ name: picked.name, rows: validateRecords(picked.records) });
    } catch (err) {
      Alert.alert(
        "Could not read file",
        err?.message || "Try another CSV file.",
      );
    }
  };

  const runImport = async () => {
    if (!file || importing) return;

    const validRows = file.rows.filter((row) => row.valid);
    if (!validRows.length) {
      Alert.alert(
        "Nothing to import",
        "Fix the invalid rows and pick the file again.",
      );
      return;
    }

    setImporting(true);
    setProgress({ done: 0, total: validRows.length });
    const outcome = { created: 0, failed: [] };

    for (let i = 0; i < validRows.length; i += 1) {
      const row = validRows[i];
      try {
        await axiosInstance.post("/program-chair/subjects", row.payload);
        outcome.created += 1;
      } catch (error) {
        outcome.failed.push({
          rowNumber: row.rowNumber,
          message: getApiErrorMessage(error, "The server rejected this row."),
        });
      }
      setProgress({ done: i + 1, total: validRows.length });
    }

    setImporting(false);
    setResults(outcome);
  };

  const totalRows = file?.rows?.length ?? 0;
  const validCount = file?.rows?.filter((row) => row.valid).length ?? 0;
  const invalidCount = totalRows - validCount;

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <View style={styles.flowHeader}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Ionicons name="chevron-back" size={21} color={colors.text} />
        </Pressable>
        <Text style={styles.flowTitle}>Import subjects</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.eyebrow}>IMPORT WORKFLOW / 01</Text>
        <Text style={styles.title}>Import subjects</Text>
        <Text style={styles.subtitle}>
          Upload a CSV to add subjects to your department.
        </Text>

        {referenceError ? (
          <Text style={styles.warning}>{referenceError}</Text>
        ) : null}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Required columns</Text>
          <Text style={styles.columns}>{REQUIRED_COLUMNS.join("  ·  ")}</Text>
          <Text style={styles.cardText}>
            Optional: {OPTIONAL_COLUMNS.join(" and ")}. Sections must be
            configured for the year level.
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={() => setTemplateVisible(true)}
          style={styles.templateButton}
        >
          <Ionicons name="download-outline" size={17} color={colors.blue} />
          <Text style={styles.templateButtonText}>
            Download subjects template
          </Text>
        </Pressable>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Choose a file</Text>
          <Text style={styles.cardText}>
            Select a .csv file from your device.
          </Text>
          <Pressable
            accessibilityRole="button"
            disabled={importing}
            onPress={handlePickFile}
            style={[styles.primaryButton, importing && styles.disabledButton]}
          >
            <Text style={styles.primaryButtonText}>
              {file ? "Choose another file" : "Browse files"}
            </Text>
          </Pressable>
        </View>

        {file ? (
          <View style={styles.card}>
            <Text style={styles.fileName}>{file.name}</Text>
            <Text style={styles.fileMeta}>
              {totalRows} {totalRows === 1 ? "row" : "rows"} · {validCount}{" "}
              ready · {invalidCount} with issues
            </Text>

            <View style={styles.rowList}>
              {file.rows.map((row) => (
                <View
                  key={`row-${row.rowNumber}`}
                  style={[styles.rowItem, !row.valid && styles.rowItemInvalid]}
                >
                  <View style={styles.rowHeading}>
                    <Ionicons
                      name={row.valid ? "checkmark-circle" : "alert-circle"}
                      size={17}
                      color={row.valid ? colors.activeText : colors.errorText}
                    />
                    <Text style={styles.rowTitle}>
                      Row {row.rowNumber} · {row.code || "Unnamed"}
                    </Text>
                  </View>
                  {row.valid ? (
                    <Text style={styles.rowOk}>
                      {row.name} · {row.yearLevel} · Section {row.section}
                    </Text>
                  ) : (
                    <Text style={styles.rowProblems}>
                      {row.problems.join(" · ")}
                    </Text>
                  )}
                </View>
              ))}
            </View>

            <Pressable
              accessibilityRole="button"
              disabled={importing || validCount === 0}
              onPress={runImport}
              style={[
                styles.primaryButton,
                (importing || validCount === 0) && styles.disabledButton,
              ]}
            >
              {importing ? (
                <View style={styles.importingRow}>
                  <ActivityIndicator size="small" color={colors.white} />
                  <Text style={styles.primaryButtonText}>
                    Importing {progress.done}/{progress.total}…
                  </Text>
                </View>
              ) : (
                <Text style={styles.primaryButtonText}>
                  Import {validCount}{" "}
                  {validCount === 1 ? "subject" : "subjects"}
                </Text>
              )}
            </Pressable>
          </View>
        ) : null}

        {results ? (
          <View
            style={[
              styles.resultCard,
              results.failed.length
                ? styles.resultCardWarn
                : styles.resultCardOk,
            ]}
          >
            <Text style={styles.resultTitle}>
              {results.created} {results.created === 1 ? "subject" : "subjects"}{" "}
              added
            </Text>
            {results.failed.length ? (
              <View style={styles.rowList}>
                {results.failed.map((failure) => (
                  <Text
                    key={`fail-${failure.rowNumber}`}
                    style={styles.rowProblems}
                  >
                    Row {failure.rowNumber}: {failure.message}
                  </Text>
                ))}
              </View>
            ) : (
              <Text style={styles.resultOkText}>
                Every valid row was created.
              </Text>
            )}
            <Pressable
              accessibilityRole="button"
              onPress={() => router.back()}
              style={styles.primaryButton}
            >
              <Text style={styles.primaryButtonText}>Back to subjects</Text>
            </Pressable>
          </View>
        ) : null}
      </ScrollView>

      {templateVisible && (
        <StudentTemplateSheet
          description="Export a ready-to-fill CSV template for subject imports."
          dialogTitle="Save subjects template"
          filename="scanfusion_subjects_template.csv"
          headers={TEMPLATE_HEADERS}
          onClose={() => setTemplateVisible(false)}
          sampleRows={TEMPLATE_ROWS}
          title="Save subjects template"
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flowHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 13,
    paddingVertical: 12,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.background,
  },
  flowTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "800",
  },
  content: {
    paddingHorizontal: 13,
    paddingTop: 16,
    paddingBottom: 24,
  },
  eyebrow: {
    color: colors.blue,
    fontSize: 10,
    fontWeight: "800",
  },
  title: {
    color: colors.text,
    fontSize: 24,
    lineHeight: 31,
    fontWeight: "800",
    marginTop: 4,
  },
  subtitle: {
    color: colors.secondary,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 3,
  },
  warning: {
    color: "#8B5700",
    fontSize: 11,
    fontWeight: "700",
    paddingVertical: 8,
    marginTop: 6,
  },
  card: {
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 15,
    backgroundColor: colors.white,
    marginTop: 12,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "800",
  },
  columns: {
    color: colors.blue,
    fontSize: 12,
    fontWeight: "700",
    marginTop: 7,
  },
  cardText: {
    color: colors.secondary,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 6,
  },
  templateButton: {
    minHeight: 40,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: 12,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: 12,
  },
  templateButtonText: {
    color: colors.blue,
    fontSize: 12,
    fontWeight: "700",
  },
  primaryButton: {
    minHeight: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: colors.blue,
    marginTop: 12,
    paddingHorizontal: 12,
  },
  primaryButtonText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: "800",
  },
  disabledButton: {
    opacity: 0.55,
  },
  importingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  fileName: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "800",
  },
  fileMeta: {
    color: colors.secondary,
    fontSize: 11,
    marginTop: 2,
  },
  rowList: {
    gap: 8,
    marginTop: 10,
  },
  rowItem: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 11,
    backgroundColor: "#F0FDF4",
  },
  rowItemInvalid: {
    backgroundColor: "#FEF2F2",
  },
  rowHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  rowTitle: {
    flex: 1,
    color: colors.text,
    fontSize: 12,
    fontWeight: "700",
  },
  rowOk: {
    color: colors.secondary,
    fontSize: 11,
    marginTop: 3,
    marginLeft: 23,
  },
  rowProblems: {
    color: colors.errorText,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 3,
    marginLeft: 23,
  },
  resultCard: {
    padding: 14,
    borderWidth: 1,
    borderRadius: 15,
    marginTop: 12,
  },
  resultCardOk: {
    borderColor: "#BBF7D0",
    backgroundColor: "#F0FDF4",
  },
  resultCardWarn: {
    borderColor: "#FDE68A",
    backgroundColor: "#FFFBEB",
  },
  resultTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "800",
  },
  resultOkText: {
    color: colors.activeText,
    fontSize: 12,
    marginTop: 6,
  },
});
