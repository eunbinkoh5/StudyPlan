# StudyPlan REST API 최종 명세

기본 URL: `http://127.0.0.1:3000` · JSON 요청은 `Content-Type: application/json` 지정.

| Method | Path | 요청 본문 | 성공 상태 및 응답 |
|---|---|---|---|
| GET | /api/tasks | 없음 | 200, 과제 배열 (없으면 []) |
| GET | /api/tasks/:id | 없음 | 200, 과제 객체 |
| POST | /api/tasks | 과목명, 과제명, 마감일, 완료 여부, 메모 | 201, 생성 객체 |
| PUT | /api/tasks/:id | 과제 전체 필드(id 제외) | 200, 수정 객체 |
| PATCH | /api/tasks/:id | 변경할 필드만 (예: completed) | 200, 수정 객체 |
| DELETE | /api/tasks/:id | 없음 | 204, 응답 본문 없음 |

과제 데이터 예시 (id는 서버에서 UUID로 발급):

```json
{
  "subject": "기초웹개발론",
  "title": "StudyPlan 연동 실습",
  "dueDate": "2026-12-30",
  "completed": false,
  "memo": "Fetch API 활용"
}
```

- subject/title: 필수, 공백 제거 후 1~100자
- dueDate: 필수, 유효한 YYYY-MM-DD 날짜
- completed: boolean, POST/PUT에서 생략 시 false
- memo: 문자열, 최대 1000자, POST/PUT에서 생략 시 빈 문자열
- PATCH: 최소 한 필드 필요; 입력하지 않은 필드는 유지
- 오류 응답: `{"message":"오류 메시지"}`. 400(잘못된 입력), 403(허용되지 않은 출처), 404(과제/경로 없음), 413(본문 크기 초과), 500(서버 오류)
- 400: 잘못된 URI 인코딩, 빈 PATCH, 지원하지 않는 필드 또는 유효하지 않은 JSON도 포함한다.
- 413: 요청 본문 크기 제한은 32KB다.
- 500: 저장 파일 읽기 실패, JSON 손상, 필수 필드 누락 또는 중복 ID, 쓰기 실패를 구분하여 안내한다. 손상된 원본을 자동으로 덮어쓰지 않는다.
- CORS: 기본 실행은 같은 출처라 CORS가 필요 없다. 별도 로컬 개발 서버에서 API를 호출하는 경우 localhost, 127.0.0.1, ::1의 HTTP/HTTPS Origin만 허용한다. 외부 공개 서비스 또는 인증 기능을 구현한 것은 아니다.
