// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { setDefaultOpenAIClient, setTracingDisabled } from '@openai/agents';
import OpenAI from 'openai';
import { runAiFin } from './_agent';

// Isolated Vitest file. Intercept the SDK transport so no request leaves this process.
describe('AI Fin • simulated Responses transport', () => {
  it('runs a catalog lookup, parses a structured answer, and handles exhausted credit', async () => {
    setTracingDisabled(true);
    const calls: Array<{ url: string; body: Record<string, any> }> = [];
    const saveLead = vi.fn(async () => ({ id: 'never' }));
    const answer = 'The Free AI Wave Check helps you choose where to start with AI.';
    const client = new OpenAI({
      baseURL: 'https://offline.invalid/v1',
      apiKey: 'offline-placeholder',
      maxRetries: 0,
      fetch: async (url, init) => {
        calls.push({ url: String(url), body: JSON.parse(String(init?.body)) });
        if (calls.length > 2) {
          return Response.json({ error: { message: 'Simulated limit', code: 'credit_balance_exhausted' } }, { status: 429 });
        }
        const item = calls.length === 1
          ? { type: 'function_call', name: 'get_service_catalog', arguments: '{}', call_id: 'call_offline', id: 'fc_offline', status: 'completed' }
          : { type: 'message', id: 'msg_offline', status: 'completed', role: 'assistant', content: [
            { type: 'output_text', annotations: [], text: JSON.stringify({
              answer, recommendedProductId: 'free-wave-check', knowledgeVersion: null,
              leadSaved: false, escalationRequired: false,
            }) },
          ] };
        return Response.json({ id: 'resp_' + calls.length, object: 'response', created_at: 1,
          status: 'completed', model: 'gpt-6-luna', output: [item],
          usage: { input_tokens: 100, output_tokens: 40, total_tokens: 140 },
        });
      },
    });
    setDefaultOpenAIClient(client);
    const input = { mode: 'public' as const, message: 'What is the Free AI Wave Check? Please answer in one short sentence.' };
    const ctx = { mode: 'public' as const, traceId: 'offline', knowledge: [], saveLead };
    const result = await runAiFin(input, ctx);
    expect(calls).toHaveLength(2);
    for (const call of calls) {
      expect(call.url).toBe('https://offline.invalid/v1/responses');
      expect(call.body).toMatchObject({ model: 'gpt-6-luna', reasoning: { effort: 'none' }, max_output_tokens: 1024 });
      expect(call.body.text.format.type).toBe('json_schema');
    }
    expect(calls[1].body.input).toContainEqual(expect.objectContaining({ type: 'function_call_output', call_id: 'call_offline' }));
    expect(result).toMatchObject({ answer, recommendedProductId: 'free-wave-check', leadSaved: false });
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const fallback = await runAiFin(input, ctx);
      expect(calls).toHaveLength(3);
      expect(log).toHaveBeenCalled();
      expect(fallback.answer).not.toBe(answer);
      expect(fallback.answer).toContain('Free AI Wave Check');
      expect(fallback.leadSaved).toBe(false);
      expect(saveLead).not.toHaveBeenCalled();
    } finally { log.mockRestore(); }
  });
});
