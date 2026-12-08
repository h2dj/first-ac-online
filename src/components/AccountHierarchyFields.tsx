"use client";

import { useState } from "react";
import { ACCOUNT_TYPE_LABEL, ACCOUNT_LEVEL_LABEL } from "@/lib/utils";
import { ACCOUNT_TYPES } from "@/types";
import type { ParentOption } from "@/lib/accountHierarchy";

export default function AccountHierarchyFields({
  parentOptions,
  defaultParentId,
  defaultType,
}: {
  parentOptions: ParentOption[];
  defaultParentId?: string | null;
  defaultType?: string;
}) {
  const [parentId, setParentId] = useState(defaultParentId ?? "");
  const selectedParent = parentOptions.find((p) => p.id === parentId);
  const resultLevel = selectedParent
    ? selectedParent.level === "HANG"
      ? "MOK"
      : "SEMOK"
    : "HANG";

  return (
    <>
      <label className="block">
        <span className="mb-1 block text-sm font-medium text-brand-800">상위 계정과목</span>
        <select
          name="parentId"
          value={parentId}
          onChange={(e) => setParentId(e.target.value)}
          className="input"
        >
          <option value="">(없음 - 최상위 항목)</option>
          {parentOptions.map((p) => (
            <option key={p.id} value={p.id}>
              {"　".repeat(p.depth)}[{ACCOUNT_LEVEL_LABEL[p.level]}] {p.code} {p.name}
            </option>
          ))}
        </select>
        <p className="mt-1 text-xs text-brand-400">
          이 계정과목은 &quot;{ACCOUNT_LEVEL_LABEL[resultLevel]}&quot;이 됩니다.
        </p>
      </label>

      <label className="block">
        <span className="mb-1 block text-sm font-medium text-brand-800">구분</span>
        <select name="type" defaultValue={defaultType ?? "INCOME"} disabled={!!selectedParent} className="input">
          {ACCOUNT_TYPES.map((t) => (
            <option key={t} value={t}>
              {ACCOUNT_TYPE_LABEL[t]}
            </option>
          ))}
        </select>
        {selectedParent && (
          <p className="mt-1 text-xs text-brand-400">
            상위 계정과목({ACCOUNT_TYPE_LABEL[selectedParent.type]})의 구분을 따릅니다.
          </p>
        )}
      </label>
    </>
  );
}
