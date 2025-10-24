/**
 * Типы для работы с Vision API
 */

export interface VisionAnalysisResult {
  success: boolean;
  description?: string;
  error?: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
    cost?: number;
  };
}

export interface CameraPhoto {
  uri: string;
  width: number;
  height: number;
  base64?: string;
}

export interface TTSConfig {
  language: string;
  rate: number;
  pitch: number;
}

export type AnalysisStatus = 'idle' | 'processing' | 'speaking' | 'error';

export interface ConversationMessage {
  role: 'system' | 'user' | 'assistant';
  content: string | Array<{ type: string; text?: string; image_url?: { url: string } }>;
}

