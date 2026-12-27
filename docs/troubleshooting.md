# 연동 시 점검할 오류 및 해결 방법

다음은 예상 오류와 확인 방법이며 실제 팀 활동에서 발생한 오류라고 단정하지 않는다.

| 상황 | 원인 및 해결 방법 |
|---|---|
| npm install 실패 | 인터넷 연결과 npm 레지스트리 접근을 확인한다. 임시로 npm run offline 사용 가능. |
| Cannot find package 'express' | 프로젝트 최상위 폴더에서 npm install 실행 |
| EADDRINUSE | 이미 실행 중인 서버를 Ctrl+C로 종료하거나 PORT 환경변수를 변경 |
| Failed to fetch | 서버 실행 상태와 브라우저 주소를 확인하고 Network 탭에서 요청 확인 |
| 400 Bad Request | JSON 필드 이름, Content-Type, 필수 입력값, 날짜 및 boolean 자료형 확인 |
| 404 Not Found | 엔드포인트와 대상 id 확인 |
| CORS 오류 | 기본적으로 Express가 제공하는 http://127.0.0.1:3000에서 실행. 별도 프론트엔드 서버를 쓰면 API URL과 허용 Origin 설정을 확인 |
| 새로고침 후 데이터 없음 | backend/data/tasks.json 내용과 파일 쓰기 권한 확인 |

## 실제 해결 기록 (활동 중 작성)

- 오류 발생 상황:
- 원인:
- 수정 코드 및 해결 방법:
- 재현/검증 결과:
