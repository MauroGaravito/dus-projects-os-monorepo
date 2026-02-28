import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

type AiMessage = {
  role: 'system' | 'user';
  content: string;
};

type AiProvider = 'openai' | 'anthropic' | 'deterministic';

type AiCompletionOptions = {
  model?: string;
  temperature?: number;
  max_tokens?: number;
};

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly provider: AiProvider;
  private readonly openAiApiKey?: string;
  private readonly openAiModel: string;
  private readonly anthropicApiKey?: string;
  private readonly anthropicModel: string;

  constructor(private readonly configService: ConfigService) {
    const provider = (this.configService.get<string>('AI_PROVIDER') ?? '').toLowerCase();
    this.provider = provider === 'openai' || provider === 'anthropic' ? provider : 'deterministic';
    this.openAiApiKey = this.configService.get<string>('OPENAI_API_KEY');
    this.openAiModel = this.configService.get<string>('OPENAI_MODEL') ?? 'gpt-4o-mini';
    this.anthropicApiKey = this.configService.get<string>('ANTHROPIC_API_KEY');
    this.anthropicModel = this.configService.get<string>('ANTHROPIC_MODEL') ?? 'claude-3-5-sonnet-latest';
  }

  async completeStructured(
    messages: AiMessage[],
    fallback: string,
    options?: AiCompletionOptions,
  ): Promise<string> {
    if (this.provider === 'openai') {
      return this.callOpenAi(messages, fallback, options);
    }
    if (this.provider === 'anthropic') {
      return this.callAnthropic(messages, fallback, options);
    }
    return fallback;
  }

  private async callOpenAi(
    messages: AiMessage[],
    fallback: string,
    options?: AiCompletionOptions,
  ): Promise<string> {
    if (!this.openAiApiKey) return fallback;
    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.openAiApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: options?.model ?? this.openAiModel,
          temperature: options?.temperature ?? 0.2,
          max_tokens: options?.max_tokens,
          messages,
        }),
      });

      if (!response.ok) {
        const body = await response.text();
        this.logger.warn(`OpenAI request failed (${response.status}): ${body}`);
        return fallback;
      }

      const json = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const content = json.choices?.[0]?.message?.content?.trim();
      return content || fallback;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown AI error';
      this.logger.warn(`OpenAI call failed: ${message}`);
      return fallback;
    }
  }

  private async callAnthropic(
    messages: AiMessage[],
    fallback: string,
    options?: AiCompletionOptions,
  ): Promise<string> {
    if (!this.anthropicApiKey) return fallback;
    const system = messages
      .filter((message) => message.role === 'system')
      .map((message) => message.content)
      .join('\n\n');
    const user = messages
      .filter((message) => message.role === 'user')
      .map((message) => message.content)
      .join('\n\n');

    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'x-api-key': this.anthropicApiKey,
          'anthropic-version': '2023-06-01',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: options?.model ?? this.anthropicModel,
          max_tokens: options?.max_tokens ?? 500,
          temperature: options?.temperature ?? 0.2,
          system,
          messages: [{ role: 'user', content: user }],
        }),
      });

      if (!response.ok) {
        const body = await response.text();
        this.logger.warn(`Anthropic request failed (${response.status}): ${body}`);
        return fallback;
      }

      const json = (await response.json()) as {
        content?: Array<{ type?: string; text?: string }>;
      };
      const content = json.content
        ?.filter((item) => item.type === 'text')
        .map((item) => item.text ?? '')
        .join('\n')
        .trim();
      return content || fallback;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown AI error';
      this.logger.warn(`Anthropic call failed: ${message}`);
      return fallback;
    }
  }
}
