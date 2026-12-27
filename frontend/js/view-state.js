// 조회 상태와 통신 실패의 의미를 분리한다.
export function listStateMessage(state) {
  if (state === 'loading') return ['학습 일정을 불러오는 중입니다.', '서버에서 과제 데이터를 조회하고 있습니다.'];
  if (state === 'error') return ['과제 데이터를 불러오지 못했습니다.', '서버 상태를 확인한 뒤 새로고침 버튼을 눌러 주세요.'];
  return null;
}
export function connectionAfterError(error) {
  if (error?.kind === 'network') return 'offline';
  if (error?.kind === 'http' || error?.kind === 'protocol') return 'online';
  return 'unknown';
}
export function mutationErrorMessage(error) {
  const message = error?.message || '요청을 처리하지 못했습니다.';
  return error?.kind === 'network' || error?.kind === 'protocol'
    ? `${message} 변경이 저장되었는지 확인한 후 다시 시도해 주세요.`
    : message;
}
