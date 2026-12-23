# Paseo용 Scratchpad

[English](README.md) | 한국어

[Paseo](https://paseo.sh) 워크스페이스 탭 전체를 쓰는 빈 메모장입니다. 탭을 닫을 때 **저장**, **저장 안 함**, **취소** 중에서 고릅니다.

| 탭 전체에 바로 쓰기 | 닫을 때 저장 여부 선택 |
| --- | --- |
| ![탭 전체를 쓰는 스크래치패드](assets/screenshot-editor.png) | ![스크래치패드 저장 확인 창](assets/screenshot-close.png) |

| 동작 | 방법 |
| --- | --- |
| 새 스크래치패드 | 탭 줄의 `+` → 스크래치패드, 또는 `⌘⌥N` (`Ctrl+Alt+N`) |
| 먼저 닫지 않고 프로젝트에 저장 | `⌘S` (`Ctrl+S`) |
| 단축키 변경 | 설정 → 단축키 |

메모는 기본으로 `scratchpad/<날짜>-<첫 줄>.md`에 저장되며, 저장할 때 경로를 바꿀 수 있습니다. 기존 파일은 덮어쓰지 않습니다. 화면 언어는 Paseo에 설정된 언어를 따라갑니다.

## 설치

Paseo 0.22.3 이상이 필요합니다. 설정 → 플러그인에서 **플러그인 사용**을 켠 뒤 실행합니다.

```bash
paseo plugin add git:Terrorboy/paseo_scratchpad
```

macOS에서 `paseo` 명령이 없으면 `/Applications/Paseo.app/Contents/Resources/bin/paseo`를 사용합니다.

## 개인정보와 보안

- 플러그인은 네트워크 요청을 하지 않습니다. 메모는 내 Paseo 앱과 내 Paseo 데몬 사이에서만 오갑니다. 네트워크 API, 외부 URL, 허용 목록 밖의 import, 런타임 의존성이 들어오면 `tests/privacy.test.ts`가 실패합니다.
- 입력하는 동안 임시 내용을 `$PASEO_HOME/plugin-data/scratchpad/drafts`에 백업합니다. 암호화되지 않은 텍스트이며 본인 계정만 읽을 수 있습니다. 메모를 저장하거나 버리면 지워집니다.
- 심볼릭 링크를 거치더라도 워크스페이스 밖에는 저장할 수 없습니다.
- 메모 내용은 로그에 남기지 않습니다.

스크래치패드가 열린 워크스페이스를 보관(archive)할 때는 저장 여부를 묻지 않습니다. 임시 백업은 위 폴더에 남습니다.

## 프로젝트 구조

```text
paseo-plugin.json     플러그인 ID와 지원 Paseo 버전
index.client.tsx      앱 쪽: 패널, 단축키, 명령
index.server.ts       데몬 쪽: RPC 처리
client/
  scratch-panel.tsx   탭 화면
  save-dialog.tsx     저장 확인 창
  close-guard.ts      탭 닫힘 감지
  notes.ts            메모 상태와 임시 백업
  locales/            언어마다 JSON 파일 하나
server/
  drafts.ts           임시 백업 파일
  save-note.ts        프로젝트에 저장
shared/               RPC 계약과 파일 이름 규칙
tests/                단위, 번역, 개인정보 테스트
OVERVIEW.md           레지스트리 소개 문서
```

## 개발

1. 저장소를 복제하고 그 폴더를 `paseo plugin install /absolute/path/to/paseo_scratchpad`로 설치합니다. `npm install`을 한 번 실행한 뒤, 고칠 때마다 `npm run check`(타입 검사와 테스트)를 실행합니다.
2. `paseo plugin reload scratchpad`로 변경을 반영합니다. 오류는 `paseo plugin logs scratchpad`로 봅니다.
3. 새 버전을 낼 때는 `package.json`의 `version`을 올리고 `CHANGELOG.md`를 갱신합니다.
4. 더 새로운 Paseo API를 쓸 때는 `paseo-plugin.json`의 `requirements.paseo`와 `@getpaseo/plugin` 버전을 함께 올립니다.
5. `README.md`와 `README.ko.md`는 같은 내용으로 유지합니다.

### 닫은 탭이 다시 열리는 이유

Paseo의 닫기 확인 창(`tab.setModified`)에는 "저장하지 않고 닫기"와 "취소"만 있고, 플러그인이 "저장"을 추가할 수 없습니다. 그래서 `close-guard.ts`가 닫힌 탭을 바로 다시 열고 자체 확인 창을 띄웁니다. Paseo에 탭을 닫기 전에 실행되는 훅이 생기면 이 파일을 대체할 수 있습니다.

## 기여

번역 기여를 환영합니다. `client/locales/`에서 파일 하나를 고쳐 PR을 보내 주세요. [CONTRIBUTING.md](CONTRIBUTING.md)를 참고하세요.

## 라이선스

[MIT](LICENSE)
