import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

/** Escape a single CSV cell (RFC 4180 style). */
export function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/** Build a CSV document from headers and rows. */
export function buildCsv(headers = [], rows = []) {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  return `${lines.join('\n')}\n`;
}

/**
 * Parse CSV text into { headers, rows } where rows are arrays of strings.
 * Handles quoted cells, escaped quotes, CRLF and trailing newlines.
 */
export function parseCsv(text) {
  const source = String(text ?? '').replace(/^\uFEFF/, '');
  const records = [];
  let row = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < source.length; i += 1) {
    const char = source[i];

    if (inQuotes) {
      if (char === '"') {
        if (source[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      row.push(cell);
      cell = '';
    } else if (char === '\n' || char === '\r') {
      // Treat \r\n as one break.
      if (char === '\r' && source[i + 1] === '\n') i += 1;
      row.push(cell);
      records.push(row);
      row = [];
      cell = '';
    } else {
      cell += char;
    }
  }

  // Flush the final cell/row if the file did not end with a newline.
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    records.push(row);
  }

  const cleaned = records.filter(
    (record) => record.some((value) => String(value).trim() !== ''),
  );
  if (cleaned.length === 0) {
    return { headers: [], rows: [] };
  }

  const [rawHeaders, ...dataRows] = cleaned;
  const headers = rawHeaders.map((header) => String(header).trim().toLowerCase());
  return { headers, rows: dataRows };
}

/** Convert parsed CSV rows into objects keyed by header name. */
export function rowsToObjects(headers, rows) {
  return rows.map((row) => {
    const record = {};
    headers.forEach((header, index) => {
      record[header] = String(row[index] ?? '').trim();
    });
    return record;
  });
}

function toCsvFilename(filename) {
  return filename.endsWith('.csv') ? filename : `${filename}.csv`;
}

/**
 * Save CSV text to the device and hand it to the OS.
 *
 * Returns { uri, filename, shared, content }:
 *   shared  - true when the OS share/save sheet was opened
 *   content - the CSV text, so a caller can fall back to showing it
 *
 * Never resolves without having actually written (or downloaded) the file;
 * callers should surface `shared === false` to the user.
 */
export async function saveCsvFile(filename, csvContent, dialogTitle) {
  const safeName = toCsvFilename(filename);

  if (Platform.OS === 'web') {
    if (typeof document === 'undefined' || typeof URL === 'undefined') {
      throw new Error('File downloads are not supported in this browser.');
    }

    // Safari needs the anchor in the document; Firefox needs a small delay
    // before the object URL is revoked.
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = safeName;
    link.rel = 'noopener';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();

    return {
      uri: url,
      filename: safeName,
      shared: true,
      content: csvContent,
      cleanup: () => {
        setTimeout(() => {
          try {
            document.body.removeChild(link);
          } catch {
            // already detached
          }
          URL.revokeObjectURL(url);
        }, 1000);
      },
    };
  }

  const baseDir = FileSystem.documentDirectory || FileSystem.cacheDirectory;
  if (!baseDir) {
    throw new Error('No storage directory is available on this device.');
  }

  const fileUri = `${baseDir}${safeName}`;
  await FileSystem.writeAsStringAsync(fileUri, csvContent, {
    encoding: FileSystem.EncodingType.UTF8,
  });

  let shared = false;
  try {
    shared = await Sharing.isAvailableAsync();
    if (shared) {
      await Sharing.shareAsync(fileUri, {
        mimeType: 'text/csv',
        dialogTitle: dialogTitle || `Save ${safeName}`,
        UTI: 'public.comma-separated-values-text',
      });
    }
  } catch {
    // The file is on disk, so this is not fatal - report it as "not shared"
    // and let the caller show the user where the file went.
    shared = false;
  }

  return { uri: fileUri, filename: safeName, shared, content: csvContent };
}

/** Read a picked document's text content (works on native and web). */
export async function readDocumentText(asset) {
  if (!asset?.uri) {
    throw new Error('The selected file could not be read.');
  }

  if (Platform.OS === 'web') {
    if (asset.file && typeof asset.file.text === 'function') {
      return asset.file.text();
    }
    const response = await fetch(asset.uri);
    return response.text();
  }

  return FileSystem.readAsStringAsync(asset.uri, {
    encoding: FileSystem.EncodingType.UTF8,
  });
}

/** Open the system file picker limited to CSV files. */
export async function pickCsvFile() {
  const DocumentPicker = await import('expo-document-picker');
  const result = await DocumentPicker.getDocumentAsync({
    type: ['text/csv', 'text/comma-separated-values', 'application/csv', 'text/plain'],
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (result.canceled || !result.assets?.length) {
    return null;
  }

  const asset = result.assets[0];
  const text = await readDocumentText(asset);
  const { headers, rows } = parseCsv(text);
  return {
    name: asset.name || 'selected.csv',
    uri: asset.uri,
    size: asset.size ?? null,
    headers,
    rows,
    records: rowsToObjects(headers, rows),
  };
}
