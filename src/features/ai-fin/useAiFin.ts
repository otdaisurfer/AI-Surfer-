import { useCallback, useRef, useState } from 'react';
import { aiSurferApi } from '../../lib/aiSurferApiClient';
import type {
  AccessMode,
  ChatRequest,
  ChatResponse,
  ConversationMessage,
  LeadDraft,
} from './contracts';

export interface AiFinUiMessage extends ConversationMessage {
  id: string;
  formOnly?: boolean;
}

interface SendOptions {
  accessToken?: string;
  lead?: LeadDraft;
  preview?: boolean;
}

const REQUEST_TIMEOUT_MS = 30_000;

export function useAiFin(mode: AccessMode) {
  const [messages, setMessages] = useState<AiFinUiMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastResponse, setLastResponse] = useState<ChatResponse | null>(null);
  const lastRequest = useRef<{ text: string; options: SendOptions } | null>(null);
  const activeController = useRef<AbortController | null>(null);

  const abort = useCallback(() => {
    activeController.current?.abort();
    activeController.current = null;
    setLoading(false);
  }, []);

  const send = useCallback(
    async (text: string, options: SendOptions = {}) => {
      const trimmed = text.trim();
      if (!trimmed || loading || activeController.current) return null;

      const userMessage: AiFinUiMessage = {
        id: crypto.randomUUID(),
        role: 'user',
        formOnly: !!options.lead,
        content: trimmed,
      };

      const conversation = options.lead ? [] : messages.filter(message => !message.formOnly).slice(-20).map(({ role, content }) => ({ role, content }));
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
      activeController.current = controller;
      lastRequest.current = options.lead ? null : { text: trimmed, options };

      setMessages((current) => [...current, userMessage]);
      setLoading(true);
      setError(null);

      try {
        const request: ChatRequest =
          mode === 'owner'
            ? {
                mode: 'owner',
                message: trimmed,
                conversation,
                ...(options.lead ? { lead: options.lead } : {}),
                ...(options.preview ? { preview: true } : {}),
              }
            : {
                mode: 'public',
                message: trimmed,
                conversation,
                ...(options.lead ? { lead: options.lead } : {}),
              };

        const body = await aiSurferApi.chatAiFin(request, {
          accessToken: mode === 'owner' ? options.accessToken : undefined,
          signal: controller.signal,
        });

        const parsed: ChatResponse = {
          answer: body.answer,
          recommendedProductId: body.recommendedProductId ?? null,
          knowledgeVersion: body.knowledgeVersion ?? null,
          leadSaved: body.leadSaved === true,
          escalationRequired: body.escalationRequired === true,
          traceId: body.traceId,
        };

        setLastResponse(parsed);
        setMessages((current) => [
          ...current,
          { id: crypto.randomUUID(), role: 'assistant', content: parsed.answer, formOnly: !!options.lead },
        ]);
        return parsed;
      } catch (requestError) {
        const timedOut = requestError instanceof DOMException && requestError.name === 'AbortError';
        setError(
          timedOut
            ? 'AI Fin took too long to answer. You can retry safely.'
            : requestError instanceof Error
              ? requestError.message
              : 'AI Fin could not complete that request.',
        );
        return null;
      } finally {
        window.clearTimeout(timeout);
        activeController.current = null;
        setLoading(false);
      }
    },
    [loading, messages, mode],
  );

  const retry = useCallback(async () => {
    if (!lastRequest.current) return null;
    return send(lastRequest.current.text, lastRequest.current.options);
  }, [send]);

  const reset = useCallback(() => {
    abort();
    setMessages([]);
    setError(null);
    setLastResponse(null);
    lastRequest.current = null;
  }, [abort]);

  return {
    messages,
    loading,
    error,
    lastResponse,
    send,
    canRetry: !!error && !!lastRequest.current,
    retry,
    abort,
    reset,
  };
}
