## 개요

기본 다운로드 버튼이 없을 때도 깔끔한 **Microsoft Fluent 2** 플로팅 도구 모음으로 Microsoft Teams 및 SharePoint Stream 회의 대본을 **TXT**, **WebVTT**, **JSON**으로 내보냅니다.

- **Fluent 2 / Teams UI**: 반투명 아크릴 도구 모음, 라이트/다크 테마 자동 적응, 실시간 진행률 표시줄, 동영상 컨트롤을 가리지 않는 원클릭 최소화 지원.
- **6개 언어 기본 내장**: 페이지 또는 브라우저 언어에 따라 **English, 简体中文, Français, Deutsch, 한국어, 日本語**를 자동 감지합니다. 수동 언어 선택 메뉴는 없습니다.
- **100% 로컬 처리**: 모든 분석과 파일 생성이 브라우저 내에서만 실행되며 어떤 회의 내용도 외부로 전송되지 않습니다.

## 사용 방법

1. Microsoft Teams 회의 요약 또는 SharePoint Stream 녹화 페이지를 열고 **대본(Transcript)** 탭으로 이동합니다.
2. 대본 검색어가 입력되어 있다면 지워 주세요. DOM 수집 시 동영상을 일시 중지하고 탭을 활성 상태로 유지하세요.
3. `TXT`, `VTT`, `JSON` 중 하나 이상을 선택하고 **내보내기**를 클릭하면 한 번 수집한 데이터로 선택한 모든 파일을 생성합니다. 진행 상황이 실시간 표시되며 언제든 취소할 수 있습니다.
   점 6개 핸들이나 접힌 아이콘을 드래그하여 위치를 옮길 수 있습니다. 선택한 형식과 위치는 로컬에 저장됩니다.
4. 필요하지 않을 때는 최소화 버튼(`—`)을 눌러 작은 플로팅 아이콘으로 접어 둘 수 있습니다.

## 무결성 및 형식 안내

- Teams의 네이티브 구조화 대본 데이터를 우선 사용하며, 사용할 수 없을 때는 안정적인 항목 ID(중복 발화 보존), 전체 개수 및 연속 순서 검증, 누락 항목 재시도, 스크롤 위치 복원이 포함된 가상 목록 수집으로 자동 전환됩니다.
- 네이티브 JSON과 WebVTT(`text/vtt`)를 지원하며 페이지 응답을 자동 병합합니다. HTTPS/호스트 검사, 순환 방지 및 최대 50페이지 제한을 적용합니다. 긴 요청에는 단계별 시간 제한과 일시적 오류 시 최대 3회 재시도를 적용합니다.
- 숨겨진 탭에서는 DOM 수집을 일시 중지하고 활성화 시 재개하며, 지원되는 경우 Screen Wake Lock을 요청합니다. 항목 수집 후 완전성 검사에 실패하면 `-partial` 파일로 불완전한 내보내기를 명시적으로 선택할 수 있습니다. 취소, 회의 변경, 검색 중 또는 동영상 재생 중에는 제공되지 않습니다.
- 페이지에서 전체 개수를 제공하지 않는 경우 상태 표시줄과 파일 이름에 `unverified`가 명시됩니다.
- **TXT**와 **JSON**은 회의 이벤트 항목을 유지하며, **VTT**는 발화 자막만 출력합니다.

## AI 자동 설치 및 링크

- [GitHub 저장소 및 릴리스](https://github.com/kongdayan/teams-transcript-exporter)
- [AI 자동 설치 가이드 (`llms.txt`)](https://github.com/kongdayan/teams-transcript-exporter/blob/main/llms.txt)
- [이슈 제보](https://github.com/kongdayan/teams-transcript-exporter/issues)

## 면책 조항

접근 및 보관 권한이 있는 회의 내용만 내보내세요. 공개 이슈에 기밀 대본, 쿠키, 액세스 토큰 또는 서명된 URL을 절대 첨부하지 마세요. 본 스크립트는 **wild goose**가 [MIT 라이선스](https://github.com/kongdayan/teams-transcript-exporter/blob/main/LICENSE)에 따라 **있는 그대로(AS-IS)** 제공하며, Microsoft Corporation과 무관합니다.
