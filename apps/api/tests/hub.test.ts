import { describe, expect, it, vi } from 'vitest';
import { EventHub } from '../src/events/hub.js';
import type { PharmacyEvent } from '../src/events/types.js';

function eventFor(pharmacyId: string): PharmacyEvent {
  return {
    type: 'reservation.created',
    pharmacyId,
    timestamp: new Date().toISOString(),
    data: { groupId: 'group-1', status: 'CONFIRMED' }
  };
}

describe('EventHub', () => {
  it('delivers events only to the matching pharmacy', () => {
    const hub = new EventHub();
    const a = vi.fn();
    const b = vi.fn();

    hub.subscribe('pharmacy-a', a);
    hub.subscribe('pharmacy-b', b);

    hub.publish(eventFor('pharmacy-a'));

    expect(a).toHaveBeenCalledTimes(1);
    expect(b).not.toHaveBeenCalled();
  });

  it('delivers to every subscriber of the same pharmacy', () => {
    const hub = new EventHub();
    const a = vi.fn();
    const b = vi.fn();

    hub.subscribe('pharmacy-a', a);
    hub.subscribe('pharmacy-a', b);
    hub.publish(eventFor('pharmacy-a'));

    expect(a).toHaveBeenCalledTimes(1);
    expect(b).toHaveBeenCalledTimes(1);
  });

  it('stops delivering after unsubscribe', () => {
    const hub = new EventHub();
    const listener = vi.fn();
    const unsubscribe = hub.subscribe('pharmacy-a', listener);

    unsubscribe();
    hub.publish(eventFor('pharmacy-a'));

    expect(listener).not.toHaveBeenCalled();
  });

  it('does not break the remaining subscribers when one throws', () => {
    const hub = new EventHub();
    const throwing = vi.fn(() => {
      throw new Error('boom');
    });
    const ok = vi.fn();

    hub.subscribe('pharmacy-a', throwing);
    hub.subscribe('pharmacy-a', ok);

    expect(() => hub.publish(eventFor('pharmacy-a'))).not.toThrow();
    expect(ok).toHaveBeenCalledTimes(1);
  });

  it('reports subscriber counts per pharmacy and in total', () => {
    const hub = new EventHub();
    hub.subscribe('pharmacy-a', vi.fn());
    hub.subscribe('pharmacy-a', vi.fn());
    hub.subscribe('pharmacy-b', vi.fn());

    expect(hub.subscriberCount('pharmacy-a')).toBe(2);
    expect(hub.subscriberCount('pharmacy-b')).toBe(1);
    expect(hub.subscriberCount()).toBe(3);
  });
});
