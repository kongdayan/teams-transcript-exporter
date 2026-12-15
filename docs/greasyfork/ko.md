## Teams Meeting Exporter

**스크롤 없이 Teams 회의 대본과 SharePoint Stream 녹음 오디오를 원클릭으로 저장하세요.** 원하는 항목을 직접 체크해 **TXT / VTT / JSON**(화자별 분할 지원)과 **M4A / WAV** 오디오를 함께 내보내고, 자동 감지·수동 완료 표시 및 **AI용 내보내기 기록 표 페이지**로 중복 없이 관리할 수 있습니다.

1. [Tampermonkey](https://www.tampermonkey.net/)를 설치한 다음 이 페이지 상단의 스크립트 설치 버튼을 누르고 Tampermonkey에서 확인하세요.
2. Teams 회의 요약 또는 Stream 녹화 페이지를 새로 고치고 대본을 여세요(Stream에서는 한 번 재생하거나 새로 고치면 오디오가 준비됩니다).
3. **대본**과 **오디오**를 체크하고(각 행 제목을 클릭하면 **TXT / VTT / JSON**, **화자별 분할**, **M4A / WAV** 설정 가능) 하단의 **원클릭 내보내기** 버튼을 누르세요.
4. **자동 감지 및 수동 완료 표시**: 이미 내보낸 회의는 조용히 건너뜁니다. 예전에 직접 받아 둔 녹화는 **이미 다운로드함? 수동 완료 표시**로 기록할 수 있습니다.
5. **전체 표 페이지(`🕒`)**: 검색·필터(**스크립트 / 수동**), 원클릭 **AI용 복사**(Markdown 표) 및 **TXT / CSV** 내보내기를 지원합니다.

**준비 완료**가 나타나지 않으면 **내보내기**를 눌러 보세요. **스크롤로 수집**이 표시되면 재생을 일시 중지하고 탭을 화면에 띄운 채 수집하세요.

![라이트/다크 모드 원클릭 내보내기 패널 및 자동 감지 화면](https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/docs/assets/ui-showcase.png)

![AI용 복사 및 TXT/CSV 내보내기를 지원하는 독립 기록 표 페이지](https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/docs/assets/history-table.png)

### 브라우저를 조작할 수 있는 AI에 복사할 요청문

```text
현재 브라우저 프로필에 Teams Meeting Exporter를 설치해 주세요.
프로젝트 주소는 https://github.com/kongdayan/teams-transcript-exporter 입니다.
Tampermonkey가 없다면 https://www.tampermonkey.net/ 에서 브라우저 공식 확장 프로그램 스토어로 이동해
설치를 시작하고 권한은 제가 확인하도록 해 주세요.
https://greasyfork.org/ko/scripts/593870-teams-transcript-exporter 에서
번호 593870, 작성자 wild goose, 이름 ‘Teams 회의 대본 내보내기’를 확인해 주세요.
중복 설치를 피하고 스크립트 설치 버튼을 눌러 Tampermonkey에서 설치를 완료해 주세요.
관리 화면에서 한 개만 활성화되어 있는지 확인하고 버전을 알려 주세요.
제한이 있으면 멈추세요. 회의를 열거나 대본을 다운로드하지 마세요.
```

모든 파일과 기록 메타데이터는 브라우저 로컬에서만 생성됩니다. 저장 권한이 있는 회의 내용만 보관하세요. 동영상 내보내기와 내장 AI 분석은 향후 지원할 예정입니다.

[GitHub](https://github.com/kongdayan/teams-transcript-exporter) · MIT · wild goose · Microsoft와 무관한 독립 프로젝트입니다.
