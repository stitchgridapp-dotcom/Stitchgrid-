import "dotenv/config";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { prisma } from "../src/config/prisma";

type ColumnInfo = { table_name: string; column_name: string; data_type: string };
type PrimaryKeyInfo = { table_name: string; column_name: string; ordinal_position: number };
type InventoryEntry = {
  table: string;
  column: string;
  rowRef: string;
  primaryKey: Record<string, unknown> | null;
  jsonPath: string | null;
  url: string;
  cloudinary: boolean;
};

const MEDIA_COLUMN = /(url|image|photo|media|document|proof|attachment|video|file)/i;
const CLOUDINARY_HOST = /(?:^|[./])cloudinary\.com(?:[:/]|$)/i;
const URL_PATTERN = /https?:\/\/[^\s"'<>]+/gi;

function quoteIdentifier(value: string): string {
  return '"' + value.replace(/"/g, '""') + '"';
}

function collectStrings(value: unknown, jsonPath: string | null = null, output: Array<{ url: string; jsonPath: string | null }> = []): Array<{ url: string; jsonPath: string | null }> {
  if (typeof value === "string") {
    const matches = value.match(URL_PATTERN);
    if (matches) output.push(...matches.map(item => ({ url: item.replace(/[),;]+$/, ""), jsonPath })));
    else if (/^https?:\/\//i.test(value.trim())) output.push({ url: value.trim(), jsonPath });
  } else if (Array.isArray(value)) {
    value.forEach((item, index) => collectStrings(item, `${jsonPath ?? ""}/${index}`, output));
  } else if (value && typeof value === "object") {
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      const escapedKey = key.replace(/~/g, "~0").replace(/\//g, "~1");
      collectStrings(item, `${jsonPath ?? ""}/${escapedKey}`, output);
    }
  }
  return output;
}

async function main() {
  const columns = await prisma.$queryRawUnsafe<ColumnInfo[]>(
    "SELECT table_name, column_name, data_type FROM information_schema.columns " +
    "WHERE table_schema = current_schema() AND table_name NOT LIKE '_prisma_%' " +
    "ORDER BY table_name, ordinal_position"
  );

  const mediaColumns = columns.filter(item => MEDIA_COLUMN.test(item.column_name) || item.data_type === "json" || item.data_type === "jsonb");
  const primaryKeyRows = await prisma.$queryRawUnsafe<PrimaryKeyInfo[]>(
    "SELECT tc.table_name, kcu.column_name, kcu.ordinal_position " +
    "FROM information_schema.table_constraints tc " +
    "JOIN information_schema.key_column_usage kcu " +
    "ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema AND tc.table_name = kcu.table_name " +
    "WHERE tc.constraint_type = 'PRIMARY KEY' AND tc.table_schema = current_schema() " +
    "ORDER BY tc.table_name, kcu.ordinal_position"
  );
  const primaryKeys = new Map<string, string[]>();
  for (const row of primaryKeyRows) {
    const list = primaryKeys.get(row.table_name) ?? [];
    list.push(row.column_name);
    primaryKeys.set(row.table_name, list);
  }
  const entries: InventoryEntry[] = [];
  const scanErrors: Array<{ table: string; column: string; error: string }> = [];
  let rowsScanned = 0;

  for (const item of mediaColumns) {
    try {
      const table = quoteIdentifier(item.table_name);
      const column = quoteIdentifier(item.column_name);
      const pkColumns = primaryKeys.get(item.table_name) ?? [];
      const pkSelect = pkColumns.length
        ? "jsonb_build_object(" + pkColumns.map(name => "'" + name.replace(/'/g, "''") + "', " + quoteIdentifier(name)).join(", ") + ") AS primary_key"
        : "NULL::jsonb AS primary_key";
      const rows = await prisma.$queryRawUnsafe<Array<{ row_ref: string; primary_key: Record<string, unknown> | null; value: unknown }>>(
        "SELECT ctid::text AS row_ref, " + pkSelect + ", " + column + " AS value FROM " + table +
        " WHERE " + column + " IS NOT NULL"
      );
      rowsScanned += rows.length;

      for (const row of rows) {
        for (const found of collectStrings(row.value)) {
          entries.push({
            table: item.table_name,
            column: item.column_name,
            rowRef: row.row_ref,
            primaryKey: row.primary_key,
            jsonPath: found.jsonPath,
            url: found.url,
            cloudinary: CLOUDINARY_HOST.test(found.url),
          });
        }
      }
    } catch (error) {
      scanErrors.push({
        table: item.table_name,
        column: item.column_name,
        error: error instanceof Error ? error.message : "Unknown scan error",
      });
    }
  }

  const cloudinaryEntries = entries.filter(item => item.cloudinary);
  const uniqueCloudinaryUrls = [...new Set(cloudinaryEntries.map(item => item.url))];
  const grouped: Record<string, { table: string; column: string; references: number; uniqueUrls: Set<string> }> = {};
  for (const item of cloudinaryEntries) {
    const key = item.table + "." + item.column;
    grouped[key] ??= { table: item.table, column: item.column, references: 0, uniqueUrls: new Set<string>() };
    grouped[key].references += 1;
    grouped[key].uniqueUrls.add(item.url);
  }
  const byField = Object.values(grouped).map(item => ({
    table: item.table,
    column: item.column,
    references: item.references,
    uniqueUrls: item.uniqueUrls.size,
  }));

  const report = {
    generatedAt: new Date().toISOString(),
    database: "current Prisma DATABASE_URL target (connection string not recorded)",
    readOnly: true,
    scannedMediaColumns: mediaColumns.length,
    tablesWithoutPrimaryKey: [...new Set(mediaColumns.filter(item => !primaryKeys.has(item.table_name)).map(item => item.table_name))],
    rowsScanned,
    cloudinaryReferenceCount: cloudinaryEntries.length,
    uniqueCloudinaryUrlCount: uniqueCloudinaryUrls.length,
    byField,
    cloudinaryReferences: cloudinaryEntries,
    uniqueCloudinaryUrls,
    scanErrors,
  };

  const outputDir = join(process.cwd(), "reports");
  await mkdir(outputDir, { recursive: true });
  const outputPath = join(outputDir, "cloudinary-media-inventory.json");
  await writeFile(outputPath, JSON.stringify(report, null, 2), "utf8");

  console.log("Cloudinary media inventory complete (read-only).");
  console.log("Media columns scanned: " + mediaColumns.length);
  console.log("Database rows scanned: " + rowsScanned);
  console.log("Cloudinary references: " + cloudinaryEntries.length);
  console.log("Unique Cloudinary URLs: " + uniqueCloudinaryUrls.length);
  console.log("Fields containing Cloudinary references: " + byField.length);
  console.log("Tables without primary keys: " + report.tablesWithoutPrimaryKey.length);
  console.log("References missing primary keys: " + cloudinaryEntries.filter(item => !item.primaryKey).length);
  console.log("JSON references with paths: " + cloudinaryEntries.filter(item => item.jsonPath !== null).length);
  console.log("Scan errors: " + scanErrors.length);
  console.log("Report: " + outputPath);
}

main()
  .catch(error => {
    console.error("Cloudinary inventory failed:", error instanceof Error ? error.message : "Unknown error");
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
