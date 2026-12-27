# StudyPlan — 최종 웹 프로젝트

기초웹개발론 학습공동체 지뇽2의 대학생 과제 및 학습 일정 관리 웹사이트. HTML·CSS·JavaScript 기반 프론트엔드와 Node.js·Express REST API를 연결하고, 과제 데이터를 JSON 파일에 저장하는 단일 사용자용 로컬 학습 프로젝트다.

## 주요 기능

- 대시보드: 전체·진행 중·완료 과제 수, 완료율, 3일 이내 마감, 기한 초과, 마감일 순 미완료 과제 최대 5개
- 일정 관리: 과제 등록·조회·수정·삭제, 완료 상태 변경, 과목명·과제명 검색, 전체·진행 중·마감 임박·기한 초과·완료 필터, 정렬 및 초기화
- 사용자 인터페이스: 반응형 화면, 모바일 터치 영역, 입력값 검증, 로딩·빈 목록·오류 상태 구분, 키보드 포커스 복원
- REST API: HTTP 상태 코드, JSON 요청·응답, CORS 로컬 정책, 네트워크 오류 및 변경 성공 후 조회 실패 안내
- 데이터 저장: `backend/data/tasks.json` 자동 생성, UUID 식별자, 저장 무결성 확인, 임시 파일 교체 방식 저장

## 실행 방법

Node.js 20 이상과 npm이 필요하다. 프로젝트 최상위 폴더에서 실행한다.

```bash
npm ci
npm start
```

브라우저에서 http://127.0.0.1:3000 을 연다. Express가 정적 파일과 REST API를 같은 포트에서 제공하므로 HTML을 직접 열거나 Live Server를 별도로 실행할 필요가 없다. 종료는 Ctrl+C.

- `npm run dev`: 서버 파일 변경 감시
- `npm run offline`: npm 패키지 설치가 어려울 때 사용하는 Node.js 내장 HTTP 대체 서버. Express 실행 및 테스트와 구분한다.
- `PORT`, `DATA_FILE` 환경변수로 포트와 저장 파일 경로를 지정할 수 있다. 두 서버를 동시에 실행하지 않는다.

## 프로젝트 구조

```text
StudyPlan/
├── frontend/
│   ├── index.html
│   ├── css/style.css
│   └── js/
│       ├── app.js         # 화면 렌더링과 이벤트
│       ├── api.js         # Fetch API 및 오류 분류
│       ├── task-view.js   # 날짜·통계·필터 로직
│       └── view-state.js  # 조회 및 오류 상태
├── backend/
│   ├── server.js          # Express
│   ├── offline-server.js  # 내장 HTTP 대체 서버
│   ├── http.js            # REST API 및 오류 응답
│   ├── store.js           # 데이터 검증과 JSON 저장
│   └── data/tasks.example.json
├── tests/
│   ├── api.test.js
│   ├── backend-final.test.js
│   ├── frontend-api.test.js
│   ├── task-view.test.js
│   └── ui-offline-check.py
├── docs/
├── package.json
└── package-lock.json
```

## 테스트

```bash
npm test
npm run test:frontend
npm run test:express
```

`npm test`는 npm 의존성 없이 Node.js 내장 HTTP 서버 및 프론트엔드 단위 테스트를 실행한다. `npm run test:express`는 `npm ci` 이후 실제 Express 경로를 별도로 검증한다. 모든 API 테스트는 임시 데이터 파일을 사용한다.

선택 사항: Python과 Chromium을 이용한 UI 검증(모의 API).

```bash
python -m pip install playwright
python -m playwright install chromium
python tests/ui-offline-check.py
```

시스템 Chromium을 사용하는 경우 `CHROMIUM_PATH` 환경변수에 실행 파일 경로를 설정할 수 있다. 이 검사는 브라우저에서 HTML/CSS와 JavaScript를 실행하지만 실제 HTTP 연동 E2E 검사는 아니다.

2026-12-27 최종 검토에서 `npm test` 30개 및 Chromium 모의 API 검증 9개 그룹을 통과했다. Express 패키지 설치 제한과 브라우저의 직접 로컬 주소 접근 차단으로 실제 Express 및 브라우저–서버 E2E 검증은 남아 있다. 자세한 범위는 [테스트 기록](docs/test-results.md)을 참고한다.

## 기술 문서 및 시연

- [API 명세](docs/api-spec.md)
- [테스트 기록](docs/test-results.md)
- [오류 해결 방법](docs/troubleshooting.md)
- [최종 개선 이력](docs/changelog.md)
- [최종 시연 가이드](docs/demo-guide.md)
- [프로젝트 요약](docs/project-summary.md)
- [기술적 회고 및 팀원별 회고 작성 안내](docs/retrospective.md)

## 데이터 및 배포 범위

실제 입력한 과제 파일과 node_modules는 Git에 포함하지 않는다. 저장 파일이 손상되면 원본을 먼저 백업하고 정상 JSON 및 각 과제의 필드와 ID를 확인한다. 손상된 파일을 빈 배열로 자동 덮어쓰지 않는다.

현재 프로젝트는 단일 사용자·단일 Node.js 프로세스의 로컬 학습용이며 인증, 다중 사용자, DB 기반 동시성 제어, 공개 서버 배포는 범위 밖이다. GitHub Pages는 Express 서버를 실행하지 못한다. 실제 공개 서비스로 운영하려면 별도 호스팅, 인증과 권한 제어, 영속 저장소 및 보안 검토가 필요하다.
