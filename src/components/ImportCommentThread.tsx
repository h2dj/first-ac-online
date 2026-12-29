"use client";

import { useState } from "react";
import { addImportComment, deleteImportComment } from "@/lib/actions/bankImport";
import { ORG_ROLE_LABEL, type OrgUserRole } from "@/types";
import { formatDate } from "@/lib/utils";

type Comment = {
  id: string;
  content: string;
  authorName: string;
  authorRole: string;
  authorId: string | null;
  createdAt: Date | string;
};

export default function ImportCommentThread({
  transactionId,
  comments,
  currentUserId,
  isAdmin,
}: {
  transactionId: string;
  comments: Comment[];
  currentUserId: string;
  isAdmin: boolean;
}) {
  const [open, setOpen] = useState(comments.length > 0);
  const addComment = addImportComment.bind(null, transactionId);

  return (
    <div className="mt-1.5">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="text-[11px] font-medium text-brand-600 hover:underline"
      >
        {open ? "의견 접기" : comments.length > 0 ? `의견 ${comments.length}개 보기` : "의견 남기기"}
      </button>
      {open && (
        <div className="mt-1.5 space-y-2 rounded-md border border-brand-100 bg-brand-50/40 p-2">
          {comments.length === 0 ? (
            <p className="text-[11px] text-brand-400">아직 남긴 의견이 없습니다.</p>
          ) : (
            comments.map((c) => (
              <div key={c.id} className="flex items-start justify-between gap-2">
                <div className="text-[11px]">
                  <span className="font-medium text-brand-800">{c.authorName}</span>{" "}
                  <span className="text-brand-400">
                    ({ORG_ROLE_LABEL[c.authorRole as OrgUserRole] ?? c.authorRole})
                  </span>{" "}
                  <span className="text-brand-300">{formatDate(c.createdAt)}</span>
                  <p className="mt-0.5 whitespace-pre-wrap text-brand-700">{c.content}</p>
                </div>
                {(c.authorId === currentUserId || isAdmin) && (
                  <form action={deleteImportComment.bind(null, c.id)}>
                    <button type="submit" className="flex-shrink-0 text-[11px] text-brand-300 hover:text-rose-500">
                      삭제
                    </button>
                  </form>
                )}
              </div>
            ))
          )}
          <form action={addComment} className="flex gap-1.5 pt-1">
            <input
              type="text"
              name="content"
              required
              placeholder="예: 사업운영비 계정과목으로 처리 부탁드립니다"
              className="input flex-1 py-1 text-[11px]"
            />
            <button
              type="submit"
              className="flex-shrink-0 rounded-md bg-brand-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-brand-700"
            >
              등록
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
