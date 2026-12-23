import { describe, expect, it } from 'vitest';

import { buildAiFinFallbackResponse, createAiFinAgent } from './_agent';

const context = {
  mode: 'public' as const,
  knowledge: [],
  saveLead: async () => ({ id: 'lead-1' }),
  traceId: 'trace-test',
};

describe('AI Fin agent model selection', () => {
  it('uses the current low-cost OpenAI model by default', () => {
    const agent = createAiFinAgent(context);

    expect(agent.model).toBe('gpt-6-luna');
  });

  it('replaces legacy internal model aliases from the deployment environment', () => {
    const agent = createAiFinAgent({ ...context, model: 'gpt-5.6-terra' });

    expect(agent.model).toBe('gpt-6-luna');
  });

  it('replaces the ChatGPT Sol alias from the deployment environment', () => {
    const agent = createAiFinAgent({ ...context, model: 'gpt-5.6-sol' });

    expect(agent.model).toBe('gpt-6-luna');
  });

  it.each([
    '  ', 'gpt-5.6-luna', 'gpt-4.1', 'gpt-4.1-mini', 'gpt-4o', 'gpt-4o-mini',
    'gpt-4.1-2025-04-14', 'gpt-4.1-mini-2025-04-14', 'gpt-4o-2024-05-13',
    'gpt-4o-2024-08-06', 'gpt-4o-2024-11-20', 'gpt-4o-mini-2024-07-18',
    ' GPT-4.1-MINI  ', ' gpt-6-luna ',
  ])('uses bounded Luna settings for %j', (model) => {
    const agent = createAiFinAgent({ ...context, model });
    expect(agent.model).toBe('gpt-6-luna');
    expect(agent.modelSettings).toMatchObject({ reasoning: { effort: 'none' }, maxTokens: 1024 });
  });

  it('preserves an explicitly configured public model', () => {
    const agent = createAiFinAgent({ ...context, model: 'gpt-5-mini' });

    expect(agent.model).toBe('gpt-5-mini');
  });
});

describe('AI Fin safe fallback', () => {
  it('describes the full service catalog rather than only implementation packages', () => {
    const response = buildAiFinFallbackResponse({ mode: 'public', message: 'what products do you offer' }, context);
    for (const name of ['Lead Leak Review', 'AI Opportunity Report', 'AEO Blueprint', 'Automation Blueprint', 'Wave Scout', 'Sales Rider', 'Content Creator', 'Customer Care Cove', 'Automation Architect', 'Big Kahuna', 'AI SURFER Membership', 'Prompt Architect', 'Content Factory']) {
      expect(response.answer).toContain(name);
    }
    expect(response.answer).not.toContain('$17/month');
    expect(response.answer).toContain('offer is retired');
    expect(response.leadSaved).toBe(false);
  });

  it('answers a named service price with separate optional support', () => {
    const response = buildAiFinFallbackResponse({ mode: 'public', message: 'What does Customer Care Cove cost?' }, context);
    expect(response.answer).toContain('$1,497 one-time');
    expect(response.answer).toContain('$297/month');
    expect(response.answer.toLowerCase()).toContain('optional');
    expect(response.answer).not.toContain('three implementation levels');
  });

  it('supplies the full catalog to the model even without database knowledge', () => {
    const agent = createAiFinAgent(context);
    expect(agent.instructions).toContain('Customer Care Cove');
    expect(agent.instructions).toContain('Lead Leak Review');
    expect(agent.instructions).toContain('Support is optional');
  });
  it('gives public visitors a useful next step when the model runtime fails', () => {
    const response = buildAiFinFallbackResponse(
      { mode: 'public', message: 'What can you help a local business with?' },
      context,
    );

    expect(response.answer).toContain('Free AI Wave Check');
    expect(response.answer).not.toContain('temporary snag');
    expect(response.leadSaved).toBe(false);
    expect(response.recommendedProductId).toBeNull();
  });

  it('routes a clear follow-up problem to Wave Starter without claiming a saved lead', () => {
    const response = buildAiFinFallbackResponse(
      { mode: 'public', message: 'We lose leads because our follow-up is slow.' },
      context,
    );

    expect(response.answer).toContain('Wave Starter');
    expect(response.recommendedProductId).toBe('wave-starter');
    expect(response.leadSaved).toBe(false);
  });

  it('quotes only approved offer prices from the product catalog', () => {
    const response = buildAiFinFallbackResponse(
      { mode: 'public', message: 'What do your packages cost?' },
      context,
    );

    expect(response.answer).toContain('Wave Starter at $497');
    expect(response.answer).toContain('Wave Builder at $1,997');
    expect(response.answer).toContain('Tsunami Growth at $3,997');
  });
});
