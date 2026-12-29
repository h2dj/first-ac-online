/**
 * 앱 전역에서 쓰는 키보드 단축키 정의를 한 곳에 모아 둡니다. 실제 키 바인딩(레이아웃의
 * KeyboardShortcuts)과 안내 화면(/help, 사이드바 "도움말")이 같은 목록을 보도록 하기 위함입니다.
 */

export type NavShortcut = {
  key: string;
  href: string;
  label: string;
  /** true면 열람자(읽기 전용)에게는 노출/바인딩하지 않습니다. */
  requiresEdit?: boolean;
};

/** 주요 메뉴로 바로 이동하는 전역 단축키. 입력창에 포커스가 있을 때는 동작하지 않습니다. */
export const GLOBAL_NAV_SHORTCUTS: NavShortcut[] = [
  { key: "h", href: "/", label: "대시보드" },
  { key: "l", href: "/ledger", label: "원장" },
  { key: "b", href: "/ledger/import", label: "은행거래 가져오기" },
  { key: "i", href: "/vouchers/income/new", label: "수입 결의", requiresEdit: true },
  { key: "x", href: "/vouchers/expense/new", label: "지출 결의", requiresEdit: true },
  { key: "p", href: "/projects", label: "사업/프로젝트" },
  { key: "r", href: "/reports", label: "결산서" },
  { key: "c", href: "/counterparties", label: "거래처별 현황" },
  { key: "s", href: "/settings", label: "설정" },
  { key: "?", href: "/help", label: "도움말" },
];

export type ActionShortcutDoc = {
  keys: string;
  description: string;
  requiresEdit?: boolean;
};

/** 화면 안에서의 동작(수정/이동/검색 등)에 연결된 단축키. */
export const ACTION_SHORTCUTS: ActionShortcutDoc[] = [
  { keys: "e", description: "결의서·사업 상세 화면에서 수정 화면 열기", requiresEdit: true },
  { keys: "Esc", description: "목록으로 돌아가기 / 열려 있는 팝업 닫기" },
  { keys: "/", description: "검색·필터 입력창으로 커서 이동" },
  { keys: "n", description: "새 항목 등록 (등록 화면이 있는 목록 화면에서)", requiresEdit: true },
];
