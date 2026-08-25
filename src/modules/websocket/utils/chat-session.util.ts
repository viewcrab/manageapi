export const CHAT_TABLE_COUNT = 64;

export function generateSessionId(userId1: string, userId2: string): string {
  if (!userId1 || !userId2) {
    throw new Error('User IDs cannot be empty');
  }
  const sorted = [userId1, userId2].sort();
  return `${sorted[0]}_${sorted[1]}`;
}

export function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash;
  }
  return Math.abs(hash);
}

export function getTableIndex(sessionId: string): number {
  return hashString(sessionId) % CHAT_TABLE_COUNT;
}

export function getTableName(sessionId: string): string {
  const index = getTableIndex(sessionId);
  return `chat_messages_${index}`;
}

export function getTableNameByUserIds(
  userId1: string,
  userId2: string,
): string {
  const sessionId = generateSessionId(userId1, userId2);
  return getTableName(sessionId);
}

/**
 * 群聊消息分片：直接按 groupId 哈希到 64 张表之一
 * 与单聊共用同一套分片表，分片键为 groupId（与 getTableName 一致）
 */
export function getTableNameByGroupId(groupId: string): string {
  if (!groupId) {
    throw new Error('groupId cannot be empty');
  }
  return getTableName(groupId);
}
