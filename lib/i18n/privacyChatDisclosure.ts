import type { LanguageCode } from "@/lib/types";

/** Shown only when the chat is available to the current visitor. */
export const PRIVACY_CHAT_DISCLOSURE: Record<LanguageCode, string> = {
  "en": "AI assistant: If you use it, up to your last three user messages are sent to a third-party AI service to generate a reply. How the AI service and its model provider handle messages is governed by their own terms. We do not store or log chat messages. Do not enter personal data.",
  "ru": "ИИ-ассистент: при использовании до трёх последних ваших сообщений отправляются стороннему ИИ-сервису для подготовки ответа. Обработка сообщений ИИ-сервисом и поставщиком его модели регулируется их собственными условиями. Мы не сохраняем и не записываем сообщения чата. Не вводите личные данные.",
  "es": "Asistente de IA: si lo usas, se envían al servicio de IA de terceros hasta tus tres últimos mensajes de usuario para generar una respuesta. El tratamiento de los mensajes por el servicio de IA y su proveedor de modelos se rige por sus propias condiciones. No guardamos ni registramos los mensajes del chat. No introduzcas datos personales.",
  "fr": "Assistant IA : si vous l’utilisez, jusqu’à trois de vos derniers messages utilisateur sont envoyés à un service d’IA tiers pour préparer une réponse. Le traitement des messages par le service d’IA et son fournisseur de modèle est régi par leurs propres conditions. Nous ne conservons pas les messages du chat et ne les inscrivons pas dans nos journaux. Ne saisissez pas de données personnelles.",
  "de": "KI-Assistent: Wenn Sie ihn nutzen, werden bis zu drei Ihrer letzten Nutzernachrichten an einen KI-Dienst eines Drittanbieters gesendet, um eine Antwort zu erstellen. Wie der KI-Dienst und sein Modellanbieter Nachrichten verarbeiten, richtet sich nach ihren eigenen Bedingungen. Wir speichern Chatnachrichten nicht und schreiben sie nicht in unsere Protokolle. Geben Sie keine persönlichen Daten ein.",
  "zh": "AI 助手：使用时，您最近最多三条用户消息会发送给第三方 AI 服务以生成回复。AI 服务及其模型提供商如何处理消息，由各自的条款约定。我们不存储或记录聊天消息。请勿输入个人数据。",
  "ar": "المساعد الذكي: عند استخدامه، تُرسل أحدث ثلاث رسائل للمستخدم كحد أقصى إلى خدمة ذكاء اصطناعي تابعة لجهة خارجية لإنشاء رد. تخضع كيفية تعامل خدمة الذكاء الاصطناعي ومزوّد نموذجها مع الرسائل لشروطهما الخاصة. لا نخزن رسائل الدردشة ولا نسجلها. لا تُدخل بيانات شخصية."
};
