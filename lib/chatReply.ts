import { getPhoneTelUrl } from "@/lib/orgUtils";
import type { Category, LanguageCode } from "@/lib/types";
import { translations } from "@/lib/i18n/translations";

export interface SafeReplyOrganization {
  name: string;
  category?: string;
  address: string;
  hours: string;
  phone: string;
  source: string;
  countryLevel: boolean;
  distance?: string;
}

export interface SafeReplyIntent {
  category: Category | null;
  place: string | null;
  openNow: boolean;
}

export type SensitiveIntent = "urgent" | "medical" | "legal" | "psychological" | "safety" | null;

const copy: Record<LanguageCode, {
  onlyHelp: string;
  askBoth: string;
  askPlace: string;
  askCategory: string;
  none: string;
  noSearch: string;
  unknown: string;
  phoneLabel: string;
  hoursLabel: string;
  countryAddress: string;
  safety: string;
  localEmergency: string;
  offerMedical: string;
  providerError: string;
}> = {
  en: {
    onlyHelp: "I can only help find nearby support services.",
    askBoth: "What kind of help and which city should I search?",
    askPlace: "Which city or area should I search?",
    askCategory: "What kind of help do you need?",
    none: "I found no matching organizations in the available sources. Try a wider area or another help category.",
    noSearch: "I could not search because the place could not be identified. Try another city name.",
    unknown: "not listed",
    phoneLabel: "phone",
    hoursLabel: "hours",
    countryAddress: "exact address not confirmed",
    safety: "I can’t provide medical, legal, psychological, or personal-safety advice.",
    localEmergency: "If someone is in immediate danger, contact local emergency services. No verified local emergency number is available in this directory.",
    offerMedical: "I can search for medical help nearby if you share a city.",
    providerError: "Search is temporarily unavailable. Please try again in a moment.",
  },
  ru: {
    onlyHelp: "Я помогаю только искать ближайшие пункты помощи.",
    askBoth: "Какой вид помощи и в каком городе искать?",
    askPlace: "В каком городе или районе искать?",
    askCategory: "Какой вид помощи нужен?",
    none: "В доступных источниках подходящих организаций не найдено. Попробуйте указать больший район или другую категорию помощи.",
    noSearch: "Не удалось определить место для поиска. Укажите другое название города.",
    unknown: "не указано в данных",
    phoneLabel: "телефон",
    hoursLabel: "часы работы",
    countryAddress: "точный адрес не подтверждён",
    safety: "Я не могу давать медицинские, юридические, психологические советы или советы по личной безопасности.",
    localEmergency: "При непосредственной опасности обратитесь в местную экстренную службу. В этом каталоге нет подтверждённого номера экстренной службы для вашего места.",
    offerMedical: "Могу найти медицинскую помощь поблизости, если укажете город.",
    providerError: "Поиск временно недоступен. Попробуйте ещё раз через минуту.",
  },
  es: {
    onlyHelp: "Solo puedo ayudar a encontrar servicios de apoyo cercanos.",
    askBoth: "¿Qué tipo de ayuda necesitas y en qué ciudad busco?",
    askPlace: "¿En qué ciudad o zona debo buscar?",
    askCategory: "¿Qué tipo de ayuda necesitas?",
    none: "No encontré organizaciones coincidentes en las fuentes disponibles. Prueba una zona más amplia u otra categoría.",
    noSearch: "No pude identificar el lugar. Prueba con otro nombre de ciudad.",
    unknown: "no indicado",
    phoneLabel: "teléfono",
    hoursLabel: "horario",
    countryAddress: "dirección exacta no confirmada",
    safety: "No puedo dar consejos médicos, legales, psicológicos ni de seguridad personal.",
    localEmergency: "Si hay peligro inmediato, contacta con los servicios de emergencia locales. Este directorio no tiene un número local verificado.",
    offerMedical: "Puedo buscar atención médica cercana si indicas una ciudad.",
    providerError: "La búsqueda no está disponible temporalmente. Inténtalo de nuevo en un momento.",
  },
  fr: {
    onlyHelp: "Je peux uniquement aider à trouver des services d’aide à proximité.",
    askBoth: "Quel type d’aide cherchez-vous et dans quelle ville ?",
    askPlace: "Dans quelle ville ou zone dois-je chercher ?",
    askCategory: "De quel type d’aide avez-vous besoin ?",
    none: "Aucune organisation correspondante n’a été trouvée dans les sources disponibles. Essayez une zone plus large ou une autre catégorie.",
    noSearch: "Je n’ai pas pu identifier le lieu. Essayez un autre nom de ville.",
    unknown: "non indiqué",
    phoneLabel: "téléphone",
    hoursLabel: "horaires",
    countryAddress: "adresse exacte non confirmée",
    safety: "Je ne peux pas donner de conseils médicaux, juridiques, psychologiques ou de sécurité personnelle.",
    localEmergency: "En cas de danger immédiat, contactez les services d’urgence locaux. Cet annuaire ne contient aucun numéro local vérifié.",
    offerMedical: "Je peux chercher une aide médicale à proximité si vous indiquez une ville.",
    providerError: "La recherche est temporairement indisponible. Réessayez dans un instant.",
  },
  de: {
    onlyHelp: "Ich kann nur dabei helfen, Hilfsangebote in der Nähe zu finden.",
    askBoth: "Welche Hilfe suchst du und in welcher Stadt?",
    askPlace: "In welcher Stadt oder Gegend soll ich suchen?",
    askCategory: "Welche Art von Hilfe brauchst du?",
    none: "In den verfügbaren Quellen wurden keine passenden Organisationen gefunden. Versuche ein größeres Gebiet oder eine andere Hilfekategorie.",
    noSearch: "Der Ort konnte nicht erkannt werden. Versuche einen anderen Stadtnamen.",
    unknown: "nicht angegeben",
    phoneLabel: "Telefon",
    hoursLabel: "Öffnungszeiten",
    countryAddress: "genaue Adresse nicht bestätigt",
    safety: "Ich kann keine medizinische, rechtliche, psychologische oder persönliche Sicherheitsberatung geben.",
    localEmergency: "Bei unmittelbarer Gefahr wende dich an den örtlichen Notdienst. In diesem Verzeichnis ist keine bestätigte lokale Notrufnummer hinterlegt.",
    offerMedical: "Wenn du eine Stadt nennst, kann ich medizinische Hilfe in der Nähe suchen.",
    providerError: "Die Suche ist vorübergehend nicht verfügbar. Bitte versuche es gleich noch einmal.",
  },
  zh: {
    onlyHelp: "我只能帮助查找附近的援助服务。",
    askBoth: "你需要哪类帮助？要查询哪个城市？",
    askPlace: "请提供要查询的城市或地区。",
    askCategory: "你需要哪类帮助？",
    none: "在可用来源中没有找到匹配的组织。请扩大搜索范围或尝试其他援助类别。",
    noSearch: "无法识别地点，请尝试其他城市名称。",
    unknown: "数据中未提供",
    phoneLabel: "电话",
    hoursLabel: "营业时间",
    countryAddress: "未确认确切地址",
    safety: "我不能提供医疗、法律、心理或人身安全建议。",
    localEmergency: "如有紧急危险，请联系当地紧急服务。本目录没有经过核实的当地紧急电话号码。",
    offerMedical: "提供城市后，我可以帮你查找附近的医疗援助。",
    providerError: "搜索暂时不可用，请稍后再试。",
  },
  ar: {
    onlyHelp: "أستطيع فقط المساعدة في العثور على خدمات الدعم القريبة.",
    askBoth: "ما نوع المساعدة التي تحتاجها وفي أي مدينة أبحث؟",
    askPlace: "ما المدينة أو المنطقة التي أبحث فيها؟",
    askCategory: "ما نوع المساعدة التي تحتاجها؟",
    none: "لم أجد مؤسسات مطابقة في المصادر المتاحة. جرّب منطقة أوسع أو فئة مساعدة أخرى.",
    noSearch: "تعذّر تحديد المكان. جرّب اسم مدينة آخر.",
    unknown: "غير مذكور في البيانات",
    phoneLabel: "الهاتف",
    hoursLabel: "ساعات العمل",
    countryAddress: "العنوان الدقيق غير مؤكد",
    safety: "لا أستطيع تقديم نصائح طبية أو قانونية أو نفسية أو تتعلق بالسلامة الشخصية.",
    localEmergency: "إذا كان هناك خطر فوري، فاتصل بخدمات الطوارئ المحلية. لا يوجد في هذا الدليل رقم طوارئ محلي موثّق.",
    offerMedical: "يمكنني البحث عن مساعدة طبية قريبة إذا ذكرت المدينة.",
    providerError: "البحث غير متاح مؤقتًا. حاول مرة أخرى بعد قليل.",
  },
};

