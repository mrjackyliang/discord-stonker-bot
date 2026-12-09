import type {
  Lib_Notifications_App,
  Lib_Notifications_Dependencies,
  Lib_Notifications_Notification,
  Lib_Notifications_NotificationInputSchema_Returns,
  Lib_Notifications_NotificationServiceBody,
} from '../../lib/notifications.d.ts';

export type Tests_Lib_Notifications_App = Lib_Notifications_App;
export type Tests_Lib_Notifications_Dependencies = Lib_Notifications_Dependencies;
export type Tests_Lib_Notifications_Notification = Lib_Notifications_Notification;
export type Tests_Lib_Notifications_Reason = string;
export type Tests_Lib_Notifications_Result = ReturnType<Lib_Notifications_NotificationInputSchema_Returns['safeParse']>;
export type Tests_Lib_Notifications_ServiceResult = ReturnType<Lib_Notifications_NotificationServiceBody['safeParse']>;
