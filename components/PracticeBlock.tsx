import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  ScrollView,
  Image,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { useTranslation } from 'react-i18next';

interface PracticeBlockProps {
  task: string;
  startCode?: string;
  color?: string;
}

const OPENAI_KEY = 'd8a03ae499msh8e6f7d32dcc1359p1844cbjsn35f0cf7c7535';
const OPENAI_URL = 'https://chatgpt-42.p.rapidapi.com/conversationgpt4-2';

export default function PracticeBlock({
  task,
  color = '#6970DF',
}: PracticeBlockProps) {
  const { t, i18n } = useTranslation();
  const isUkrainian = i18n.language === 'uk' || i18n.language?.startsWith('uk');

  const [code, setCode] = useState('');
  const [preview, setPreview] = useState('');
  const [webviewHeight, setWebviewHeight] = useState(80);
  const [aiFeedback, setAiFeedback] = useState('');
  const [loading, setLoading] = useState(false);
  const [checked, setChecked] = useState(false);
  const [isError, setIsError] = useState(false);

  const handlePreview = () => {
    const html = `
      <html>
        <head>
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <style>
            body {
              font-size: 15px;
              padding: 10px;
              font-family: sans-serif;
              line-height: 1.6;
              color: #1F2937;
              margin: 0;
            }
          </style>
          <script>
            window.onload = function() {
              window.ReactNativeWebView.postMessage(
                JSON.stringify({ height: document.body.scrollHeight })
              );
            };
          </script>
        </head>
        <body>${code}</body>
      </html>
    `;
    setPreview(html);
  };

  const handleCheck = async () => {
    if (!code.trim()) return;
    setLoading(true);
    setAiFeedback('');
    setChecked(false);
    setIsError(false);

    const addressForm = isUkrainian
      ? 'звертайся до учня на "ви"'
      : 'address the student politely';

    const prompt = isUkrainian
      ? `Ти — викладач вебпрограмування для початківців.\n` +
        `Завдання учня: "${task}".\n` +
        `Код учня:\n${code}\n\n` +
        `Твоє завдання:\n` +
        `- Перевірити HTML-код учня.\n` +
        `- Знайти ТІЛЬКИ реальні помилки (не вигадуй).\n` +
        `- Якщо помилок немає — прямо скажи що код правильний.\n\n` +
        `Особливо звертай увагу на:\n` +
        `- відсутність лапок в атрибутах (наприклад: type=a → має бути type="a")\n` +
        `- незакриті теги\n` +
        `- неправильні або відсутні атрибути\n` +
        `- помилки у вкладеності тегів\n` +
        `Навіть якщо код працює в браузері — вказуй на помилки стилю та пояснюй як правильно.\n\n` +
        `Правила відповіді:\n` +
        `- Відповідай українською, ${addressForm}.\n` +
        `- Пояснюй максимально просто (як для новачка).\n` +
        `- Відповідь коротка — максимум 6 рядків.\n` +
        `- НЕ використовуй жодних емодзі у відповіді.\n` +
        `- Якщо щось правильно — підкресли це словами.\n\n` +
        `Структура відповіді:\n` +
        `Аналіз: (одне речення — що робить код, правильно чи ні)\n` +
        `Помилки: (тільки якщо є — конкретно що не так; якщо немає — цей блок НЕ писати взагалі)\n` +
        `Як виправити: (тільки якщо є помилки — як виправити; якщо немає — цей блок НЕ писати взагалі)\n` +
        `Цікаво знати: (одна коротка додаткова інформація по темі завдання)`
      : `You are a web programming teacher for beginners.\n` +
        `Student's task: "${task}".\n` +
        `Student's code:\n${code}\n\n` +
        `Your task:\n` +
        `- Review the student's HTML code.\n` +
        `- Find ONLY real errors (do not invent any).\n` +
        `- If there are no errors — clearly state the code is correct.\n\n` +
        `Pay special attention to:\n` +
        `- missing quotes in attributes (e.g. type=a → should be type="a")\n` +
        `- unclosed tags\n` +
        `- wrong or missing attributes\n` +
        `- nesting errors\n` +
        `Even if the code works in a browser — point out style issues and explain the correct way.\n\n` +
        `Response rules:\n` +
        `- Respond in English, ${addressForm}.\n` +
        `- Explain as simply as possible (for a beginner).\n` +
        `- Keep it short — max 6 lines.\n` +
        `- Do NOT use any emoji in the response.\n` +
        `- If something is correct — highlight it with words.\n\n` +
        `Response structure:\n` +
        `Analysis: (one sentence — what the code does, correct or not)\n` +
        `Errors: (only if any — specifically what is wrong; if none — skip this block entirely)\n` +
        `How to fix: (only if there are errors — how to fix; if none — skip this block entirely)\n` +
        `Good to know: (one short additional fact related to the task)`;

    try {
      const response = await fetch(OPENAI_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-rapidapi-host': 'chatgpt-42.p.rapidapi.com',
          'x-rapidapi-key': OPENAI_KEY,
        },
        body: JSON.stringify({
          messages: [{ role: 'user', content: prompt }],
          system_prompt: '',
          temperature: 0.5,
          top_k: 5,
          top_p: 0.9,
          max_tokens: 300,
          web_access: false,
        }),
      });

      const data = await response.json();

      console.log('RapidAPI status:', response.status);
      console.log('RapidAPI response:', JSON.stringify(data));

      if (!response.ok) {
        const errMsg =
          data.error?.message || data.message || t('ai_unknown_error');
        setAiFeedback(t('ai_api_error') + ': ' + errMsg);
        setIsError(true);
        setChecked(true);
        return;
      }

      // Перевіряємо всі можливі варіанти структури відповіді RapidAPI
      const text =
        data?.choices?.[0]?.message?.content ||
        data?.result ||
        data?.message ||
        data?.response ||
        data?.text ||
        data?.output ||
        data?.answer ||
        (typeof data === 'string' ? data : '');

      if (text) {
        setAiFeedback(text);
        setIsError(false);
      } else {
        setAiFeedback(
          t('ai_no_response') +
            '\n\nДані: ' +
            JSON.stringify(data).slice(0, 200),
        );
        setIsError(true);
      }
      setChecked(true);
    } catch (error) {
      setAiFeedback(t('ai_connection_error') + ': ' + String(error));
      setIsError(true);
      setChecked(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.container, { borderColor: color + '40' }]}>
      {/* Заголовок завдання */}
      <View style={[styles.header, { backgroundColor: color + '15' }]}>
        <View style={{ flex: 1 }}>
          <View style={styles.headerTitleRow}>
            <Image
              source={require('../assets/images/practice.png')}
              style={[styles.headerIcon, { tintColor: color }]}
              resizeMode="contain"
            />
            <Text style={[styles.headerTitle, { color }]}>
              {t('practice_task_label')}
            </Text>
          </View>
          <Text style={styles.taskText}>{task}</Text>
        </View>
      </View>

      {/* Редактор коду */}
      <View style={styles.editorSection}>
        <Text style={styles.sectionLabel}>{t('practice_your_code')}</Text>
        <ScrollView
          horizontal
          style={styles.editorScroll}
          showsHorizontalScrollIndicator={true}
          keyboardShouldPersistTaps="handled"
        >
          <TextInput
            style={styles.editor}
            value={code}
            onChangeText={setCode}
            multiline
            autoCapitalize="none"
            autoCorrect={false}
            spellCheck={false}
            placeholder={t('practice_code_placeholder')}
            placeholderTextColor="#6B7280"
            scrollEnabled={true}
          />
        </ScrollView>
      </View>

      {/* Превью */}
      <View style={styles.previewSection}>
        <View style={styles.previewHeader}>
          <Text style={[styles.sectionLabel, { marginBottom: 0 }]}>
            {t('practice_result')}
          </Text>
          <TouchableOpacity
            style={[styles.previewBtn, { borderColor: color }]}
            onPress={handlePreview}
            activeOpacity={0.8}
          >
            <Text style={[styles.previewBtnText, { color }]}>
              {t('practice_refresh')}
            </Text>
          </TouchableOpacity>
        </View>
        <View
          style={[
            styles.webviewContainer,
            { height: preview ? Math.min(webviewHeight + 24, 220) : 50 },
          ]}
        >
          {preview ? (
            <WebView
              source={{ html: preview }}
              style={styles.webview}
              scrollEnabled={webviewHeight + 24 > 220}
              onMessage={(event) => {
                try {
                  const data = JSON.parse(event.nativeEvent.data);
                  if (data.height) {
                    setWebviewHeight(data.height);
                  }
                } catch {}
              }}
            />
          ) : (
            <View style={styles.previewEmpty}>
              <Text style={styles.previewEmptyText}>
                {t('practice_refresh_hint')}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Кнопка перевірки */}
      <TouchableOpacity
        style={[styles.checkBtn, { backgroundColor: color }]}
        onPress={handleCheck}
        activeOpacity={0.8}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.checkBtnText}>{t('practice_check_ai')}</Text>
        )}
      </TouchableOpacity>

      {/* Відповідь AI */}
      {checked && aiFeedback ? (
        <View
          style={[
            styles.feedback,
            { borderLeftColor: isError ? '#DF4444' : color },
          ]}
        >
          <Text
            style={[
              styles.feedbackTitle,
              { color: isError ? '#DF4444' : color },
            ]}
          >
            {isError ? t('ai_error_label') : t('ai_analysis_label')}
          </Text>
          <Text style={styles.feedbackText}>{aiFeedback}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1.5,
    borderRadius: 16,
    overflow: 'hidden',
    marginVertical: 16,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 14,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 3,
  },
  headerIcon: {
    width: 12,
    height: 12,
  },
  headerTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  taskText: {
    fontSize: 14,
    color: '#1F2937',
    fontWeight: '500',
    lineHeight: 20,
  },
  editorSection: { paddingHorizontal: 14, paddingTop: 12 },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#9CA3AF',
    marginBottom: 6,
    letterSpacing: 0.5,
  },
  editorScroll: {
    backgroundColor: '#1E1E2E',
    borderRadius: 10,
    marginBottom: 12,
  },
  editor: {
    padding: 12,
    fontFamily: 'monospace',
    fontSize: 13,
    color: '#A6E3A1',
    minHeight: 100,
    minWidth: 600,
    lineHeight: 22,
  },
  previewSection: { paddingHorizontal: 14 },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  previewBtn: {
    borderWidth: 1.5,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  previewBtnText: { fontSize: 12, fontWeight: '600' },
  webviewContainer: {
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: '#F9F9FF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 12,
  },
  webview: { flex: 1 },
  previewEmpty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
  },
  previewEmptyText: { fontSize: 12, color: '#9CA3AF', textAlign: 'center' },
  checkBtn: {
    marginHorizontal: 14,
    marginBottom: 14,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  checkBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  feedback: {
    marginHorizontal: 14,
    marginBottom: 14,
    backgroundColor: '#F9F9FF',
    borderRadius: 12,
    padding: 14,
    borderLeftWidth: 4,
  },
  feedbackTitle: { fontSize: 13, fontWeight: '700', marginBottom: 6 },
  feedbackText: { fontSize: 13, color: '#374151', lineHeight: 21 },
});
