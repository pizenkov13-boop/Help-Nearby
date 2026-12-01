import assert from "node:assert/strict";
import test from "node:test";
import { PRIVACY_COPY_EN_RU } from "../../lib/i18n/privacyCopy";
import { PRIVACY_COPY_OTHER } from "../../lib/i18n/privacyCopyOther";
import { PRIVACY_CHAT_DISCLOSURE } from "../../lib/i18n/privacyChatDisclosure";

const copies = { ...PRIVACY_COPY_EN_RU, ...PRIVACY_COPY_OTHER };
const codes = ["en", "ru", "es", "fr", "de", "zh", "ar"] as const;

test("hosting and database regions and log disclosure are present in all seven privacy copies", () => {
  const locations = {
    en: /Dublin, Ireland/iu, ru: /Дублине, Ирландия/iu, es: /Dubl[ií]n, Irlanda/iu,
    fr: /Dublin, en Irlande/iu, de: /Dublin, Irland/iu, zh: /爱尔兰都柏林/u, ar: /دبلن، أيرلندا/u,
  };
  const networks = { en: /global network/iu, ru: /глобальную сеть/iu, es: /red global/iu, fr: /réseau mondial/iu, de: /globale Netzwerk/iu, zh: /全球网络/u, ar: /الشبكة العالمية/u };
  const logs = { en: /standard technical request logs/iu, ru: /стандартные технические журналы запросов/iu, es: /registros técnicos estándar/iu, fr: /journaux techniques standard/iu, de: /übliche technische Anfrageprotokolle/iu, zh: /标准技术请求日志/u, ar: /سجلات تقنية قياسية/u };
  for (const code of codes) {
    const items = copies[code].sections[2]?.items ?? [];
    const hosting = items[9] ?? "";
    assert.match(hosting, locations[code], code);
    assert.match(hosting, /\bdub1\b/iu, code);
    assert.match(hosting, /\beu-west-1\b/iu, code);
    assert.match(hosting, networks[code], code);
    assert.match(hosting, logs[code], code);
    assert.doesNotMatch(hosting, /\b(?:stored|retained) for \d+|\b(?:days?|months?|years?)\b/iu, code);
  }
});

test("region-based coordinate notice does not name countries", () => {
  const phrases = {
    en: /regions where the AI assistant is unavailable/iu, ru: /регионах, где ИИ-ассистент недоступен/iu,
    es: /regiones donde el asistente de IA no está disponible/iu, fr: /régions où l’assistant IA n’est pas disponible/iu,
    de: /Regionen, in denen der KI-Assistent nicht verfügbar ist/iu, zh: /AI 助手不可用地区/u, ar: /المناطق التي لا يتوفر فيها المساعد الذكي/u,
  };
  for (const code of codes) {
    const copy = copies[code];
    assert.match(copy.restrictedRegionNote, phrases[code], code);
    assert.match(copy.restrictedRegionNote, /1 km|1 км|1 公里|كيلومتر/iu, code);
    assert.match(copy.sections[2]?.items?.[1] ?? "", phrases[code], code);
    const allText = JSON.stringify(copy);
    assert.doesNotMatch(allText, /visitors from listed countries|visitantes de países incluidos|visiteurs des pays figurant|Besucher aus aufgeführten Ländern|列表国家的访客|زوار البلدان المدرجة/iu, code);
  }
});

test("Supabase privacy text describes country filters and local distance filtering", () => {
  const statements = {
    en: /nearby-organization catalog queries send a country filter.*country name or country code.*coordinates and radius are not sent/iu,
    ru: /каталога организаций поблизости.*фильтр по стране.*название или код страны.*координаты и радиус.*не отправляются/iu,
    es: /catálogo de organizaciones cercanas.*filtro por país.*nombre o el código del país.*coordenadas y el radio.*no se envían/iu,
    fr: /catalogue d’organisations à proximité.*filtre par pays.*nom ou code du pays.*coordonnées.*rayon.*ne sont pas envoyés/iu,
    de: /Katalogabfragen für Organisationen in der Nähe.*Länderfilter.*Ländernamen oder Ländercode.*Suchkoordinaten und Suchradius.*nicht an Supabase gesendet/iu,
    zh: /附近组织目录查询.*国家筛选条件.*国家名称或国家代码.*搜索坐标和半径不会发送/iu,
    ar: /دليل المؤسسات القريبة.*مرشحاً للبلد.*اسم البلد أو رمزه.*لا تُرسل إحداثيات البحث ونطاقه/iu,
  };
  for (const code of codes) assert.match(copies[code].sections[2]?.items?.[10] ?? "", statements[code], code);
});

test("counter-of-help copy discloses separate hosting logs in all languages", () => {
  const direct = {
    en: /nothing that directly identifies you.*hosting provider keeps technical logs separately/iu,
    ru: /ничего, что напрямую идентифицирует вас.*технические журналы хостинг-провайдера ведутся отдельно/iu,
    es: /nada que te identifique directamente.*registros técnicos por separado/iu,
    fr: /rien qui vous identifie directement.*journaux techniques/iu,
    de: /nichts, was Sie direkt identifiziert.*technische Protokolle separat/iu,
    zh: /可直接识别您身份的信息.*另外保留技术日志/u,
    ar: /تحدد هويتك مباشرةً.*سجلات تقنية بشكل منفصل/u,
  };
  for (const code of codes) assert.match(copies[code].sections[3]?.items?.[1] ?? "", direct[code], code);
});

test("AI disclosure covers up to the last three user messages and the providers’ own terms", () => {
  const lastThree = {
    en: /last three user messages/iu, ru: /до трёх последних ваших сообщений/iu, es: /tres últimos mensajes de usuario/iu,
    fr: /trois de vos derniers messages utilisateur/iu, de: /bis zu drei Ihrer letzten Nutzernachrichten/iu,
    zh: /最近最多三条用户消息/u, ar: /أحدث ثلاث رسائل للمستخدم كحد أقصى/u,
  };
  const terms = {
    en: /model provider.*own terms/iu, ru: /поставщиком его модели.*собственными условиями/iu,
    es: /proveedor de modelos.*propias condiciones/iu, fr: /fournisseur de modèle.*leurs propres conditions/iu,
    de: /Modellanbieter.*eigenen Bedingungen/iu, zh: /模型提供商.*各自的条款/u, ar: /مزوّد نموذجها.*شروطهما الخاصة/u,
  };
  for (const code of codes) {
    assert.match(PRIVACY_CHAT_DISCLOSURE[code], lastThree[code], code);
    assert.match(PRIVACY_CHAT_DISCLOSURE[code], terms[code], code);
    assert.doesNotMatch(PRIVACY_CHAT_DISCLOSURE[code], /api\.aitunnel\.ru|openai|anthropic|gemini/iu, code);
  }
});
