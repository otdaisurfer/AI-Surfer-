import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AiFinChat from './AiFinChat';
import { aiSurferApi } from '../../lib/aiSurferApiClient';

vi.mock('../../context/AuthContext', () => ({ useAuth: () => ({ session: null }) }));
vi.mock('../../lib/aiSurferApiClient', () => ({ aiSurferApi: { chatAiFin: vi.fn() } }));

const api = vi.mocked(aiSurferApi.chatAiFin);
const reply = { answer: 'Here is a next step.', recommendedProductId: null,
  leadSaved: false, escalationRequired: false, knowledgeVersion: null };
let root: Root;
let element: HTMLDivElement;
const waveLinks = () => element.querySelectorAll('a[href="/wave-check"]');
const button = (name: string) => Array.from(element.querySelectorAll('button'))
  .find(b => b.textContent?.trim() === name)!;
const click = async (el: HTMLElement) => { await act(async () => { el.click(); }); };
async function fill(label: string, value: string) {
  const field = element.querySelector<HTMLInputElement | HTMLTextAreaElement>('[aria-label="' + label + '"]')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), 'value')!.set!.call(field, value);
    field.dispatchEvent(new Event('input', { bubbles: true }));
  });
}
beforeEach(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  element = document.createElement('div');
  document.body.append(element);
  root = createRoot(element);
  await act(async () => { root.render(<AiFinChat mode="public" embedded />); });
});
afterEach(async () => {
  await act(async () => { root.unmount(); });
  element.remove();
  api.mockReset();
  vi.unstubAllGlobals();
});

describe('Visitor actions', () => {
  it.each([null, 'free-wave-check', 'wave-starter'] as const)('shows a single free link before and after %s', async product => {
    expect(waveLinks()).toHaveLength(1);
    expect(waveLinks()[0].textContent).toBe('Start Free AI Wave Check');
    api.mockResolvedValueOnce({ ...reply, recommendedProductId: product });
    await fill('Message AI Fin', 'Where should I start?');
    await click(element.querySelector('button[aria-label="Send message"]')!);
    expect(api).toHaveBeenCalledTimes(1);
    expect(api.mock.calls[0][0].lead).toBeUndefined();
    expect(waveLinks()).toHaveLength(1);
    if (product === 'wave-starter') expect(element.querySelector('a')).toBe(waveLinks()[0]);
  });
  it('shows the free route when the model is unavailable', async () => {
    api.mockRejectedValueOnce(new Error('Offline'));
    await fill('Message AI Fin', 'Help');
    await click(element.querySelector('button[aria-label="Send message"]')!);
    expect(waveLinks()).toHaveLength(1);
    expect(button('Retry')).toBeTruthy();
  });
  it('requires a checked box, reuses the receipt on timeout, then closes the form and displays status', async () => {
    await click(button('Have the team contact me'));
    await fill('Name', 'Alex Test');
    await fill('Email', 'alex@example.test');
    await fill('Business problem', 'Booking');
    expect(button('Send my request').disabled).toBe(true);
    expect(api).not.toHaveBeenCalled();
    await click(element.querySelector('input[type=checkbox]')!);
    api.mockRejectedValueOnce(new Error('Timeout'));
    await click(button('Send my request'));
    expect(button('Retry')).toBeUndefined();
    expect(element.querySelector('[role=status]')?.textContent).toContain('could not confirm');
    api.mockResolvedValueOnce({ ...reply, answer: 'Saved on our site. Delivery unconfirmed.', leadSaved: true, escalationRequired: true, recommendedProductId: 'free-wave-check' });
    await click(button('Send my request'));
    expect(api).toHaveBeenCalledTimes(2);
    expect(api.mock.calls[0][0]).toEqual(api.mock.calls[1][0]);
    expect(api.mock.calls[1][0]).toMatchObject({ conversation: [], lead: { consent: true, email: 'alex@example.test' } });
    expect(element.querySelector('input[type=checkbox]')).toBeNull();
    expect(element.querySelector('[role=log]')?.textContent).toContain('Delivery unconfirmed');
    expect(waveLinks()).toHaveLength(1);
    api.mockResolvedValueOnce(reply);
    await fill('Message AI Fin', 'What next?');
    await click(element.querySelector('button[aria-label="Send message"]')!);
    expect(api.mock.calls[2][0].conversation).toEqual([]);
    await click(button('Have the team contact me'));
    expect(element.querySelector<HTMLInputElement>('input[type=checkbox]')?.checked).toBe(false);
  });
  it('keeps public CTAs out of owner mode', async () => {
    await act(async () => { root.render(<AiFinChat mode="owner" embedded />); });
    expect(waveLinks()).toHaveLength(0);
    expect(button('Have the team contact me')).toBeUndefined();
  });
});
