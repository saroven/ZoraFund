import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useToastStore } from './toastStore';

describe('toastStore', () => {
  beforeEach(() => {
    useToastStore.setState({ toasts: [], activeConfirm: null });
    vi.useRealTimers();
  });

  it('adds toasts with generated ids and dismisses by id', () => {
    const { showToast, dismissToast } = useToastStore.getState();
    showToast({ type: 'success', title: 'Saved', duration: 0 });
    showToast({ type: 'error', title: 'Failed', duration: 0 });

    const { toasts } = useToastStore.getState();
    expect(toasts).toHaveLength(2);
    expect(toasts[0].id).not.toBe(toasts[1].id);

    dismissToast(toasts[0].id);
    expect(useToastStore.getState().toasts.map((t) => t.title)).toEqual(['Saved']);
  });

  it('caps visible toasts at 4, newest first', () => {
    const { showToast } = useToastStore.getState();
    for (let i = 0; i < 6; i += 1) {
      showToast({ type: 'info', title: `T${i}`, duration: 0 });
    }
    const { toasts } = useToastStore.getState();
    expect(toasts).toHaveLength(4);
    expect(toasts[0].title).toBe('T5');
  });

  it('auto-dismisses after duration with fake timers', () => {
    vi.useFakeTimers();
    useToastStore.getState().showToast({ type: 'info', title: 'Ephemeral', duration: 1000 });
    expect(useToastStore.getState().toasts).toHaveLength(1);
    vi.advanceTimersByTime(1000);
    expect(useToastStore.getState().toasts).toHaveLength(0);
  });

  it('shows and dismisses a confirm dialog, replacing the previous one', () => {
    const store = useToastStore.getState();
    const first = () => {};
    const second = () => {};
    store.showConfirm({ title: 'First', onConfirm: first });
    store.showConfirm({ title: 'Second', tone: 'warning', onConfirm: second });

    const { activeConfirm } = useToastStore.getState();
    expect(activeConfirm?.title).toBe('Second');
    expect(activeConfirm?.tone).toBe('warning');
    expect(activeConfirm?.onConfirm).toBe(second);

    useToastStore.getState().dismissConfirm();
    expect(useToastStore.getState().activeConfirm).toBeNull();
  });
});
