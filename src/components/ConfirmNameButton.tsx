"use client";

import { useState } from "react";

/** 되돌릴 수 없는 작업 전에, 대상 이름을 정확히 입력해야만 버튼이 활성화됩니다. */
export default function ConfirmNameButton({
  expectedName,
  fieldName = "confirmName",
  label,
}: {
  expectedName: string;
  fieldName?: string;
  label: string;
}) {
  const [value, setValue] = useState("");
  const matched = value.trim() === expectedName;

  return (
    <div className="space-y-3">
      <label className="block">
        <span className="mb-1 block text-sm font-medium text-brand-800">
          확인을 위해 단체명 <span className="font-semibold text-rose-600">&quot;{expectedName}&quot;</span>을
          정확히 입력하세요
        </span>
        <input
          type="text"
          name={fieldName}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          autoComplete="off"
          className="input"
        />
      </label>
      <button
        type="submit"
        disabled={!matched}
        className="inline-flex items-center justify-center rounded-md bg-rose-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-rose-700 disabled:cursor-not-allowed disabled:bg-rose-200"
      >
        {label}
      </button>
    </div>
  );
}
