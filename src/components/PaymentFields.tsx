"use client";

import { useState } from "react";
import { financialAccountLabel, PAYMENT_METHOD_LABEL } from "@/lib/utils";
import { PAYMENT_METHODS } from "@/types";

type FinancialAccountOption = {
  id: string;
  type: string;
  name: string;
  bankName: string | null;
  accountNumber: string | null;
  cardCompany: string | null;
  cardNumberMasked: string | null;
  isDefault: boolean;
};

/**
 * 결제 수단 + 통장/카드 선택란. 새 결의서 작성 시(autoApplyDefault)에는 결제 수단에 맞는
 * 기본 통장/카드를 자동으로 선택해 두고, 지급방법을 바꾸면 그에 맞는 기본값으로 따라
 * 바뀝니다(사용자가 통장/카드를 직접 고른 뒤에는 더 이상 자동으로 바꾸지 않습니다).
 */
export default function PaymentFields({
  financialAccounts,
  initialPaymentMethod,
  initialFinancialAccountId,
  autoApplyDefault,
}: {
  financialAccounts: FinancialAccountOption[];
  initialPaymentMethod: string;
  initialFinancialAccountId: string;
  autoApplyDefault: boolean;
}) {
  const defaultBankId = financialAccounts.find((fa) => fa.type === "BANK" && fa.isDefault)?.id ?? "";
  const defaultCardId = financialAccounts.find((fa) => fa.type === "CARD" && fa.isDefault)?.id ?? "";

  const [paymentMethod, setPaymentMethod] = useState(initialPaymentMethod);
  const [financialAccountId, setFinancialAccountId] = useState(() => {
    if (initialFinancialAccountId) return initialFinancialAccountId;
    if (!autoApplyDefault) return "";
    return initialPaymentMethod === "CARD" ? defaultCardId : defaultBankId;
  });
  const [touched, setTouched] = useState(false);

  function handlePaymentMethodChange(value: string) {
    setPaymentMethod(value);
    if (autoApplyDefault && !touched) {
      setFinancialAccountId(value === "CARD" ? defaultCardId : defaultBankId);
    }
  }

  return (
    <>
      <label className="block">
        <span className="mb-1 block text-sm font-medium text-brand-800">결제 수단</span>
        <select
          name="paymentMethod"
          value={paymentMethod}
          onChange={(e) => handlePaymentMethodChange(e.target.value)}
          className="input"
        >
          {PAYMENT_METHODS.map((m) => (
            <option key={m} value={m}>
              {PAYMENT_METHOD_LABEL[m]}
            </option>
          ))}
        </select>
      </label>

      <label className="block">
        <span className="mb-1 block text-sm font-medium text-brand-800">통장/카드</span>
        <select
          name="financialAccountId"
          value={financialAccountId}
          onChange={(e) => {
            setFinancialAccountId(e.target.value);
            setTouched(true);
          }}
          className="input"
        >
          <option value="">(미지정)</option>
          {financialAccounts.map((fa) => (
            <option key={fa.id} value={fa.id}>
              {financialAccountLabel(fa)}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}
