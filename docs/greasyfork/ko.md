## Teams Meeting Exporter

**스크롤 없이 회의 대본을 저장하세요.** 지원되는 SharePoint Stream 페이지에서는 동영상을 보는 동안 대본이 자동으로 준비됩니다.

1. [Tampermonkey](https://www.tampermonkey.net/)를 설치한 다음 이 페이지 상단의 스크립트 설치 버튼을 누르고 Tampermonkey에서 확인하세요.
2. Teams 회의 요약 또는 Stream 녹화 페이지를 새로 고치고 대본을 여세요.
3. **준비 완료**가 표시되면 메모용 **TXT**, 자막용 **VTT**, 데이터 처리용 **JSON** 중 원하는 형식을 선택하고 **내보내기**를 누르세요. 여러 형식을 한 번에 저장할 수 있습니다.

**준비 완료**가 나타나지 않으면 **내보내기**를 눌러 보세요. **스크롤로 수집**이 표시되면 재생을 일시 중지하고 탭을 화면에 띄운 채 수집하세요.

![스크롤 없이 TXT와 VTT 내보내기](https://raw.githubusercontent.com/kongdayan/teams-transcript-exporter/main/docs/assets/demo.gif)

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

파일은 브라우저에서 생성됩니다. 저장 권한이 있는 대본만 보관하세요. 오디오 및 비디오 내보내기와 AI 분석은 향후 지원할 예정입니다.

[GitHub](https://github.com/kongdayan/teams-transcript-exporter) · MIT · wild goose · Microsoft와 무관한 독립 프로젝트입니다.
