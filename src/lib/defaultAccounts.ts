import type { AccountType } from "@/types";

export type DefaultAccount = {
  code: string;
  name: string;
  type: AccountType;
  sortOrder: number;
  description: string;
};

/** 새 단체를 만들 때 기본으로 채워주는 계정과목 목록. */
export const DEFAULT_ACCOUNTS: DefaultAccount[] = [
  // 수입 계정과목
  { code: "411", name: "회비", type: "INCOME", sortOrder: 1, description: "회원이 납부하는 정기/비정기 회비" },
  { code: "412", name: "후원금", type: "INCOME", sortOrder: 2, description: "개인·기업 후원금" },
  { code: "413", name: "보조금", type: "INCOME", sortOrder: 3, description: "정부·지자체 보조금" },
  { code: "414", name: "사업수입", type: "INCOME", sortOrder: 4, description: "수익사업 및 프로그램 참가비 등" },
  { code: "415", name: "이자수익", type: "INCOME", sortOrder: 5, description: "예금 이자 등 금융수익" },
  { code: "419", name: "기타수입", type: "INCOME", sortOrder: 9, description: "기타 잡수입" },
  // 지출 계정과목
  { code: "511", name: "인건비", type: "EXPENSE", sortOrder: 1, description: "급여, 4대보험, 퇴직급여 등" },
  { code: "512", name: "사업비", type: "EXPENSE", sortOrder: 2, description: "사업/프로젝트 직접 집행 비용" },
  { code: "513", name: "관리운영비", type: "EXPENSE", sortOrder: 3, description: "사무실 운영에 필요한 일반관리비" },
  { code: "514", name: "임차료", type: "EXPENSE", sortOrder: 4, description: "사무실/시설 임차료" },
  { code: "515", name: "여비교통비", type: "EXPENSE", sortOrder: 5, description: "출장비, 교통비" },
  { code: "516", name: "회의비", type: "EXPENSE", sortOrder: 6, description: "회의, 워크숍 관련 비용" },
  { code: "517", name: "인쇄홍보비", type: "EXPENSE", sortOrder: 7, description: "인쇄, 홍보, 디자인 비용" },
  { code: "518", name: "수수료", type: "EXPENSE", sortOrder: 8, description: "송금·결제 수수료 등" },
  { code: "519", name: "기타지출", type: "EXPENSE", sortOrder: 9, description: "기타 잡지출" },
];
