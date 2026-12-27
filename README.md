# StudyPlan — Week 5 Integration

기초웹개발론 학습공동체 지뇽2의 5회차 학습 목표에 맞춘 독립 실행용 웹사이트 코드. 기존 보고서의 화면 구성과 API 데이터 항목을 기준으로 새로 구성했으며, 기존 GitHub 저장소의 소스는 병합하지 않았다.

## 로컬 실행

Node.js 20 이상과 npm을 준비한다. VS Code로 이 폴더(package.json이 있는 위치)를 열고 터미널에서 실행한다.

```bash
npm install
npm start
```

브라우저에서 http://127.0.0.1:3000 을 연다. HTML 파일을 직접 더블클릭하거나 Live Server로 실행할 필요가 없다. Express 서버가 정적 파일과 API를 같은 포트에서 제공한다. 종료: Ctrl+C.

개발 중 자동 재실행은 `npm run dev` (서버 파일 변경 감시). npm 설치가 불가능한 경우 `npm run offline`으로 Node.js 내장 HTTP 서버를 실행할 수 있다. 이는 동일한 저장 로직과 API를 사용하는 별도 대체 모드로, Express 실습 자체를 대체했다고 기록해서는 안 된다. 두 모드는 동시에 실행하지 않는다.

## 구현 기능

- 대시보드: 전체/진행 중/완료 통계, 마감 예정 과제 최대 5개
- 일정 관리: 과제 등록·조회·수정·삭제, 완료 상태 변경, 검색·필터·정렬
- Fetch API, async/await, JSON 요청/응답, 성공/실패 안내, 서버 연결 실패 처리
- Express 라우팅, JSON 미들웨어, 서버 측 입력 검증, CORS 기본 정책
- `backend/data/tasks.json`에 JSON 파일 저장. 최초 실행 시 빈 배열로 자동 생성된다. 페이지 새로고침 및 서버 재시작 이후에도 데이터가 유지된다.

## 코드 구조

```text
StudyPlan-week5/
├── frontend/
│   ├── index.html
│   ├── css/style.css
│   └── js/{app,api}.js
├── backend/
│   ├── server.js          # Express 서버
│   ├── offline-server.js  # Node.js 내장 HTTP 대체 서버
│   ├── http.js            # API 라우트 정의 및 오류 처리
│   ├── store.js           # 데이터 검증 및 JSON 저장
│   └── data/tasks.example.json
├── docs/
│   ├── api-spec.md
│   ├── test-results.md
│   └── troubleshooting.md
├── tests/api.test.js
├── package.json
├── .gitignore
└── README.md
```

## 테스트

```bash
npm test                # 의존성 설치 없이 공통 API를 오프라인 HTTP 서버로 테스트
npm run test:express    # npm install 이후 실제 Express 서버 경로 테스트
```

테스트는 임시 데이터 파일을 사용하므로 실제 입력한 과제에 영향을 주지 않는다. 제작 환경에서는 npm 레지스트리 연결과 Chromium 로컬 URL 접근이 차단되었으므로 Express 및 실제 브라우저 테스트는 로컬에서 추가 진행해야 한다. `docs/test-results.md` 참고.

## GitHub 업로드

실제 과제 데이터 파일과 node_modules는 .gitignore에 포함된다. 테스트용 데이터는 개인 정보 없이 입력한다. 새 저장소를 사용할 때만 아래 명령을 사용하고, 기존 저장소라면 먼저 백업 및 변경사항 비교 후 병합한다.

```bash
git init
git add .
git commit -m "feat: integrate StudyPlan frontend and backend"
git branch -M main
git remote add origin <본인의 GitHub 저장소 URL>
git push -u origin main
```

GitHub는 소스코드 저장소이며 GitHub Pages만으로 Node.js/Express 백엔드를 실행할 수 없다. 공개 배포는 별도 서버 호스팅이 필요하다. 이 프로젝트는 단일 사용자·단일 서버 프로세스의 로컬 학습용이며 로그인, 접근 권한, 다중 사용자 동시 저장 기능은 범위에 포함하지 않는다.
