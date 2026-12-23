# Scratchpad — Paseo 플러그인

[English](README.md) | 한국어

워크스페이스 탭 전체를 쓰는 임시 메모장입니다. 탭을 닫을 때 **저장 / 저장 안 함 / 취소**를 고릅니다.

| 동작 | 방법 |
| --- | --- |
| 새 스크래치패드 | 탭 줄의 `+` → 스크래치패드, 또는 `⌘⌥N` (`Ctrl+Alt+N`) |
| 닫지 않고 프로젝트에 저장 | `⌘S` (`Ctrl+S`) |
| 단축키 변경 | 설정 → 단축키 |

기본 저장 경로는 `scratchpad/날짜-첫줄.md`이며 저장할 때 바꿀 수 있습니다. 기존 파일은 덮어쓰지 않습니다.

## 설치

설정 → 플러그인에서 **플러그인 사용**을 켠 뒤:

```bash
paseo plugin add git:Terrorboy/paseo_scratchpad
```

`paseo` 명령이 없으면 `/Applications/Paseo.app/Contents/Resources/bin/paseo`를 사용합니다.

## 폴더 구조

```text
paseo-plugin.json     플러그인 ID, 지원 Paseo 버전
index.client.tsx      앱 쪽 등록 (패널, 단축키, 명령)
index.server.ts       데몬 쪽 등록 (RPC)
client/
  scratch-panel.tsx   탭 화면
  save-dialog.tsx     저장 확인 창
  close-guard.ts      탭 닫힘 감지
  notes.ts            메모 상태와 임시 백업
  locales/            Paseo 지원 언어 9개 문구 (앱 언어를 따라감)
server/
  drafts.ts           임시 백업 파일
  save-note.ts        프로젝트에 저장
shared/               RPC 계약, 파일 이름 규칙
tests/                단위 테스트, 외부 전송 방지 검사
CONTRIBUTING.md       번역 및 코드 기여 방법
README.md             영어 기본 문서 (이 문서는 README.ko.md)
OVERVIEW.md           레지스트리 소개 문서 (영어 필수)
CHANGELOG.md          버전별 변경 내역
```

## 업데이트 절차

1. 저장소를 복제한 폴더를 `paseo plugin install /절대/경로/paseo_scratchpad`로 설치해 두고, 코드를 고친 뒤 `npm run check` (타입 검사 + 테스트)를 실행합니다.
2. `paseo plugin reload scratchpad`로 반영합니다. 오류는 `paseo plugin logs scratchpad`로 봅니다.
3. 사용법이 바뀌면 `README.md`와 `README.ko.md`를 함께 고칩니다.
4. `package.json`의 `version`을 올리고 `CHANGELOG.md`에 적습니다.
5. 새 Paseo API를 쓰면 `paseo-plugin.json`의 `requirements.paseo`와 `@getpaseo/plugin` 버전을 함께 올립니다.

## 번역 기여

언어마다 `client/locales/<언어>.json` 파일 하나입니다. 그 파일만 고쳐서 PR하면 되고, 빠진 키나 잘못된 `{{변수}}`는 `npm run check`가 잡습니다. 자세한 내용은 [CONTRIBUTING.md](CONTRIBUTING.md)에 있습니다.

## 보안 원칙

- 플러그인은 네트워크 요청을 하지 않습니다. `tests/privacy.test.ts`가 네트워크 API, 외부 URL, 허용 목록 밖의 import, 런타임 의존성을 막습니다.
- 임시 백업은 `$PASEO_HOME/plugin-data/scratchpad/drafts`에 `0600` 권한의 평문으로 두고, 저장하거나 버리면 지웁니다.
- 저장 경로는 심볼릭 링크를 포함해 워크스페이스 밖으로 나갈 수 없습니다.
- 메모 내용은 로그에 남기지 않습니다.

## 왜 탭을 다시 여나

Paseo의 닫기 확인 창(`tab.setModified`)에는 "저장하지 않고 닫기"와 "취소"만 있고 "저장"을 넣을 수 없습니다. 그래서 `close-guard.ts`가 닫힌 탭을 바로 다시 열고 자체 확인 창을 띄웁니다. Paseo가 닫기 전 훅을 제공하면 이 파일을 교체하면 됩니다.

## 라이선스

[MIT](LICENSE)
