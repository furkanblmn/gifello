import { NotificationType } from '@prisma/client';

/** Short Turkish action text shown next to the actor username. */
export const NOTIFICATION_ACTION_TEXT: Record<NotificationType, string> = {
  FOLLOW_REQUEST: 'seni takip etmek istiyor',
  FOLLOW_ACCEPTED: 'takip isteğini kabul etti',
  NEW_FOLLOWER: 'seni takip etmeye başladı',
  SCENT_POST_NEARBY: 'yakınında bir koku postu paylaştı',
  POST_LIKE: 'gönderini beğendi',
  COMMENT_LIKE: 'yorumunu beğendi',
  COMMENT_REPLY: 'yorumuna yanıt verdi',
  POST_COMMENT: 'gönderine yorum yaptı',
  MENTION_IN_POST: 'bir gönderide senden bahsetti',
  MENTION_IN_COMMENT: 'bir yorumda senden bahsetti',
  MESSAGE_RECEIVED: 'sana mesaj gönderdi',
  REPORT_STATUS_UPDATED: 'şikayetinin durumu güncellendi',
};

type PreferenceKey =
  | 'followNotificationsEnabled'
  | 'likeNotificationsEnabled'
  | 'commentNotificationsEnabled'
  | 'mentionNotificationsEnabled'
  | 'messageNotificationsEnabled';

export const NOTIFICATION_PREFERENCE: Partial<
  Record<NotificationType, PreferenceKey>
> = {
  FOLLOW_REQUEST: 'followNotificationsEnabled',
  FOLLOW_ACCEPTED: 'followNotificationsEnabled',
  NEW_FOLLOWER: 'followNotificationsEnabled',
  POST_LIKE: 'likeNotificationsEnabled',
  COMMENT_LIKE: 'likeNotificationsEnabled',
  COMMENT_REPLY: 'commentNotificationsEnabled',
  POST_COMMENT: 'commentNotificationsEnabled',
  MENTION_IN_POST: 'mentionNotificationsEnabled',
  MENTION_IN_COMMENT: 'mentionNotificationsEnabled',
  MESSAGE_RECEIVED: 'messageNotificationsEnabled',
};