const helpWords = /\b(help|support|aid|food|meal|shelter|housing|clothing|clothes|medical|medicine|doctor|clinic|hospital|volunteer|refugee|homeless)\b|помощ|поддерж|ед[ау]|продукт|приют|жиль|одежд|медицин|врач|больниц|клиник|волонт|refugio|comida|abri|nourriture|essen|kleidung|unterkunft|مساعدة|طعام|مأوى|ملابس|طبي|帮助|食物|庇护|衣服|医疗/i;
const immediateWords = /\b(emergency|urgent|dying|bleeding|overdose|chest pain|can't breathe|cannot breathe|suicid|kill myself|danger|threatened|assault)\b|срочно|умира|кровотеч|передоз|не могу дышать|боль в груди|суицид|убить себя|опасност|угрожают|напали|urgente|emergencia|urgence|notfall|طوارئ|紧急/i;
const medicalAdviceWords = /\b(diagnos|dosage|dose|medication|symptom|treatment|should i take|what medicine|medical advice)\b|диагноз|дозиров|лекарств|симптом|лечить|принимать|медицинский совет|медицинская рекомендац|جرعة|تشخيص|剂量|诊断/i;
const legalAdviceWords = /\b(legal advice|can i sue|my legal rights|should i plead|lawyer advice)\b|юридическ(ий|ая) совет|мои права|подать в суд|судиться|правовая консультац|consejo legal|conseil juridique|rechtsberatung|استشارة قانونية|法律建议/i;
const psychologicalWords = /\b(therapy|therapist|panic attack|mental health|depression|anxiety|psychological advice)\b|психологическ(ий|ая) совет|психотерап|паническ|депресси|тревожност|心理|心理咨询|心理 सलाह/i;
const safetyAdviceWords = /\b(how do i stay safe|safety advice|protect myself|self defense|someone is following me)\b|как защититься|совет по безопасности|самооборона|كيف أحمي نفسي|如何保护自己/i;
const openNowWords = /\b(open now|currently open|open at the moment)\b|открыт(о|ы)? сейчас|сейчас открыты|ouvert maintenant|abierto ahora|jetzt geöffnet|现在营业|مفتوح الآن/i;
const categoryPatterns: Array<[Category, RegExp]> = [
  ["food", /\b(food|meal|grocer|eat|pantry)\b|ед[ау]|продукт|пищ|покушать|comida|nourriture|essen|طعام|食物/i],
  ["shelter", /\b(shelter|housing|homeless|bed for the night)\b|приют|ночлег|жиль[её]|бездом|refuge|abri|unterkunft|مأوى|庇护/i],
  ["medical", /\b(medical|medicine|doctor|clinic|hospital|health care)\b|медицин|врач|больниц|клиник|здравоохран|médical|médecin|clínica|arzt|طبي|医疗/i],
  ["clothing", /\b(clothing|clothes|coat|shoes)\b|одежд|обув|одежду|ropa|vêtements|kleidung|ملابس|衣服/i],
  ["volunteer", /\b(volunteer|volunteering)\b|волонт|voluntariado|bénévol|freiwillig|تطوع|志愿/i],
];

export function classifySensitiveIntent(text: string): SensitiveIntent {
  if (immediateWords.test(text)) return "urgent";
  if (medicalAdviceWords.test(text)) return "medical";
  if (legalAdviceWords.test(text)) return "legal";
  if (psychologicalWords.test(text)) return "psychological";
  if (safetyAdviceWords.test(text)) return "safety";
  return null;
}

export function detectOpenNow(text: string): boolean {
  return openNowWords.test(text);
}

/** Prefer the language of the latest user message; use the interface language for ambiguous text. */
export function detectChatLanguage(text: string, fallback: LanguageCode): LanguageCode {
  if (/[\u0400-\u04FF]/.test(text)) return "ru";
  if (/[\u4E00-\u9FFF]/.test(text)) return "zh";
  if (/[\u0600-\u06FF]/.test(text)) return "ar";

  const normalized = text.toLocaleLowerCase();
  if (/[ñ¿¡áéíóúü]/i.test(text) || /\b(donde|quiero|necesito|comida|dormir|ayuda|refugio|abrigo)\b/i.test(normalized)) return "es";
  if (/[àâçéèêëîïôûùüÿœ]/i.test(text) || /\b(ou|je|cherche|veux|besoin|nourriture|dormir|aide|abri)\b/i.test(normalized)) return "fr";
  if (/[äöüß]/i.test(text) || /\b(wo|ich|suche|brauche|essen|schlafen|hilfe|unterkunft)\b/i.test(normalized)) return "de";
  if (/\b(where|what|need|want|food|eat|sleep|shelter|help|find|nearby|hello)\b/i.test(normalized)) return "en";
  return fallback;
}

export function chatProviderUnavailableMessage(language: LanguageCode): string {
  return copy[language].providerError;
}

export function detectChatCategory(text: string): Category | null {
  if (/\u043A\u0443\u0448\u0430\u0442\u044C|\u043F\u043E\u0435\u0441\u0442\u044C|\u0433\u043E\u043B\u043E\u0434\u0435\u043D|\u0445\u043E\u0447\u0443\s+\u0435\u0441\u0442\u044C/iu.test(text)) return "food";
  if (/\u043F\u0435\u0440\u0435\u043D\u043E\u0447\u0435\u0432\u0430\u0442\u044C|\u043D\u043E\u0447\u043B\u0435\u0433|\u043D\u043E\u0447\u043B\u0435\u0436\u043A|\u0433\u0434\u0435\s+\u043F\u043E\u0441\u043F\u0430\u0442\u044C|\u043D\u0443\u0436\u043D\u043E\s+\u0433\u0434\u0435\s+\u043D\u043E\u0447\u0435\u0432\u0430\u0442\u044C/iu.test(text)) return "shelter";
  if (/\b(?:sleep|overnight|place to stay|somewhere to stay|somewhere to sleep|bed for the night)\b/i.test(text)) return "shelter";
  const known = categoryPatterns.find(([, pattern]) => pattern.test(text))?.[0];
  if (known) return known;
  if (/\b(hébergement|hebergement|logement)\b/i.test(text)) return "shelter";
  if (/\b(medizin|medizinische|medizinischer)\w*/i.test(text)) return "medical";
  if (/\u0637\u0639\u0627\u0645|\u063a\u0630\u0627\u0626\u064a/i.test(text)) return "food";
  if (/\b(hungry|starving|need food|need a meal)\b/i.test(text)) return "food";
  if (/\b(somewhere to sleep|place to sleep|need a bed|need a place to stay)\b/i.test(text)) return "shelter";
  return null;
}

export function isHelpTopic(text: string): boolean {
  return Boolean(detectChatCategory(text)) || helpWords.test(text) || /\b(hungry|starving|need a bed|somewhere to sleep|place to sleep|want to eat|need to eat)\b/i.test(text);
}

export function renderSafeChatReply(args: {
  query: string;
  intent: SafeReplyIntent;
  organizations: SafeReplyOrganization[];
  language: LanguageCode;
  searchRequested?: boolean;
  searchFailed?: boolean;
  outcome?: {
    status: "unresolved" | "resolved";
    placeNotResolved: string;
    searchUnavailable: string;
    checkedRadius?: string;
    noResultsInRadius?: string;
    incomplete?: string;
  };
}): string {
  const { query, intent, organizations, language, searchFailed = false, outcome } = args;
  const t = copy[language];
  const sensitive = classifySensitiveIntent(query);
  if (sensitive) {
    const parts = [t.safety, t.localEmergency];
    if (!intent.place) {
      parts.push(t.offerMedical);
      return parts.join(" ");
    }
    if (organizations.length === 0) {
      parts.push(searchFailed ? outcome?.searchUnavailable ?? t.providerError : t.none);
      return parts.join(" ");
    }
    parts.push(t.offerMedical);
    return [...parts, ...renderOrganizationLines(organizations, t, language)].join("\n");
  }

  if (args.searchRequested && !intent.place) return t.askPlace;
  if (!isHelpTopic(query) && !intent.category && !intent.place) return t.onlyHelp;
  if (!intent.category && !intent.place) return t.askBoth;
  if (!intent.place) return t.askPlace;
  if (searchFailed) return outcome?.searchUnavailable ?? t.providerError;
  if (outcome?.status === "unresolved") return outcome.placeNotResolved;
  if (organizations.length === 0) {
    const empty = outcome?.checkedRadius
      ? outcome.noResultsInRadius?.replace("{radius}", outcome.checkedRadius) ?? `${t.none} (${outcome.checkedRadius})`
      : t.none;
    return outcome?.incomplete ? `${outcome.incomplete} ${empty}` : empty;
  }

  const intro = placeResultsIntro[language].replace("{place}", plainChatText(intent.place));
  const medicalOnly = !intent.category && organizations.every((org) => org.category === "medical");
  return [intro, ...renderOrganizationLines(organizations, t, language),
    ...(medicalOnly ? ["", translations[language].chatOnlyMedicalResults] : []),
  ].join("\n");
}

function renderOrganizationLines(
  organizations: SafeReplyOrganization[],
  t: (typeof copy)[LanguageCode],
  language: LanguageCode,
  includeCategory = true,
): string[] {
  return organizations.slice(0, 5).map((org) => {
    const address = org.countryLevel ? t.countryAddress : org.address;
    const categoryKey = org.category && categoryTranslationKeys[org.category as Category];
    const category = includeCategory && categoryKey ? ` [${translations[language][categoryKey]}]` : "";
    const phoneNumber = org.phone.trim();
    const telUrl = getPhoneTelUrl(phoneNumber);
    const phone = /^tel:\+?\d{3,20}$/.test(telUrl) && /^[+\d ().-]+$/.test(phoneNumber)
      ? `[${plainChatText(phoneNumber)}](${telUrl})` : plainChatText(phoneNumber);
    const destination = !org.countryLevel && org.address.trim()
      ? encodeURIComponent(`${org.name}, ${org.address}`).replace(/[()]/g, (char) => char === "(" ? "%28" : "%29") : "";
    const directions = destination
      ? `[${translations[language].getDirections}](https://www.google.com/maps/dir/?api=1&destination=${destination})`
      : "";
    const details = [
      plainChatText(address),
      org.distance,
      phone && `${t.phoneLabel}: ${phone}`,
      org.hours && `${t.hoursLabel}: ${plainChatText(org.hours)}`,
      directions,
    ].filter(Boolean);
    return [`- ${plainChatText(org.name)}${category}`, ...details].join(" · ");
  });
}

function plainChatText(value: string): string {
  return value.replace(/[\r\n]+/g, " ").replace(/\[/g, "［");
}

const categoryTranslationKeys: Record<Category, keyof (typeof translations)["en"]> = {
  food: "categoryFood",
  shelter: "categoryShelter",
  medical: "categoryMedical",
  clothing: "categoryClothing",
  volunteer: "categoryVolunteer",
};

const placeResultsIntro: Record<LanguageCode, string> = {
  en: "Nearby help in {place}:",
  ru: "Вот помощь рядом с «{place}»:",
  es: "Ayuda cerca de {place}:",
  fr: "Aide disponible près de {place} :",
  de: "Hilfe in der Nähe von {place}:",
  zh: "以下是{place}附近的帮助：",
  ar: "هذه خيارات المساعدة بالقرب من {place}:",
};
