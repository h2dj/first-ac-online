import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth/session";
import { readAttachmentFile } from "@/lib/storage";
import { contentDisposition } from "@/lib/utils";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await requireUser();
  const { id } = await params;

  const attachment = await prisma.attachment.findUnique({
    where: { id },
    include: { ledgerEntry: { select: { organizationId: true } } },
  });
  if (!attachment || attachment.ledgerEntry.organizationId !== user.organizationId) {
    return NextResponse.json({ error: "파일을 찾을 수 없습니다." }, { status: 404 });
  }

  const buffer = await readAttachmentFile(attachment.storedPath).catch(() => null);
  if (!buffer) {
    return NextResponse.json({ error: "파일을 읽을 수 없습니다." }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": attachment.mimeType || "application/octet-stream",
      "Content-Disposition": contentDisposition(attachment.fileName),
      "Content-Length": String(attachment.size),
      "Cache-Control": "private, no-store",
    },
  });
}
