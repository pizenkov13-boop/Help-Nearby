import type { PrivacyCopy } from "@/lib/i18n/privacyCopy";
import type { LanguageCode } from "@/lib/types";

/** Spanish, French, German, Chinese and Arabic versions of the /privacy page (same content as English). */



export const PRIVACY_COPY_OTHER: Pick<Record<LanguageCode, PrivacyCopy>, "es" | "fr" | "de" | "zh" | "ar"> = {
  "es": {
    "badge": "Privacidad",
    "title": "Privacidad",
    "subtitle": "Qué recopila Help Nearby, qué envía a otros servicios y qué conserva.",
    "updated": "Última actualización: 1 de diciembre de 2026",
    "sections": [
      {
        "title": "En resumen",
        "items": [
          "Sin cuentas, inicio de sesión ni publicidad.",
          "Los visitantes no tienen cookies de seguimiento. La cookie de inicio de sesión es solo para administradores.",
          "La ubicación se usa para encontrar ayuda cercana y no se guarda en nuestra base de datos."
        ]
      },
      {
        "title": "Tu ubicación",
        "paragraphs": [
          "Si lo permites, el navegador envía tu posición a nuestro servidor en el cuerpo de una solicitud, no en la dirección web, para buscar organizaciones cercanas, determinar el país y mostrar una ruta a pie si la solicitas.",
          "La caché del navegador guarda durante unos 30 minutos un área de búsqueda redondeada (unos 0,02 grados) y los resultados de organizaciones. No guarda tu posición exacta; puedes borrarla en los ajustes del navegador.",
          "Si lo rechazas, el sitio usa una ubicación predeterminada o el lugar que busques."
        ]
      },
      {
        "title": "Qué reciben otros servicios",
        "items": [
          "Teselas de OpenStreetMap (tile.openstreetmap.org): el navegador las carga directamente; el servicio recibe tu IP, datos del navegador y las teselas vistas, que revelan aproximadamente el área mostrada.",
          "Nominatim: nuestro servidor envía el texto del lugar para la búsqueda directa; la geocodificación inversa envía las coordenadas exactas (redondeadas a unos 1 km para visitantes de regiones donde el asistente de IA no está disponible). La búsqueda de respaldo limitada también incluye un viewbox basado en el área de búsqueda. Las solicitudes salen de nuestro servidor.",
          "Photon: nuestro servidor envía el texto del lugar, el idioma solicitado y el límite de resultados. La solicitud sale de nuestro servidor.",
          "Overpass API (espejos de OpenStreetMap): el servidor envía el centro del área y el radio de búsqueda.",
          "Servicios de rutas OSRM: al solicitar una ruta a pie, nuestro servidor envía el origen y el destino.",
          "ReliefWeb recibe un filtro de país y metadatos de solicitud. HDX recibe filtros de grupo y campos. GDHO se descarga como un CSV completo y la aplicación selecciona el país.",
          "Vercel Web Analytics envía estadísticas agregadas de visitas, páginas y países a través de nuestro dominio, sin cookies. Usa un hash temporal de la solicitud y una sesión de hasta 24 horas. No recibe coordenadas ni texto de búsqueda. Vercel también aloja el sitio.",
          "El lugar que escribes se envía al servidor en el cuerpo de la solicitud y puede aparecer en los registros del alojamiento.",
          "La IP se conserva brevemente en la memoria del servidor solo para limitar las solicitudes del chat; no se guarda en la base de datos. Los registros del alojamiento son independientes.",
          "Alojamiento y base de datos: las funciones del servidor del sitio se ejecutan en Dublín, Irlanda (región dub1 de Vercel), y la base de datos principal de Supabase está en Irlanda (eu-west-1). Las solicitudes también pasan por la red global del proveedor de alojamiento. El proveedor conserva registros técnicos estándar de solicitudes, como la IP, la hora y la URL.",
          "Algunas consultas del catálogo de organizaciones cercanas envían a Supabase un filtro por país (el nombre o el código del país, según la consulta). Las coordenadas y el radio de búsqueda no se envían a Supabase; la aplicación filtra por distancia después de recibir los registros del catálogo."
        ]
      },
      {
        "title": "Datos almacenados",
        "items": [
          "Las reseñas y organizaciones enviadas antes de retirar los formularios pueden seguir almacenadas en la base de datos.",
          "Contador de ayuda: al pulsar Llamar o Cómo llegar, guardamos solo el identificador de la organización, la acción y la hora. No almacenamos nada que te identifique directamente; el proveedor de alojamiento conserva los registros técnicos por separado."
        ]
      },
      {
        "title": "En tu dispositivo",
        "items": [
          "localStorage: idioma, modo ligero, área de búsqueda redondeada y resultados de organizaciones (unos 0,02 grados, durante unos 30 minutos). sessionStorage: aviso del chat, resultados recientes (unos 5 minutos) y país detectado para el lugar buscado. El service worker también almacena archivos del sitio para uso sin conexión. El tema sigue automáticamente el dispositivo y no se guarda como preferencia.",
          "La cookie de inicio de sesión existe solo para administradores."
        ]
      },
      {
        "title": "Preguntas",
        "paragraphs": [
          "Usa los enlaces de contacto al final de la página."
        ]
      }
    ],
    "restrictedRegionNote": "Para los visitantes de regiones donde el asistente de IA no está disponible, las coordenadas de búsqueda se redondean a aproximadamente 1 km antes de enviarse a los servicios de mapas y las rutas a pie no están disponibles."
  },
  "fr": {
    "badge": "Confidentialité",
    "title": "Confidentialité",
    "subtitle": "Ce que Help Nearby collecte, ce qu'il envoie à d'autres services et ce qu'il conserve.",
    "updated": "Dernière mise à jour : 1 décembre 2026",
    "sections": [
      {
        "title": "En bref",
        "items": [
          "Pas de compte, de connexion ni de publicité.",
          "Les visiteurs n'ont pas de cookies de suivi. Le cookie de connexion est réservé aux administrateurs.",
          "La position sert à trouver de l'aide à proximité et n'est pas enregistrée dans notre base de données."
        ]
      },
      {
        "title": "Votre position",
        "paragraphs": [
          "Si vous l'autorisez, le navigateur envoie votre position à notre serveur dans le corps d'une requête, et non dans l'adresse web, pour trouver des organisations proches, déterminer le pays et afficher un itinéraire à pied si vous le demandez.",
          "Le cache du navigateur conserve pendant environ 30 minutes une zone de recherche arrondie (environ 0,02 degré) et les résultats des organisations. Il ne conserve pas votre position exacte ; vous pouvez l'effacer dans les réglages du navigateur.",
          "Si vous refusez, le site utilise une position par défaut ou le lieu que vous recherchez."
        ]
      },
      {
        "title": "Ce que reçoivent les autres services",
        "items": [
          "Tuiles OpenStreetMap (tile.openstreetmap.org) : le navigateur les charge directement ; le service reçoit votre IP, des informations sur le navigateur et les tuiles consultées, qui indiquent approximativement la zone affichée.",
          "Nominatim : notre serveur envoie le texte du lieu pour la recherche directe ; le géocodage inversé envoie les coordonnées exactes (arrondies à environ 1 km pour les visiteurs des régions où l’assistant IA n’est pas disponible). La recherche de secours limitée inclut aussi une viewbox basée sur la zone recherchée. Les requêtes partent de notre serveur.",
          "Photon : notre serveur envoie le texte du lieu, la langue demandée et la limite de résultats. La requête part de notre serveur.",
          "Overpass API (miroirs OpenStreetMap) : le serveur envoie le centre de la zone de recherche et son rayon.",
          "Services de routage OSRM : lorsque vous demandez un itinéraire à pied, notre serveur envoie le départ et la destination.",
          "ReliefWeb reçoit un filtre de pays et des métadonnées de requête. HDX reçoit des filtres de groupe et de champs. GDHO est téléchargé en entier au format CSV, puis l'application sélectionne le pays.",
          "Vercel Web Analytics transmet via notre domaine des statistiques agrégées de visites, pages et pays, sans cookies. Il utilise un hachage temporaire de la requête et une session pouvant durer jusqu'à 24 heures. Il ne reçoit ni coordonnées ni texte de recherche. Vercel héberge aussi le site.",
          "Le lieu saisi est envoyé à notre serveur dans le corps de la requête et peut apparaître dans les journaux d’hébergement.",
          "L'IP reste brièvement en mémoire sur le serveur, uniquement pour limiter les requêtes du chat ; elle n'est pas enregistrée dans la base de données. Les journaux d'hébergement sont séparés.",
          "Hébergement et base de données : les fonctions serveur du site s’exécutent à Dublin, en Irlande (région Vercel dub1), et la base principale Supabase se trouve en Irlande (eu-west-1). Les requêtes passent aussi par le réseau mondial de l’hébergeur. Celui-ci conserve des journaux techniques standard des requêtes, tels que l’adresse IP, l’heure et l’URL.",
          "Certaines requêtes du catalogue d’organisations à proximité envoient à Supabase un filtre par pays (nom ou code du pays, selon la requête). Les coordonnées de recherche et le rayon ne sont pas envoyés à Supabase ; l’application filtre les distances après réception des entrées du catalogue."
        ]
      },
      {
        "title": "Données conservées",
        "items": [
          "Les avis et organisations soumis avant la suppression des formulaires peuvent rester dans la base de données.",
          "Compteur d’aide : lorsque vous appuyez sur Appeler ou Itinéraire, nous enregistrons uniquement l’identifiant de l’organisation, l’action et l’heure. Nous ne stockons rien qui vous identifie directement ; l’hébergeur conserve séparément les journaux techniques."
        ]
      },
      {
        "title": "Sur votre appareil",
        "items": [
          "localStorage : langue, mode léger, zone de recherche arrondie et résultats des organisations (environ 0,02 degré, pendant environ 30 minutes). sessionStorage : avis sur le chat, résultats récents (environ 5 minutes) et pays détecté pour le lieu recherché. Le service worker met aussi en cache les fichiers du site pour une consultation hors ligne. Le thème suit automatiquement les réglages de l’appareil et n’est pas enregistré comme choix.",
          "Le cookie de connexion existe uniquement pour les administrateurs."
        ]
      },
      {
        "title": "Questions",
        "paragraphs": [
          "Utilisez les liens de contact en bas de la page."
        ]
      }
    ],
    "restrictedRegionNote": "Pour les visiteurs des régions où l’assistant IA n’est pas disponible, les coordonnées de recherche sont arrondies à environ 1 km avant leur envoi aux services cartographiques ; les itinéraires à pied ne sont pas disponibles."
  },
  "de": {
    "badge": "Datenschutz",
    "title": "Datenschutz",
    "subtitle": "Was Help Nearby erfasst, was an andere Dienste gesendet wird und was gespeichert wird.",
    "updated": "Zuletzt aktualisiert: 1. Dezember 2026",
    "sections": [
      {
        "title": "Kurz gesagt",
        "items": [
          "Keine Konten, Anmeldung oder Werbung.",
          "Besucher haben keine Tracking-Cookies. Ein Anmelde-Cookie wird nur für Administratoren verwendet.",
          "Der Standort dient dazu, Hilfe in der Nähe zu finden, und wird nicht in unserer Datenbank gespeichert."
        ]
      },
      {
        "title": "Ihr Standort",
        "paragraphs": [
          "Wenn Sie es erlauben, sendet der Browser Ihren Standort im Anfragekörper, nicht in der Webadresse, an unseren Server. So finden wir Organisationen in der Nähe, bestimmen das Land und zeigen auf Wunsch eine Fußgängerroute.",
          "Der Browser-Cache speichert etwa 30 Minuten lang ein gerundetes Suchgebiet (ungefähr 0,02 Grad) und Organisationsergebnisse. Ihr genauer Standort wird nicht gespeichert; Sie können den Cache in den Browsereinstellungen löschen.",
          "Wenn Sie ablehnen, verwendet die Website einen Standardstandort oder den gesuchten Ort."
        ]
      },
      {
        "title": "Was andere Dienste erhalten",
        "items": [
          "OpenStreetMap-Kacheln (tile.openstreetmap.org): Der Browser lädt sie direkt; der Dienst erhält Ihre IP, Browserdaten und die angesehenen Kacheln, die ungefähr das sichtbare Gebiet erkennen lassen.",
          "Nominatim: Unser Server sendet den eingegebenen Ortstext für die Vorwärtssuche; bei der umgekehrten Geokodierung sendet er die genauen Koordinaten (für Besucher in Regionen, in denen der KI-Assistent nicht verfügbar ist, auf etwa 1 km gerundet). Eine begrenzte Ersatzsuche enthält außerdem eine Viewbox des Suchgebiets. Anfragen kommen von unserem Server.",
          "Photon: Unser Server sendet den Ortstext, die gewünschte Sprache und die Ergebnisgrenze. Die Anfrage kommt von unserem Server.",
          "Overpass API (OpenStreetMap-Spiegel): Der Server sendet den Mittelpunkt des Suchgebiets und den Radius.",
          "OSRM-Routendienste: Wenn Sie eine Fußgängerroute anfordern, sendet unser Server Start und Ziel.",
          "ReliefWeb erhält einen Länderfilter und Anfragemetadaten. HDX erhält Gruppen- und Feldfilter. GDHO wird als vollständige CSV-Datei heruntergeladen; die App wählt daraus das Land aus.",
          "Vercel Web Analytics übermittelt aggregierte Besuchs-, Seiten- und Länderstatistiken über unsere Domain, ohne Cookies. Es verwendet einen temporären Anfrage-Hash und eine Sitzung von bis zu 24 Stunden. Koordinaten und Suchtext erhält es nicht. Vercel hostet auch die Website.",
          "Der eingegebene Ort wird im Anfragekörper an unseren Server gesendet und kann in Hosting-Protokollen erscheinen.",
          "Die IP-Adresse bleibt kurz im Arbeitsspeicher des Servers, ausschließlich zur Begrenzung von Chat-Anfragen; sie wird nicht in der Datenbank gespeichert. Hosting-Protokolle sind davon getrennt.",
          "Hosting und Datenbank: Die Serverfunktionen der Website laufen in Dublin, Irland (Vercel-Region dub1); die Hauptdatenbank von Supabase befindet sich in Irland (eu-west-1). Anfragen laufen außerdem über das globale Netzwerk des Hosting-Anbieters. Der Anbieter führt übliche technische Anfrageprotokolle, etwa IP-Adresse, Zeit und Anfrage-URL.",
          "Manche Katalogabfragen für Organisationen in der Nähe senden einen Länderfilter an Supabase (je nach Abfrage den Ländernamen oder Ländercode). Suchkoordinaten und Suchradius werden nicht an Supabase gesendet; die App filtert Entfernungen nach dem Abruf der Katalogeinträge."
        ]
      },
      {
        "title": "Gespeicherte Daten",
        "items": [
          "Bewertungen und Organisationen, die vor der Entfernung der Formulare eingereicht wurden, können in der Datenbank verbleiben.",
          "Hilfezähler: Wenn Sie auf Anrufen oder Route klicken, speichern wir nur die Organisations-ID, die Aktion und den Zeitpunkt. Wir speichern nichts, was Sie direkt identifiziert; der Hosting-Anbieter führt technische Protokolle separat."
        ]
      },
      {
        "title": "Auf Ihrem Gerät",
        "items": [
          "localStorage: Sprache, Lite-Modus, gerundetes Suchgebiet und Organisationsergebnisse (etwa 0,02 Grad, für ungefähr 30 Minuten). sessionStorage: Chat-Hinweis, aktuelle Suchergebnisse (etwa 5 Minuten) und das für einen gesuchten Ort ermittelte Land. Der Service Worker speichert außerdem Website-Dateien für Offline-Nutzung. Das Design folgt automatisch dem Gerät und wird nicht als Auswahl gespeichert.",
          "Ein Anmelde-Cookie gibt es nur für Website-Administratoren."
        ]
      },
      {
        "title": "Fragen",
        "paragraphs": [
          "Nutzen Sie die Kontaktlinks am Ende der Seite."
        ]
      }
    ],
    "restrictedRegionNote": "Für Besucher in Regionen, in denen der KI-Assistent nicht verfügbar ist, werden Suchkoordinaten vor dem Senden an Kartendienste auf etwa 1 km gerundet; Fußgängerrouten sind nicht verfügbar."
  },
  "zh": {
    "badge": "隐私",
    "title": "隐私",
    "subtitle": "Help Nearby 收集什么、向其他服务发送什么、保存什么。",
    "updated": "最后更新：2026年12月1日",
    "sections": [
      {
        "title": "简而言之",
        "items": [
          "无需账户、登录或广告。",
          "访客没有跟踪 Cookie。登录 Cookie 仅供管理员使用。",
          "位置仅用于查找附近的帮助，不会存入我们的数据库。"
        ]
      },
      {
        "title": "您的位置",
        "paragraphs": [
          "如果您允许，浏览器会在请求正文中（而非网址中）向我们的服务器发送位置，以查找附近组织、确定国家，并在您请求时显示步行路线。",
          "浏览器缓存会保存约 30 分钟的四舍五入搜索区域（约 0.02 度）和组织搜索结果。缓存不保存精确位置；您可在浏览器设置中清除。",
          "如果您拒绝，网站会使用默认位置或您搜索的地点。"
        ]
      },
      {
        "title": "其他服务会收到什么",
        "items": [
          "OpenStreetMap 地图瓦片（tile.openstreetmap.org）：浏览器直接加载瓦片，因此该服务会收到您的 IP、浏览器信息和所查看的瓦片，从而大致推断屏幕显示区域。",
          "Nominatim：正向搜索时，我们的服务器发送输入的地点文字；反向地理编码时发送精确坐标（对于 AI 助手不可用地区的访客，坐标会先四舍五入到约 1 公里）。受限的备用搜索还会发送根据搜索区域生成的 viewbox。请求由我们的服务器发出。",
          "Photon：我们的服务器发送输入的地点文字、请求的语言和结果数量上限。请求由我们的服务器发出。",
          "Overpass API（OpenStreetMap 镜像）：服务器发送搜索区域中心和半径，以查找附近组织。",
          "OSRM 路线服务：请求步行路线时，服务器发送起点和终点。",
          "ReliefWeb 会收到国家筛选条件和请求元数据。HDX 会收到组和字段筛选条件。GDHO 会下载完整 CSV 文件，应用再从中选择国家。",
          "Vercel Web Analytics 通过我们自己的域名发送汇总的访问、页面和国家统计数据，不使用 Cookie。它使用临时请求哈希和最长 24 小时的会话。它不会收到坐标或搜索文字。Vercel 也托管本网站。",
          "您输入的地点会在请求正文中发送到我们的服务器，可能出现在托管日志中。",
          "IP 地址会在服务器内存中短暂保留，仅用于限制聊天请求频率；不会写入数据库。托管日志另行处理。",
          "托管与数据库：网站的服务器函数运行在爱尔兰都柏林（Vercel 区域 dub1），Supabase 主数据库位于爱尔兰（eu-west-1）。请求还会经过托管服务商的全球网络。服务商会保存标准技术请求日志，例如 IP 地址、时间和请求 URL。",
          "部分附近组织目录查询会向 Supabase 发送国家筛选条件（根据查询发送国家名称或国家代码）。搜索坐标和半径不会发送到 Supabase；应用在收到目录记录后按距离筛选。"
        ]
      },
      {
        "title": "保存的数据",
        "items": [
          "表单移除前提交的评价和机构信息可能仍保存在数据库中。",
          "帮助计数：点击“呼叫”或“路线”时，我们只保存组织 ID、操作和时间。我们不会存储可直接识别您身份的信息；托管服务商会另外保留技术日志。"
        ]
      },
      {
        "title": "在您的设备上",
        "items": [
          "localStorage：语言、轻量模式、四舍五入的搜索区域和组织结果（约 0.02 度，保存约 30 分钟）。sessionStorage：聊天提示、近期搜索结果（约 5 分钟）以及搜索地点识别出的国家。Service worker 也会缓存网站文件以便离线加载。主题会自动跟随设备设置，不会保存为用户选择。",
          "登录 Cookie 仅供网站管理员使用。"
        ]
      },
      {
        "title": "问题",
        "paragraphs": [
          "请使用页面底部的联系链接。"
        ]
      }
    ],
    "restrictedRegionNote": "对于 AI 助手不可用地区的访客，搜索坐标在发送给地图服务前会四舍五入到约 1 公里；步行路线不可用。"
  },
  "ar": {
    "badge": "الخصوصية",
    "title": "الخصوصية",
    "subtitle": "ما الذي يجمعه Help Nearby، وما الذي يرسله إلى خدمات أخرى، وما الذي يحتفظ به.",
    "updated": "آخر تحديث: 1 ديسمبر 2026",
    "sections": [
      {
        "title": "باختصار",
        "items": [
          "لا توجد حسابات أو عمليات تسجيل دخول أو إعلانات.",
          "لا تُستخدم ملفات تعريف ارتباط للتتبع للزوار. ملف تسجيل الدخول مخصص للمشرفين فقط.",
          "يُستخدم الموقع للعثور على المساعدة القريبة ولا يُحفظ في قاعدة بياناتنا."
        ]
      },
      {
        "title": "موقعك",
        "paragraphs": [
          "إذا سمحت بذلك، يرسل المتصفح موقعك إلى خادمنا في متن الطلب وليس في عنوان الويب، للعثور على مؤسسات قريبة وتحديد البلد وعرض مسار للمشي عند طلبه.",
          "يحتفظ مخزن المتصفح لمدة نحو 30 دقيقة بمنطقة بحث مقربة (نحو 0.02 درجة) ونتائج المؤسسات. لا يحفظ موقعك الدقيق، ويمكنك مسحه من إعدادات المتصفح.",
          "إذا رفضت، يستخدم الموقع موقعاً افتراضياً أو المكان الذي تبحث عنه."
        ]
      },
      {
        "title": "ما تستلمه الخدمات الأخرى",
        "items": [
          "بلاطات خرائط OpenStreetMap (tile.openstreetmap.org): يحملها المتصفح مباشرة، ولذلك تتلقى الخدمة عنوان IP ومعلومات المتصفح والبلاطات التي تشاهدها، ما يكشف تقريباً المنطقة المعروضة.",
          "Nominatim: يرسل خادمنا نص المكان للبحث الأمامي، ويرسل الإحداثيات الدقيقة عند الترميز الجغرافي العكسي (وتُقرب إلى نحو كيلومتر واحد لزوار المناطق التي لا يتوفر فيها المساعد الذكي). ويتضمن البحث الاحتياطي المحدود أيضاً viewbox مبنياً على منطقة البحث. تصدر الطلبات من خادمنا.",
          "Photon: يرسل خادمنا نص المكان واللغة المطلوبة والحد الأقصى للنتائج. يصدر الطلب من خادمنا.",
          "Overpass API (مرايا OpenStreetMap): يرسل الخادم مركز منطقة البحث ونطاقها للعثور على المؤسسات القريبة.",
          "خدمات التوجيه OSRM: عند طلب مسار للمشي، يرسل خادمنا نقطة البداية والوجهة.",
          "تتلقى ReliefWeb مرشح البلد وبيانات وصفية للطلب. وتتلقى HDX مرشحات المجموعة والحقول. يُنزّل GDHO كملف CSV كامل، ثم يختار التطبيق البلد منه.",
          "يرسل Vercel Web Analytics إحصاءات مجمعة للزيارات والصفحات والبلدان عبر نطاقنا، دون ملفات تعريف ارتباط. ويستخدم تجزئة مؤقتة للطلب وجلسة قد تصل إلى 24 ساعة. لا يتلقى الإحداثيات أو نص البحث. كما تستضيف Vercel الموقع.",
          "يُرسل المكان الذي تكتبه إلى خادمنا في متن الطلب وقد يظهر في سجلات الاستضافة.",
          "يُحتفظ بعنوان IP فترة قصيرة في ذاكرة الخادم فقط لتحديد معدل طلبات الدردشة؛ ولا يُحفظ في قاعدة البيانات. سجلات الاستضافة منفصلة.",
          "الاستضافة وقاعدة البيانات: تعمل وظائف خادم الموقع في دبلن، أيرلندا (منطقة Vercel ‏dub1)، وتقع قاعدة بيانات Supabase الرئيسية في أيرلندا (eu-west-1). تمر الطلبات أيضاً عبر الشبكة العالمية لمزوّد الاستضافة. ويحتفظ المزوّد بسجلات تقنية قياسية للطلبات، مثل عنوان IP والوقت وعنوان URL.",
          "ترسل بعض استعلامات دليل المؤسسات القريبة إلى Supabase مرشحاً للبلد (اسم البلد أو رمزه بحسب الاستعلام). لا تُرسل إحداثيات البحث ونطاقه إلى Supabase؛ ويُصفّي التطبيق المسافة بعد استلام سجلات الدليل."
        ]
      },
      {
        "title": "البيانات المحفوظة",
        "items": [
          "قد تبقى المراجعات وبيانات المنظمات المرسلة قبل إزالة النماذج محفوظة في قاعدة البيانات.",
          "عداد المساعدة: عند الضغط على «اتصال» أو «الاتجاهات»، نخزن معرّف المؤسسة والإجراء والوقت فقط. لا نخزن أي بيانات تحدد هويتك مباشرةً؛ ويحتفظ مزود الاستضافة بسجلات تقنية بشكل منفصل."
        ]
      },
      {
        "title": "على جهازك",
        "items": [
          "localStorage: اللغة والوضع الخفيف ومنطقة البحث المقربة ونتائج المؤسسات (نحو 0.02 درجة لمدة 30 دقيقة تقريباً). sessionStorage: إشعار الدردشة ونتائج البحث الحديثة (نحو 5 دقائق) والبلد المحدد للمكان الذي بحثت عنه. كما يخزن service worker ملفات الموقع للاستخدام دون اتصال. يتبع المظهر إعدادات الجهاز تلقائياً ولا يُحفظ كاختيار.",
          "ملف تسجيل الدخول مخصص لمشرفي الموقع فقط."
        ]
      },
      {
        "title": "أسئلة",
        "paragraphs": [
          "استخدم روابط التواصل في أسفل الصفحة."
        ]
      }
    ],
    "restrictedRegionNote": "للزوار في المناطق التي لا يتوفر فيها المساعد الذكي، تُقرب إحداثيات البحث إلى نحو كيلومتر واحد قبل إرسالها إلى خدمات الخرائط، ولا تتوفر مسارات المشي."
  }
};
