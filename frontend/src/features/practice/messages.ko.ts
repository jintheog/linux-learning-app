export const commands = [
  ['pwd', '현재 디렉터리의 전체 경로를 확인합니다.'],
  ['ls ..', '부모 디렉터리 안의 항목을 확인합니다.'],
  ['cd 경로', '지정한 디렉터리로 이동합니다.']
] as const;

export function hint(code: string, command: string, directory: string) {
  if (code === 'list_directories') {
    const path = command.trim().split(/\s+/)[1] ?? '';
    if (path && !path.includes('/') && !path.startsWith('~')) {
      return directory + ' 안에서 ' + path + ' 디렉터리를 찾을 수 없어요. 이웃 디렉터리는 부모(..)를 거쳐 이동해 보세요.';
    }
    return 'pwd로 현재 위치를 확인하고 ls ..로 부모 디렉터리를 살펴보세요.';
  }
  if (code === 'try_pwd_ls_cd') return '이 실습에서는 pwd, ls, cd를 사용할 수 있어요.';
  if (code === 'check_arguments') return '명령어 참고에서 이 실습에 사용할 수 있는 형식을 확인하세요.';
  return '';
}
