import type { LanguageCode } from "@/lib/types";

/** Shown only when the chat is available to the current visitor. */
export const PRIVACY_CHAT_DISCLOSURE: Record<LanguageCode, string> = {
  en: "AI assistant: If you use it, your messages are sent to a third-party AI service to generate a reply. We do not store or log chat messages. Do not enter personal data.",
  ru: "ИИ-помощник: если вы им пользуетесь, сообщения отправляются стороннему ИИ-сервису для подготовки ответа. Мы не сохраняем сообщения чата и не записываем их в журналы. Не вводите личные данные.",
  es: "Asistente de IA: si lo usas, tus mensajes se envían a un servicio de IA de terceros para generar una respuesta. No guardamos ni registramos los mensajes del chat. No introduzcas datos personales.",
  fr: "Assistant IA : si vous l'utilisez, vos messages sont envoyés à un service d'IA tiers pour préparer une réponse. Nous ne conservons pas les messages du chat et ne les inscrivons pas dans nos journaux. Ne saisissez pas de données personnelles.",
  de: "KI-Assistent: Wenn Sie ihn nutzen, werden Ihre Nachrichten zur Erstellung einer Antwort an einen KI-Dienst eines Drittanbieters gesendet. Wir speichern Chatnachrichten nicht und schreiben sie nicht in unsere Protokolle. Geben Sie keine persönlichen Daten ein.",
  zh: "AI 助手：使用时，您的消息会发送给第三方 AI 服务以生成回复。我们不会存储聊天消息，也不会将其写入日志。请勿输入个人信息。",
  ar: "مساعد الذكاء الاصطناعي: عند استخدامه، تُرسل رسائلك إلى خدمة ذكاء اصطناعي تابعة لجهة خارجية لإنشاء الرد. لا نخزن رسائل الدردشة ولا نسجلها في سجلاتنا. يرجى عدم إدخال بيانات شخصية.",
};
