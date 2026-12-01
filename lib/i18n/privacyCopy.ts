import type { LanguageCode } from "@/lib/types";

export interface PrivacySection {
  title: string;
  paragraphs?: string[];
  items?: string[];
}

export interface PrivacyCopy {
  badge: string;
  title: string;
  subtitle: string;
  updated: string;
  restrictedRegionNote: string;
  sections: PrivacySection[];
}

/** English and Russian; the other languages are in privacyCopyOther.ts. */



export const PRIVACY_COPY_EN_RU: Pick<Record<LanguageCode, PrivacyCopy>, "en" | "ru"> = {
  "en": {
    "badge": "Privacy",
    "title": "Privacy",
    "subtitle": "What Help Nearby collects, what it sends to other services, and what it keeps.",
    "updated": "Last updated: 1 December 2026",
    "sections": [
      {
        "title": "In short",
        "items": [
          "No accounts, sign-in or advertising.",
          "Visitors have no tracking cookies. A login cookie is used only by administrators.",
          "Your location is used to find nearby help and is not saved in our database."
        ]
      },
      {
        "title": "Your location",
        "paragraphs": [
          "If you allow it, your browser sends your position to our server in a request body, not the web address, so we can find nearby organizations, determine the country and show a walking route if requested.",
          "The browser cache stores a rounded search area (about 0.02 degrees) and organization results for about 30 minutes. It does not store your exact position; you can clear it in your browser settings.",
          "If you decline, the site uses a default location or a place you search for."
        ]
      },
      {
        "title": "What other services receive",
        "items": [
          "OpenStreetMap map tiles (tile.openstreetmap.org): your browser loads tiles directly, so the tile service receives your IP address, browser details and the map tiles you view, which roughly reveals the area on screen.",
          "Nominatim: our server sends typed place text for forward search; reverse geocoding sends exact coordinates (rounded to about 1 km for visitors in regions where the AI assistant is unavailable). A bounded fallback search also includes a viewbox based on the search area. Requests come from our server.",
          "Photon: our server sends the typed place text, requested language and result limit for place search. Requests come from our server.",
          "Overpass API (OpenStreetMap mirrors): our server sends the search-area centre and radius to find nearby organizations.",
          "OSRM routing services: when you request a walking route, our server sends the start and destination points.",
          "ReliefWeb receives a country filter and request metadata. HDX receives group and field filters. GDHO is downloaded as a full CSV file, and our app selects the country from it.",
          "Vercel Web Analytics sends aggregated visit, page and country statistics through our own domain, without cookies. It uses a temporary request hash and a session that can last up to 24 hours. It does not receive coordinates or typed search text. Vercel also hosts the site.",
          "A place you type is sent to our server in the request body and may appear in hosting logs.",
          "The chat rate limiter keeps an IP address in server memory for a short time, only for rate limiting; it is not stored in the database. Hosting logs are separate.",
          "Hosting and database: the site’s server functions run in Dublin, Ireland (Vercel region dub1), and the main Supabase database is in Ireland (eu-west-1). Requests also pass through the hosting provider’s global network. The hosting provider keeps standard technical request logs, such as IP address, time and request URL.",
          "Some nearby-organization catalog queries send a country filter to Supabase (the country name or country code, depending on the query). Search coordinates and radius are not sent to Supabase; the app filters by distance after receiving catalog rows."
        ]
      },
      {
        "title": "Stored activity",
        "items": [
          "Reviews and organization submissions received before these forms were removed may remain stored in the database.",
          "Counter of help: when you press Call or Directions we store only the organization id, the action and the time. We store nothing that directly identifies you; the hosting provider keeps technical logs separately."
        ]
      },
      {
        "title": "On your device",
        "items": [
          "localStorage: language, lite-mode choice, the rounded search-area key and organization results (about 0.02 degrees, for about 30 minutes). sessionStorage: chat notice, recent search responses (about 5 minutes) and the country detected for a searched place. The service worker also caches site files for offline loading. Theme follows your device automatically and is not saved as a choice.",
          "A login cookie exists only for site administrators."
        ]
      },
      {
        "title": "Questions",
        "paragraphs": [
          "Use the contact links at the bottom of the page."
        ]
      }
    ],
    "restrictedRegionNote": "For visitors in regions where the AI assistant is unavailable, search coordinates are rounded to about 1 km before they are sent to map services, and walking routes are unavailable."
  },
  "ru": {
    "badge": "Конфиденциальность",
    "title": "Конфиденциальность",
    "subtitle": "Что собирает Help Nearby, что передаёт другим сервисам и что хранит.",
    "updated": "Последнее обновление: 1 декабря 2026",
    "sections": [
      {
        "title": "Коротко",
        "items": [
          "Нет аккаунтов, входа и рекламы.",
          "У посетителей нет отслеживающих cookie. Cookie для входа используется только администраторами.",
          "Местоположение нужно, чтобы найти помощь рядом; в нашей базе данных оно не сохраняется."
        ]
      },
      {
        "title": "Ваше местоположение",
        "paragraphs": [
          "Если вы разрешите, браузер отправит ваше местоположение нашему серверу в теле запроса, а не в адресе страницы. Оно нужно для поиска организаций рядом, определения страны и построения пешего маршрута по запросу.",
          "В кэше браузера около 30 минут хранятся округлённая область поиска (примерно 0,02 градуса) и результаты организаций. Точное местоположение не сохраняется; кэш можно очистить в настройках браузера.",
          "Если вы откажете в доступе, сайт использует местоположение по умолчанию или место, которое вы найдёте через поиск."
        ]
      },
      {
        "title": "Что получают другие сервисы",
        "items": [
          "Тайлы карты OpenStreetMap (tile.openstreetmap.org): браузер загружает их напрямую, поэтому сервис тайлов получает ваш IP-адрес, сведения о браузере и просматриваемые тайлы; по ним можно примерно определить область на карте.",
          "Nominatim: для прямого поиска сервер отправляет введённый текст места; при обратном геокодировании — точные координаты (для посетителей в регионах, где ИИ-ассистент недоступен, они округляются примерно до 1 км). Ограниченный резервный поиск также передаёт viewbox, построенный по области поиска. Запросы отправляются с нашего сервера.",
          "Photon: для поиска места сервер отправляет введённый текст, выбранный язык и лимит результатов. Запросы отправляются с нашего сервера.",
          "Overpass API (зеркала OpenStreetMap): сервер отправляет центр области поиска и радиус, чтобы найти организации поблизости.",
          "Сервисы маршрутизации OSRM: когда вы запрашиваете пеший маршрут, сервер отправляет начальную точку и пункт назначения.",
          "ReliefWeb получает фильтр по стране и метаданные запроса. HDX получает фильтры по группе и полям. GDHO загружается целиком в виде CSV-файла, а приложение выбирает из него нужную страну.",
          "Vercel Web Analytics передаёт через наш домен агрегированную статистику посещений, страниц и стран без cookie. Сервис использует временный хеш запроса и сессию длительностью до 24 часов. Координаты и введённый текст поиска ему не передаются. Vercel также размещает сайт.",
          "Введённое место отправляется нашему серверу в теле запроса и может попасть в журналы хостинга.",
          "IP-адрес кратковременно хранится в памяти сервера только для ограничения частоты запросов чата; в базу данных он не записывается. Журналы хостинга ведутся отдельно.",
          "Хостинг и база данных: серверные функции сайта работают в Дублине, Ирландия (регион Vercel dub1), а основная база Supabase находится в Ирландии (eu-west-1). Запросы также проходят через глобальную сеть хостинг-провайдера. Провайдер ведёт стандартные технические журналы запросов, например IP-адрес, время и URL запроса.",
          "В некоторых запросах каталога организаций поблизости в Supabase передаётся фильтр по стране (название или код страны — в зависимости от запроса). Координаты и радиус поиска в Supabase не отправляются; приложение фильтрует расстояние после получения записей каталога."
        ]
      },
      {
        "title": "Сохранённые данные",
        "items": [
          "Отзывы и сведения об организациях, отправленные до удаления форм, могут оставаться в базе данных.",
          "Счётчик помощи: при нажатии «Позвонить» или «Маршрут» мы сохраняем только ID организации, действие и время. Мы не храним ничего, что напрямую идентифицирует вас; технические журналы хостинг-провайдера ведутся отдельно."
        ]
      },
      {
        "title": "На вашем устройстве",
        "items": [
          "localStorage: язык, режим Lite, округлённая область поиска и результаты организаций (примерно 0,02 градуса, около 30 минут). sessionStorage: уведомление о чате, недавние результаты поиска (около 5 минут) и страна, определённая для найденного места. Service worker также кэширует файлы сайта для работы без сети. Тема автоматически следует настройкам устройства и не сохраняется как выбор.",
          "Cookie для входа есть только у администраторов сайта."
        ]
      },
      {
        "title": "Вопросы",
        "paragraphs": [
          "Используйте контакты внизу страницы."
        ]
      }
    ],
    "restrictedRegionNote": "Для посетителей в регионах, где ИИ-ассистент недоступен, координаты поиска округляются примерно до 1 км перед отправкой картографическим сервисам; пешие маршруты недоступны."
  }
};
