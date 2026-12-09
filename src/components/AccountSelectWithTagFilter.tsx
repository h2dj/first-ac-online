"use client";

import { useState } from "react";

type AccountOption = { id: string; code: string; name: string; label: string; tagNames: string[] };

export default function AccountSelectWithTagFilter({
  name,
  accounts,
  defaultValue,
  required,
  emptyOptionLabel,
}: {
  name: string;
  accounts: AccountOption[];
  defaultValue?: string;
  required?: boolean;
  emptyOptionLabel?: string;
}) {
  const allTags = [...new Set(accounts.flatMap((a) => a.tagNames))].sort((a, b) => a.localeCompare(b));
  const [tag, setTag] = useState("");
  const filtered = tag ? accounts.filter((a) => a.tagNames.includes(tag)) : accounts;

  return (
    <div>
      {allTags.length > 0 && (
        <select
          value={tag}
          onChange={(e) => setTag(e.target.value)}
          className="input mb-1.5 py-1 text-xs text-brand-500"
        >
          <option value="">태그로 좁혀보기 (전체)</option>
          {allTags.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      )}
      <select name={name} defaultValue={defaultValue ?? ""} required={required} className="input">
        <option value="" disabled={required}>
          {emptyOptionLabel ?? "선택하세요"}
        </option>
        {filtered.map((a) => (
          <option key={a.id} value={a.id}>
            {a.label}
          </option>
        ))}
      </select>
    </div>
  );
}
