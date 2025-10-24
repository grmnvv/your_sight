import { API_CONFIG, isApiKeyConfigured } from '@/config/api.config';
import { SYSTEM_PROMPT } from '@/constants/prompts';
import { ConversationMessage, VisionAnalysisResult } from '@/types/vision';
import axios from 'axios';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';

/**
 * Расчет стоимости запроса
 */
function calculateCost(promptTokens: number, completionTokens: number): number {
  const inputCost = (promptTokens / 1_000_000) * API_CONFIG.PRICING.inputCostPerMillion;
  const outputCost = (completionTokens / 1_000_000) * API_CONFIG.PRICING.outputCostPerMillion;
  return inputCost + outputCost;
}

export async function analyzeImage(
  imageUri: string, 
  userQuestion?: string,
  conversationHistory?: ConversationMessage[]
): Promise<VisionAnalysisResult> {
  try {
    // Проверяем настройку API ключа
    if (!isApiKeyConfigured()) {
      return {
        success: false,
        error: 'API ключ не настроен. Пожалуйста, настройте API ключ в файле config/api.config.ts',
      };
    }

    // Оптимизируем изображение для снижения стоимости
    // Уменьшаем размер до HD разрешения (1280x720) и сжимаем
    const optimizedImage = await manipulateAsync(
      imageUri,
      [
        { resize: { width: 1280 } }, // Уменьшаем до HD, сохраняя пропорции
      ],
      {
        compress: 0.6, // Сжатие для баланса качества и размера
        format: SaveFormat.JPEG,
        base64: true,
      }
    );

    const base64Image = optimizedImage.base64;
    
    if (!base64Image) {
      throw new Error('Не удалось обработать изображение');
    }

    // Формируем сообщения
    const messages: ConversationMessage[] = [];
    
    // Добавляем системный промпт
    messages.push({
      role: 'system',
      content: SYSTEM_PROMPT,
    });
    
    if (conversationHistory && conversationHistory.length > 0) {
      messages.push(...conversationHistory);
    }
    
    const userPrompt = userQuestion 
      ? `Вопрос: ${userQuestion}\n\nОтветь на вопрос, анализируя это изображение.`
      : 'Опиши подробно что на этом изображении.';

    messages.push({
      role: 'user',
      content: [
        {
          type: 'text',
          text: userPrompt,
        },
        {
          type: 'image_url',
          image_url: {
            url: `data:image/jpeg;base64,${base64Image}`,
          },
        },
      ],
    });

    // Формируем запрос к OpenRouter
    const response = await axios.post(
      API_CONFIG.OPENROUTER_URL,
      {
        model: API_CONFIG.MODEL,
        messages,
        max_tokens: API_CONFIG.MAX_TOKENS,
      },
      {
        headers: {
          'Authorization': `Bearer ${API_CONFIG.OPENROUTER_API_KEY}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': API_CONFIG.APP.referer,
          'X-Title': API_CONFIG.APP.name,
        },
      }
    );

    const description = response.data.choices[0]?.message?.content;
    const usage = response.data.usage;
    
    if (!description) {
      return {
        success: false,
        error: 'Не удалось получить описание изображения',
      };
    }

    // Рассчитываем стоимость
    let cost: number | undefined;
    if (usage?.prompt_tokens && usage?.completion_tokens) {
      cost = calculateCost(usage.prompt_tokens, usage.completion_tokens);
    }

    return {
      success: true,
      description,
      usage: usage ? {
        promptTokens: usage.prompt_tokens || 0,
        completionTokens: usage.completion_tokens || 0,
        totalTokens: usage.total_tokens || 0,
        cost,
      } : undefined,
    };
  } catch (error) {
    console.error('Error analyzing image:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Неизвестная ошибка',
    };
  }
}

