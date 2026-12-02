/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** API 서버 base URL. 기본값은 로컬 개발 api(8787) */
  readonly VITE_API_URL?: string
  /** 텔레그램 밖(브라우저)에서 개발할 때 mock initData 인증을 허용할지 여부. 'true'일 때만 활성화 */
  readonly VITE_DEV_MOCK_TMA?: string
  /** 설정 시트에 표시할 앱 버전. vite.config.ts가 package.json 버전으로 채워준다 (없으면 'dev') */
  readonly VITE_APP_VERSION?: string
  /** 'true'면 서버 없이 같은 탭 안에서 API를 돌리는 브라우저 체험판 빌드 (`--mode demo`) */
  readonly VITE_BROWSER_DEMO?: string
  /** 'true'면 큰 당첨 오버레이 사전 준비(R2)를 켠다. 기본 꺼 둠 — 실기기 측정 전까지 */
  readonly VITE_CELEBRATION_PREWARM?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
