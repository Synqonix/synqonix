/**
 * Domain events emitted by the tasks module. Notifications (phase 8), automations and
 * integrations subscribe to these instead of being called from the services.
 */
export const TaskEvents = {
  created: 'task.created',
  updated: 'task.updated',
  statusChanged: 'task.status_changed',
  assigned: 'task.assigned',
  commented: 'task.commented',
  mentioned: 'task.mentioned',
  /** Position (and possibly status) changed by dragging a card. */
  ranked: 'task.ranked',
  deleted: 'task.deleted',
  /** Moved to another project; `fromProjectId` is where it used to live. */
  moved: 'task.moved',
  /**
   * Something belonging to the task changed (checklist, attachment, link, comment edit, time). Only live
   * clients listen: it does not trigger notifications, webhooks or automation rules.
   */
  touched: 'task.touched',
} as const;

export interface TaskEventBase {
  workspaceId: string;
  projectId: string;
  taskId: string;
  taskKey: string;
  /** User who caused the event. */
  actorId: string;
}

export interface TaskAssignedEvent extends TaskEventBase {
  assigneeIds: string[];
  /** Set when these people were reached through a team the task was assigned to. */
  viaTeam?: string;
}

export interface TaskStatusChangedEvent extends TaskEventBase {
  from: string;
  to: string;
}

export interface TaskCommentedEvent extends TaskEventBase {
  commentId: string;
}

export interface TaskMentionedEvent extends TaskEventBase {
  mentionedUserIds: string[];
  /** Where the mention happened. */
  source: 'comment' | 'description';
  commentId?: string;
}

export interface TaskRankedEvent extends TaskEventBase {
  statusId: string;
}

export interface TaskMovedEvent extends TaskEventBase {
  fromProjectId: string;
  /** The task's key before the move. `taskKey` is the new one, which the old project's watchers may not be allowed to see. */
  fromTaskKey: string;
}

export type TaskEvent =
  | { name: typeof TaskEvents.created; payload: TaskEventBase }
  | { name: typeof TaskEvents.updated; payload: TaskEventBase & { fields: string[]; sprintIds?: string[] } }
  | { name: typeof TaskEvents.statusChanged; payload: TaskStatusChangedEvent }
  | { name: typeof TaskEvents.assigned; payload: TaskAssignedEvent }
  | { name: typeof TaskEvents.commented; payload: TaskCommentedEvent }
  | { name: typeof TaskEvents.mentioned; payload: TaskMentionedEvent }
  | { name: typeof TaskEvents.ranked; payload: TaskRankedEvent }
  | { name: typeof TaskEvents.deleted; payload: TaskEventBase & { sprintIds?: string[] } }
  | { name: typeof TaskEvents.moved; payload: TaskMovedEvent };

/** The caller's own timer or time entries changed (in any editor or the web app). Delivered to their other devices. */
export const TimeEvents = { changed: 'time.changed' } as const;
export interface TimeChangedEvent { userId: string; workspaceId: string }

/** Fields a `touched` event can name. */
export type TouchedField = 'checklists' | 'attachments' | 'relations' | 'comments' | 'time';

export interface TaskTouchedEvent extends TaskEventBase {
  fields: TouchedField[];
}

/** Tells live clients that part of a task changed. `project`/`task` are the rows the access check returned. */
export function touched(
  events: { emit(name: string, payload: unknown): unknown },
  m: { workspaceId: string; userId: string },
  project: { id: string; key: string },
  task: { id: string; number: number },
  ...fields: TouchedField[]
) {
  const payload: TaskTouchedEvent = {
    workspaceId: m.workspaceId, projectId: project.id, taskId: task.id, taskKey: `${project.key}-${task.number}`, actorId: m.userId, fields,
  };
  events.emit(TaskEvents.touched, payload);
}
