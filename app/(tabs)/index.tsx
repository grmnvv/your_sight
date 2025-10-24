import { analyzeImage } from '@/services/vision-api';
import { CameraType, CameraView, useCameraPermissions } from 'expo-camera';
import * as Speech from 'expo-speech';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

const { height } = Dimensions.get('window');

type AppState = 'camera' | 'listening' | 'confirming' | 'processing' | 'result';

export default function HomeScreen() {
  const [facing, setFacing] = useState<CameraType>('back');
  const [permission, requestPermission] = useCameraPermissions();
  const [appState, setAppState] = useState<AppState>('camera');
  const [recognizedText, setRecognizedText] = useState<string>('');
  const [capturedImageUri, setCapturedImageUri] = useState<string>('');
  const [flashEnabled] = useState(false); // Используем auto режим вспышки
  const [lastResult, setLastResult] = useState<string>('');
  const [conversationHistory, setConversationHistory] = useState<any[]>([]);
  const [totalCost, setTotalCost] = useState<number>(0);
  const [lastRequestCost, setLastRequestCost] = useState<number>(0);
  const cameraRef = useRef<CameraView>(null);

  // Безопасная ленивая загрузка модуля распознавания речи (чтобы не падать в Expo Go)
  const [speechModule, setSpeechModule] = useState<any | null>(null);
  const speechListenersRef = useRef<{ remove: () => void }[]>([]);
  const recognitionCompletedRef = useRef(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const mod = await import('expo-speech-recognition');
        if (!mounted) return;
        setSpeechModule(mod?.ExpoSpeechRecognitionModule ?? null);
      } catch {
        // Модуль недоступен (например, Expo Go) — работаем без распознавания речи
        setSpeechModule(null);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Примечание: подписка на события отключена для совместимости с Expo Go.
  // В Dev Client/прод сборке можно дополнительно подключить события из модуля
  // через собственный эмиттер, если потребуется.
  useEffect(() => {
    // Сбрасываем предыдущие подписки
    speechListenersRef.current.forEach((l) => l.remove());
    speechListenersRef.current = [];
    if (!speechModule) return;

    const resultSub = speechModule.addListener('result', (event: any) => {
      const transcript = event?.results?.[0]?.transcript;
      if (transcript) {
        setRecognizedText(transcript);
      }
      // Обрабатываем только финальный результат и только один раз
      if (event?.isFinal && appState === 'listening' && !recognitionCompletedRef.current) {
        recognitionCompletedRef.current = true;
        handleRecognitionComplete(transcript);
      }
    });

    const endSub = speechModule.addListener('end', () => {
      // Обрабатываем только если ещё не обработали через result
      if (recognizedText && appState === 'listening' && !recognitionCompletedRef.current) {
        recognitionCompletedRef.current = true;
        handleRecognitionComplete(recognizedText);
      }
    });

    speechListenersRef.current = [resultSub, endSub];

    return () => {
      speechListenersRef.current.forEach((l) => l.remove());
      speechListenersRef.current = [];
    };
  }, [speechModule, appState, recognizedText]);

  useEffect(() => {
    // Очистка при размонтировании
    return () => {
      Speech.stop();
      speechModule?.stop?.();
    };
  }, [speechModule]);

  if (!permission) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#fff" />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View 
        style={styles.container}
        accessible={true}
        accessibilityLabel="Экран запроса разрешений"
      >
        <Text 
          style={styles.message}
          accessible={true}
          accessibilityRole="text"
        >
          Для работы приложения необходим доступ к камере
        </Text>
        <TouchableOpacity 
          style={styles.permissionButton} 
          onPress={requestPermission}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Предоставить доступ к камере"
          accessibilityHint="Нажмите, чтобы открыть настройки разрешений"
        >
          <Text style={styles.permissionButtonText}>Предоставить доступ</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const takePicture = async () => {
    if (!cameraRef.current || appState !== 'camera') {
      return;
    }

    try {
      // Делаем фото с автофокусом и оптимизированным качеством
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.5, // Снижаем качество для уменьшения размера (HD достаточно)
        base64: false,
        // Expo Camera автоматически оптимизирует разрешение
      });

      if (!photo) {
        throw new Error('Не удалось сделать фото');
      }

      setCapturedImageUri(photo.uri);
      
      // Переходим к прослушиванию вопроса
      startListening();
    } catch (error) {
      console.error('Error taking picture:', error);
      Speech.speak('Не удалось сделать фото', {
        language: 'ru-RU',
        rate: 0.8,
        volume: 1.0,
      });
    }
  };

  const startListening = async (isFollowUp: boolean = false) => {
    setAppState('listening');
    setRecognizedText('');
    recognitionCompletedRef.current = false;
    
    // Озвучиваем вопрос
    const prompt = isFollowUp ? 'Задайте следующий вопрос' : 'Что вы хотите узнать?';
    await new Promise<void>((resolve) => {
      Speech.speak(prompt, {
        language: 'ru-RU',
        rate: 0.8,
        volume: 1.0,
        onDone: () => resolve(),
      });
    });

    // Запускаем распознавание речи
    try {
      if (!speechModule) {
        Speech.speak('Распознавание речи недоступно в Expo Go. Установите Dev Client.', {
          language: 'ru-RU',
          rate: 0.8,
          volume: 1.0,
        });
        setAppState('camera');
        return;
      }

      const permissionResult = await speechModule.requestPermissionsAsync();
      if (!permissionResult?.granted) {
        Speech.speak('Нет разрешения на использование микрофона', {
          language: 'ru-RU',
          rate: 0.8,
          volume: 1.0,
        });
        setAppState('camera');
        return;
      }

      await speechModule.start({
        lang: 'ru-RU',
        interimResults: true,
        maxAlternatives: 1,
        continuous: false,
      });
    } catch (error) {
      console.error('Error starting speech recognition:', error);
      Speech.speak('Ошибка распознавания речи', {
        language: 'ru-RU',
        rate: 0.8,
        volume: 1.0,
      });
      setAppState('camera');
    }
  };

  const stopListening = async () => {
    try {
      await speechModule?.stop?.();
      if (recognizedText) {
        handleRecognitionComplete(recognizedText);
      } else {
        Speech.speak('Вопрос не распознан. Попробуйте ещё раз', {
          language: 'ru-RU',
          rate: 0.8,
          volume: 1.0,
        });
        setAppState('camera');
        setCapturedImageUri('');
      }
    } catch (error) {
      console.error('Error stopping recognition:', error);
      setAppState('camera');
    }
  };

  const handleRecognitionComplete = async (finalText?: string) => {
    const text = finalText ?? recognizedText;
    if (!text) return;
    
    setAppState('confirming');
    
    // Переспрашиваем распознанный текст
    await new Promise<void>((resolve) => {
      Speech.speak(`Вы спросили: ${text}. Отправляю запрос`, {
        language: 'ru-RU',
        rate: 0.8,
        volume: 1.0,
        onDone: () => resolve(),
      });
    });

    // Отправляем на анализ (определяем follow-up по наличию истории)
    const isFollowUp = conversationHistory.length > 0;
    await sendToAnalysis(text, isFollowUp);
  };

  const sendToAnalysis = async (questionText: string, isFollowUp: boolean = false) => {
    setAppState('processing');

    try {
      const result = await analyzeImage(
        capturedImageUri, 
        questionText,
        isFollowUp ? conversationHistory : undefined
      );

      if (result.success && result.description) {
        // Сохраняем результат
        setLastResult(result.description);
        
        // Обновляем статистику стоимости
        if (result.usage && result.usage.cost !== undefined) {
          const cost = result.usage.cost;
          setLastRequestCost(cost);
          setTotalCost(prev => prev + cost);
        }
        
        // Обновляем историю разговора
        if (isFollowUp) {
          // Добавляем новый вопрос и ответ к истории
          setConversationHistory(prev => [
            ...prev,
            {
              role: 'user',
              content: questionText,
            },
            {
              role: 'assistant',
              content: result.description,
            },
          ]);
        } else {
          // Начинаем новый диалог
          setConversationHistory([
            {
              role: 'user',
              content: questionText,
            },
            {
              role: 'assistant',
              content: result.description,
            },
          ]);
        }
        
        // Озвучиваем результат
        Speech.speak(result.description, {
          language: 'ru-RU',
          rate: 0.8,
          volume: 1.0,
          pitch: 1.0,
        });
        
        // Переходим к состоянию результата
        setAppState('result');
      } else {
        const errorMessage = result.error || 'Не удалось проанализировать изображение';
        Speech.speak('Произошла ошибка при анализе изображения', {
          language: 'ru-RU',
          rate: 0.8,
          volume: 1.0,
        });
        
        // Возвращаемся к камере при ошибке
        setTimeout(() => {
          setAppState('camera');
          setCapturedImageUri('');
          setRecognizedText('');
        }, 500);
      }
    } catch (error) {
      console.error('Error analyzing:', error);
      Speech.speak('Произошла ошибка', {
        language: 'ru-RU',
        rate: 0.8,
        volume: 1.0,
      });
      
      // Возвращаемся к камере при ошибке
      setTimeout(() => {
        setAppState('camera');
        setCapturedImageUri('');
        setRecognizedText('');
      }, 500);
    }
  };

  const handleContinueConversation = () => {
    // Продолжаем диалог с текущим фото
    startListening(true);
  };

  const handleNewPhoto = () => {
    // Сбрасываем все и возвращаемся к камере
    setAppState('camera');
    setCapturedImageUri('');
    setRecognizedText('');
    setLastResult('');
    setConversationHistory([]);
  };

  const getStatusText = () => {
    switch (appState) {
      case 'camera':
        return 'Нажмите для фото';
      case 'listening':
        return 'Слушаю вопрос...';
      case 'confirming':
        return 'Подтверждаю...';
      case 'processing':
        return 'Анализирую...';
      case 'result':
        return 'Результат готов';
    }
  };

  const handleScreenPress = () => {
    if (appState === 'camera') {
      takePicture();
    } else if (appState === 'listening') {
      stopListening();
    }
  };

  return (
    <View 
      style={styles.container}
      accessible={false}
      accessibilityLabel="Главный экран приложения"
    >
      <CameraView 
        style={styles.camera} 
        facing={facing} 
        ref={cameraRef}
        autofocus="on"
        flash="auto"
        enableTorch={false}
        accessible={false}
        importantForAccessibility="no"
      />
      
      {/* Панель стоимости наверху */}
      {totalCost > 0 && (
        <View 
          style={styles.costPanel}
          accessible={true}
          accessibilityLabel={`Общая стоимость запросов: ${totalCost.toFixed(6)} долларов`}
        >
          <Text style={styles.costText}>
            Последний запрос: ${lastRequestCost.toFixed(6)}
          </Text>
          <Text style={styles.costText}>
            Всего: ${totalCost.toFixed(6)}
          </Text>
        </View>
      )}
      
      {/* Оверлей для состояний */}
      {appState !== 'camera' && appState !== 'result' && (
        <View 
          style={styles.statusOverlay}
          accessible={true}
          accessibilityLabel={`Состояние: ${getStatusText()}`}
          accessibilityLiveRegion="polite"
        >
          <ActivityIndicator 
            size="large" 
            color="#fff"
            accessible={false}
          />
          <Text 
            style={styles.statusText}
            accessible={true}
            accessibilityRole="text"
            accessibilityLabel={getStatusText()}
          >
            {getStatusText()}
          </Text>
          
          {appState === 'listening' && recognizedText && (
            <View 
              style={styles.recognizedTextContainer}
              accessible={true}
              accessibilityLabel={`Распознанный текст: ${recognizedText}`}
              accessibilityLiveRegion="assertive"
            >
              <Text 
                style={styles.recognizedText}
                accessible={true}
                accessibilityRole="text"
              >
                {recognizedText}
              </Text>
            </View>
          )}
        </View>
      )}

      {/* Экран результата с двумя кнопками */}
      {appState === 'result' && (
        <View style={styles.resultContainer}>
          <View style={styles.resultTextContainer}>
            <Text 
              style={styles.resultText}
              accessible={true}
              accessibilityRole="text"
              accessibilityLabel={`Результат: ${lastResult}`}
            >
              {lastResult}
            </Text>
          </View>
          
          <View style={styles.resultButtonsContainer}>
            <TouchableOpacity
              style={styles.resultButton}
              onPress={handleContinueConversation}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Продолжить диалог по этому фото"
              accessibilityHint="Задайте дополнительный вопрос о том же изображении"
            >
              <Text style={styles.resultButtonText} allowFontScaling={true}>
                Продолжить диалог
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.resultButton, styles.resultButtonSecondary]}
              onPress={handleNewPhoto}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Сделать новое фото"
              accessibilityHint="Сфотографировать новый объект"
            >
              <Text style={styles.resultButtonText} allowFontScaling={true}>
                Новое фото
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Кнопка действия для камеры и прослушивания */}
      {appState !== 'result' && (
        <TouchableOpacity
          style={[
            styles.actionArea,
            appState === 'listening' && styles.actionAreaListening,
          ]}
          onPress={handleScreenPress}
          disabled={appState === 'confirming' || appState === 'processing'}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={
            appState === 'camera'
              ? 'Сделать фото'
              : appState === 'listening'
              ? 'Остановить запись голоса'
              : 'Обработка запроса'
          }
          accessibilityHint={
            appState === 'camera'
              ? 'Нажмите, чтобы сфотографировать объект и задать вопрос'
              : appState === 'listening'
              ? 'Нажмите, чтобы завершить запись вопроса'
              : 'Пожалуйста, подождите'
          }
          accessibilityState={{
            disabled: appState === 'confirming' || appState === 'processing',
            busy: appState === 'confirming' || appState === 'processing'
          }}
        >
          <View 
            style={styles.actionButton}
            accessible={false}
          >
            <Text 
              style={styles.actionButtonText}
              accessible={false}
              allowFontScaling={true}
            >
              {appState === 'camera' && 'Нажмите для фото'}
              {appState === 'listening' && 'Нажмите чтобы остановить'}
              {(appState === 'confirming' || appState === 'processing') && 'Обработка...'}
            </Text>
          </View>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
  },
  message: {
    textAlign: 'center',
    paddingHorizontal: 20,
    color: '#fff',
    fontSize: 18,
    marginBottom: 20,
  },
  permissionButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 10,
    marginHorizontal: 20,
  },
  permissionButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  camera: {
    flex: 1,
  },
  statusOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 5,
  },
  statusText: {
    color: '#fff',
    fontSize: 24,
    marginTop: 20,
    fontWeight: 'bold',
  },
  recognizedTextContainer: {
    marginTop: 30,
    paddingHorizontal: 30,
    paddingVertical: 20,
    backgroundColor: 'rgba(0, 122, 255, 0.8)',
    borderRadius: 15,
    maxWidth: '90%',
  },
  recognizedText: {
    color: '#fff',
    fontSize: 18,
    textAlign: 'center',
  },
  actionArea: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: height * 0.25,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    zIndex: 10,
  },
  actionAreaListening: {
    backgroundColor: 'rgba(255, 59, 48, 0.4)',
  },
  actionButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 40,
    paddingVertical: 20,
    borderRadius: 15,
    minWidth: 280,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  costPanel: {
    position: 'absolute',
    top: 60,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    paddingVertical: 12,
    paddingHorizontal: 20,
    zIndex: 100,
    borderBottomWidth: 2,
    borderBottomColor: '#007AFF',
  },
  costText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginVertical: 2,
  },
  resultContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.95)',
    zIndex: 20,
  },
  resultTextContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
    paddingTop: 100,
    paddingBottom: 20,
  },
  resultText: {
    color: '#fff',
    fontSize: 22,
    lineHeight: 32,
    textAlign: 'center',
  },
  resultButtonsContainer: {
    flexDirection: 'row',
    width: '100%',
    height: height * 0.25,
  },
  resultButton: {
    flex: 1,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    borderTopWidth: 2,
    borderTopColor: '#fff',
    minHeight: 100,
  },
  resultButtonSecondary: {
    backgroundColor: '#34C759',
    borderLeftWidth: 1,
    borderLeftColor: '#fff',
  },
  resultButtonText: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    paddingHorizontal: 20,
  },
});
