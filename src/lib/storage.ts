import "server-only";

import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

const UPLOAD_ROOT = path.join(process.cwd(), "storage", "uploads");
const MAX_FILE_SIZE = 15 * 1024 * 1024; // 15MB

// 실행/스크립트 계열 확장자는 증빙파일로 부적절하므로 업로드를 막습니다.
const BLOCKED_EXTENSIONS = new Set([
  ".exe", ".sh", ".bat", ".cmd", ".com", ".msi", ".js", ".mjs", ".cjs",
  ".html", ".htm", ".svg", ".php", ".jar", ".ps1", ".vbs",
]);

export type SavedAttachment = {
  fileName: string;
  storedPath: string;
  mimeType: string;
  size: number;
};

/** 원장 항목에 파일을 저장합니다. 저장 경로는 UPLOAD_ROOT 기준 상대 경로입니다. */
export async function saveAttachment(entryId: string, file: File): Promise<SavedAttachment> {
  if (file.size > MAX_FILE_SIZE) {
    throw new Error(`'${file.name}' 파일이 너무 큽니다. 최대 15MB까지 업로드할 수 있습니다.`);
  }

  const ext = path.extname(file.name).toLowerCase();
  if (BLOCKED_EXTENSIONS.has(ext)) {
    throw new Error(`'${file.name}': 허용되지 않는 파일 형식입니다.`);
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const dir = path.join(UPLOAD_ROOT, entryId);
  await mkdir(dir, { recursive: true });

  const safeName = file.name.replace(/[/\\]/g, "_").slice(-150);
  const storedName = `${crypto.randomUUID()}-${safeName}`;
  await writeFile(path.join(dir, storedName), buffer);

  return {
    fileName: file.name,
    storedPath: path.join(entryId, storedName),
    mimeType: file.type || "application/octet-stream",
    size: buffer.length,
  };
}

/** storedPath가 업로드 루트 밖을 가리키지 않는지 확인 후 파일 내용을 읽습니다. */
export async function readAttachmentFile(storedPath: string): Promise<Buffer> {
  const fullPath = path.join(UPLOAD_ROOT, storedPath);
  if (!fullPath.startsWith(UPLOAD_ROOT + path.sep)) {
    throw new Error("잘못된 파일 경로입니다.");
  }
  return readFile(fullPath);
}

export async function deleteAttachmentFile(storedPath: string): Promise<void> {
  const fullPath = path.join(UPLOAD_ROOT, storedPath);
  if (!fullPath.startsWith(UPLOAD_ROOT + path.sep)) return;
  await unlink(fullPath).catch(() => {});
}
