import type {
  Lib_Notifications_Service,
  Lib_Notifications_Target,
} from '../../../lib/notifications.d.ts';

export type Tests_Lib_Notifiers_Registry_Adapter = (abstract new (...args: never[]) => unknown) & {
  validate: (key: string, value: string) => boolean;
};
export type Tests_Lib_Notifiers_Registry_Case = {
  adapter: Tests_Lib_Notifiers_Registry_Adapter;
  service: Lib_Notifications_Service;
};
export type Tests_Lib_Notifiers_Registry_Cases = Tests_Lib_Notifiers_Registry_Case[];
export type Tests_Lib_Notifiers_Registry_CreateTarget_Service = Lib_Notifications_Service;
export type Tests_Lib_Notifiers_Registry_CreateTarget_Returns = Lib_Notifications_Target;
export type Tests_Lib_Notifiers_Registry_UnknownService = Lib_Notifications_Service;
