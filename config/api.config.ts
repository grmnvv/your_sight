/**
 * Конфигурация API
 * 
 * Чтобы получить API ключ:
 * 1. Зарегистрируйтесь на https://openrouter.ai/
 * 2. Перейдите в раздел "Keys"
 * 3. Создайте новый ключ
 * 4. Замените значение ниже на ваш ключ
 */

export const API_CONFIG = {
  // Замените на ваш реальный ключ от OpenRouter
  OPENROUTER_API_KEY: 'YOUR_OPENROUTER_API_KEY',
  
  // URL API OpenRouter
  OPENROUTER_URL: 'https://openrouter.ai/api/v1/chat/completions',
  
  // Модель для анализа изображений
  MODEL: 'openai/gpt-4o-mini',
  
  // Максимальное количество токенов в ответе (оптимизировано)
  MAX_TOKENS: 300, // Уменьшено для краткости и экономии
  
  // Настройки приложения
  APP: {
    name: 'YoSight',
    referer: 'https://yosight.app',
  },
  
  // Стоимость токенов для gpt-4o-mini (в долларах за 1M токенов)
  PRICING: {
    inputCostPerMillion: 0.15,  // $0.15 за 1M входных токенов
    outputCostPerMillion: 0.60, // $0.60 за 1M выходных токенов
  },
};

// Проверка наличия API ключа
export const isApiKeyConfigured = (): boolean => {
  return API_CONFIG.OPENROUTER_API_KEY !== 'YOUR_OPENROUTER_API_KEY' 
    && API_CONFIG.OPENROUTER_API_KEY.length > 0;
};

