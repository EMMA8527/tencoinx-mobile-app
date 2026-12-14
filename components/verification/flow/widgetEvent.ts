/** What a message from the Dojah widget asks the app to do. It never decides the outcome: only the server does. */
export type WidgetEvent = 'submitted' | 'closed' | 'failed' | 'other';

function parse(raw: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(raw);
    return typeof value === 'object' && value !== null ? { ...value } : null;
  } catch {
    return null;
  }
}

/** Pure. The payload can carry the customer's ID data, so it is read here and never logged, stored or passed on. */
export function readWidgetEvent(raw: string): WidgetEvent {
  const payload = parse(raw);
  if (!payload) return 'other';
  const type = String(payload.type || payload.event || payload.action || payload.status || '').toLowerCase();
  if (
    type === 'success' ||
    type === 'completed' ||
    type === 'verification_completed' ||
    payload.verification_status === 'Completed' ||
    payload.status === true
  ) {
    return 'submitted';
  }
  if (type === 'close' || type === 'dismiss' || type === 'exit' || type === 'widget_closed') return 'closed';
  if (type === 'error' || type === 'failed') return 'failed';
  return 'other';
}
