// Демо-данные TravelMate. Цены примерные, на одного человека; жильё — за номер в сутки.
// Категории мест: museum, sight, walk, nature, fun, food, night

window.CATEGORIES = {
  museum: { name: 'Музей', many: 'Музеи', icon: '🏛️' },
  sight: { name: 'Достопримечательность', many: 'Достопримечательности', icon: '⛪' },
  walk: { name: 'Прогулка', many: 'Прогулки', icon: '🚶' },
  nature: { name: 'Природа', many: 'Природа', icon: '🌿' },
  fun: { name: 'Развлечения', many: 'Развлечения', icon: '🎡' },
  food: { name: 'Еда', many: 'Еда', icon: '🍽️' },
  night: { name: 'Вечер', many: 'Вечером', icon: '🌙' },
};

// Интересы в форме подбора → какие категории они поднимают
window.INTERESTS = [
  { id: 'museum', name: 'Музеи', cats: ['museum'] },
  { id: 'arch', name: 'Архитектура', cats: ['sight'] },
  { id: 'walk', name: 'Прогулки', cats: ['walk'] },
  { id: 'nature', name: 'Природа', cats: ['nature'] },
  { id: 'food', name: 'Гастро', cats: ['food'] },
  { id: 'fun', name: 'Движ и вечер', cats: ['fun', 'night'] },
];

window.CITIES = [
  {
    id: 'spb', name: 'Санкт-Петербург', short: 'Петербург', photo: 'city_spb',
    from: 'из Москвы', center: [59.9375, 30.3086], zoom: 12,
    tagline: 'Музеи, мосты и белые ночи',
    transport: [
      { id: 'spb_t1', name: 'Поезд, плацкарт', note: 'туда и обратно, 8 ч в пути', price: 3800 },
      { id: 'spb_t2', name: 'Сапсан', note: 'туда и обратно, 4 ч в пути', price: 7600 },
      { id: 'spb_t3', name: 'Самолёт', note: 'туда и обратно, 1,5 ч в пути', price: 9400 },
    ],
    stay: [
      { id: 'spb_s1', name: 'Хостел у Невского', note: 'кровать в комнате на 4', price: 1400 },
      { id: 'spb_s2', name: 'Отель 3★ в центре', note: 'двухместный номер', price: 5600 },
      { id: 'spb_s3', name: 'Апартаменты с видом на канал', note: 'до 4 гостей', price: 9800 },
    ],
    places: [
      { id: 'spb_hermitage', name: 'Эрмитаж', cat: 'museum', price: 500, dur: 3, photo: 'spb_hermitage', ll: [59.9398, 30.3146], desc: 'Зимний дворец и одна из главных коллекций мира. Билет удобнее купить онлайн.' },
      { id: 'spb_rusmuseum', name: 'Русский музей', cat: 'museum', price: 500, dur: 2, photo: 'spb_rusmuseum', ll: [59.9386, 30.3323], desc: 'Айвазовский, Репин, Малевич — русское искусство от икон до авангарда.' },
      { id: 'spb_isaac', name: 'Исаакиевский собор', cat: 'sight', price: 600, dur: 1.5, photo: 'spb_isaac', ll: [59.9341, 30.3061], desc: 'Собор и колоннада, с которой виден весь исторический центр.' },
      { id: 'spb_spas', name: 'Спас на Крови', cat: 'sight', price: 400, dur: 1, photo: 'spb_spas', ll: [59.9400, 30.3288], desc: 'Храм с мозаиками внутри, рядом Михайловский сад.' },
      { id: 'spb_kazansky', name: 'Казанский собор', cat: 'sight', price: 0, dur: 0.7, photo: 'spb_kazansky', ll: [59.9342, 30.3245], desc: 'Колоннада на Невском, вход свободный.' },
      { id: 'spb_palace_sq', name: 'Дворцовая площадь', cat: 'walk', price: 0, dur: 0.7, photo: 'spb_palace_sq', ll: [59.9390, 30.3158], desc: 'Александровская колонна, арка Главного штаба и Зимний дворец.' },
      { id: 'spb_nevsky', name: 'Прогулка по Невскому', cat: 'walk', price: 0, dur: 2, photo: 'spb_nevsky', ll: [59.9343, 30.3351], desc: 'От Адмиралтейства до Аничкова моста — главная улица города.' },
      { id: 'spb_petropavl', name: 'Петропавловская крепость', cat: 'sight', price: 0, dur: 2, photo: 'spb_petropavl', ll: [59.9500, 30.3167], desc: 'С неё начался город. Территория открыта, пляж у стен.' },
      { id: 'spb_newholland', name: 'Новая Голландия', cat: 'walk', price: 0, dur: 1.5, photo: 'spb_newholland', ll: [59.9290, 30.2890], desc: 'Остров-парк с газонами, кафе и выставками.' },
      { id: 'spb_peterhof', name: 'Петергоф', cat: 'nature', price: 1500, dur: 5, long: true, photo: 'spb_peterhof', ll: [59.8846, 29.9087], desc: 'Фонтаны Большого каскада и Нижний парк. На метеоре от Эрмитажа.' },
      { id: 'spb_fontanka', name: 'Кораблик по рекам и каналам', cat: 'fun', price: 1200, dur: 1, photo: 'spb_fontanka', ll: [59.9334, 30.3431], desc: 'Час по Фонтанке, Мойке и Неве — город с воды.' },
      { id: 'spb_bridge', name: 'Развод Дворцового моста', cat: 'night', price: 0, dur: 1, at: '01:10', photo: 'spb_bridge', ll: [59.9413, 30.3086], desc: 'Мост поднимается в 1:10. Лучшее место — Дворцовая набережная.' },
      { id: 'spb_f1', name: 'Пышечная на Большой Конюшенной', cat: 'food', price: 350, dur: 0.7, ll: [59.9372, 30.3236], desc: 'Пышки в сахарной пудре и кофе с молоком из бака.' },
      { id: 'spb_f2', name: 'Столовая у Невского', cat: 'food', price: 550, dur: 0.7, ll: [59.9330, 30.3480], desc: 'Суп, второе и компот — недорого и сытно.' },
      { id: 'spb_f3', name: 'Бистро на Рубинштейна', cat: 'food', price: 1500, dur: 1.5, ll: [59.9293, 30.3449], desc: 'Улица баров и ресторанов, здесь ужинает весь центр.' },
      { id: 'spb_f4', name: 'Ужин с видом на Неву', cat: 'food', price: 2800, dur: 2, ll: [59.9445, 30.3330], desc: 'Ресторан на крыше с видом на Петропавловку.' },
    ],
    checklist: ['Зонт — погода меняется за час', 'Посмотреть график разводки мостов'],
  },
  {
    id: 'msk', name: 'Москва', short: 'Москва', photo: 'city_msk',
    from: 'из Санкт-Петербурга', center: [55.7520, 37.6100], zoom: 11,
    tagline: 'Кремль, парки и смотровые',
    transport: [
      { id: 'msk_t1', name: 'Поезд, купе', note: 'туда и обратно, ночью', price: 4200 },
      { id: 'msk_t2', name: 'Сапсан', note: 'туда и обратно, 4 ч в пути', price: 8200 },
      { id: 'msk_t3', name: 'Самолёт', note: 'туда и обратно, 1,5 ч в пути', price: 8900 },
    ],
    stay: [
      { id: 'msk_s1', name: 'Хостел на Китай-городе', note: 'кровать в комнате на 6', price: 1600 },
      { id: 'msk_s2', name: 'Отель 3★ у метро', note: 'двухместный номер', price: 6400 },
      { id: 'msk_s3', name: 'Апартаменты в центре', note: 'до 4 гостей', price: 11500 },
    ],
    places: [
      { id: 'msk_red', name: 'Красная площадь', cat: 'sight', price: 0, dur: 1, photo: 'msk_red', ll: [55.7539, 37.6208], desc: 'Собор Василия Блаженного, ГУМ и стены Кремля.' },
      { id: 'msk_tretyakov', name: 'Третьяковская галерея', cat: 'museum', price: 700, dur: 3, photo: 'msk_tretyakov', ll: [55.7414, 37.6208], desc: 'Главный музей русской живописи в Лаврушинском переулке.' },
      { id: 'msk_zaryadye', name: 'Парк «Зарядье»', cat: 'walk', price: 0, dur: 1.5, photo: 'msk_zaryadye', ll: [55.7510, 37.6290], desc: 'Парящий мост над Москвой-рекой и вид на Кремль.' },
      { id: 'msk_vdnh', name: 'ВДНХ', cat: 'walk', price: 0, dur: 3, photo: 'msk_vdnh', ll: [55.8263, 37.6377], desc: 'Павильоны, фонтан «Дружба народов» и «Москвариум».' },
      { id: 'msk_city', name: 'Смотровая в «Москва-Сити»', cat: 'fun', price: 1500, dur: 1.5, photo: 'msk_city', ll: [55.7496, 37.5376], desc: 'Город с 89-го этажа — лучше всего на закате.' },
      { id: 'msk_gorky', name: 'Парк Горького', cat: 'nature', price: 0, dur: 2, photo: 'msk_gorky', ll: [55.7298, 37.6011], desc: 'Набережная, Нескучный сад и прокат самокатов.' },
      { id: 'msk_f1', name: 'Фудмолл «Депо»', cat: 'food', price: 1100, dur: 1, ll: [55.7787, 37.5869], desc: 'Десятки корнеров под одной крышей — каждый выберет своё.' },
      { id: 'msk_f2', name: 'Гастроном у Красной площади', cat: 'food', price: 900, dur: 1, ll: [55.7547, 37.6215], desc: 'Пломбир, пирожки и обед в историческом интерьере.' },
      { id: 'msk_f3', name: 'Ужин на Патриарших', cat: 'food', price: 2500, dur: 2, ll: [55.7636, 37.5916], desc: 'Модные рестораны вокруг пруда.' },
      { id: 'msk_n1', name: 'Вечерняя прогулка по Никольской', cat: 'night', price: 0, dur: 1, ll: [55.7570, 37.6230], desc: 'Улица в огнях — самая нарядная в центре.' },
    ],
    checklist: ['Тройка или карта для метро', 'Удобная обувь — много ходьбы'],
  },
  {
    id: 'kzn', name: 'Казань', short: 'Казань', photo: 'city_kzn',
    from: 'из Москвы', center: [55.7930, 49.1100], zoom: 12,
    tagline: 'Кремль, эчпочмак и Волга',
    transport: [
      { id: 'kzn_t1', name: 'Поезд, плацкарт', note: 'туда и обратно, 12 ч в пути', price: 3600 },
      { id: 'kzn_t2', name: 'Поезд, купе', note: 'туда и обратно, ночью', price: 7200 },
      { id: 'kzn_t3', name: 'Самолёт', note: 'туда и обратно, 1,5 ч в пути', price: 8400 },
    ],
    stay: [
      { id: 'kzn_s1', name: 'Хостел на Баумана', note: 'кровать в комнате на 4', price: 1100 },
      { id: 'kzn_s2', name: 'Отель 3★ у Кремля', note: 'двухместный номер', price: 4300 },
      { id: 'kzn_s3', name: 'Апартаменты с видом на Кремль', note: 'до 4 гостей', price: 7900 },
    ],
    places: [
      { id: 'kzn_kremlin', name: 'Казанский кремль', cat: 'sight', price: 0, dur: 2, photo: 'kzn_kremlin', ll: [55.7988, 49.1052], desc: 'Белые стены, башня Сююмбике и вид на Казанку.' },
      { id: 'kzn_kulsharif', name: 'Мечеть Кул-Шариф', cat: 'sight', price: 0, dur: 0.7, photo: 'kzn_kulsharif', ll: [55.7983, 49.1049], desc: 'Главный символ города внутри Кремля.' },
      { id: 'kzn_bauman', name: 'Улица Баумана', cat: 'walk', price: 0, dur: 1.5, photo: 'kzn_bauman', ll: [55.7887, 49.1221], desc: 'Пешеходная улица с колокольней и кафе.' },
      { id: 'kzn_temple', name: 'Храм всех религий', cat: 'sight', price: 0, dur: 1, photo: 'kzn_temple', ll: [55.8018, 48.9746], desc: 'Купола шестнадцати религий в одном здании.' },
      { id: 'kzn_millennium', name: 'Кремлёвская набережная', cat: 'walk', price: 0, dur: 1, photo: 'kzn_millennium', ll: [55.8085, 49.1160], desc: 'Променад вдоль Казанки с видом на мост Миллениум.' },
      { id: 'kzn_sviyazhsk', name: 'Остров-град Свияжск', cat: 'nature', price: 1200, dur: 5, long: true, photo: 'kzn_sviyazhsk', ll: [55.7700, 48.6600], desc: 'Монастыри на острове, туда — на теплоходе.' },
      { id: 'kzn_f1', name: 'Эчпочмак и чак-чак в чайной', cat: 'food', price: 450, dur: 0.7, ll: [55.7900, 49.1190], desc: 'Татарская выпечка и чай с травами.' },
      { id: 'kzn_f2', name: 'Дом чая', cat: 'food', price: 600, dur: 1, ll: [55.7905, 49.1170], desc: 'Классическая столовая татарской кухни.' },
      { id: 'kzn_f3', name: 'Ужин татарской кухни', cat: 'food', price: 1600, dur: 1.5, ll: [55.7870, 49.1230], desc: 'Губадия, бэлеш и азу в ресторане на Баумана.' },
      { id: 'kzn_n1', name: 'Кремль в вечерней подсветке', cat: 'night', price: 0, dur: 1, ll: [55.7960, 49.1080], desc: 'Лучший вид — с противоположного берега Казанки.' },
    ],
    checklist: ['Платок для посещения мечети', 'Билет на теплоход до Свияжска'],
  },
  {
    id: 'kgd', name: 'Калининград', short: 'Калининград', photo: 'city_kgd',
    from: 'из Москвы', center: [54.7104, 20.5100], zoom: 12,
    tagline: 'Балтика, коса и готика',
    transport: [
      { id: 'kgd_t1', name: 'Самолёт без багажа', note: 'туда и обратно, 2 ч в пути', price: 9800 },
      { id: 'kgd_t2', name: 'Самолёт с багажом', note: 'туда и обратно, 2 ч в пути', price: 12600 },
      { id: 'kgd_t3', name: 'Самолёт, гибкий тариф', note: 'можно поменять даты', price: 17500 },
    ],
    stay: [
      { id: 'kgd_s1', name: 'Хостел в центре', note: 'кровать в комнате на 4', price: 1300 },
      { id: 'kgd_s2', name: 'Отель 3★ у острова Канта', note: 'двухместный номер', price: 4800 },
      { id: 'kgd_s3', name: 'Апартаменты у моря в Светлогорске', note: 'до 4 гостей', price: 8600 },
    ],
    places: [
      { id: 'kgd_cathedral', name: 'Кафедральный собор', cat: 'sight', price: 450, dur: 1.5, photo: 'kgd_cathedral', ll: [54.7062, 20.5112], desc: 'Готика XIV века на острове Канта, органные концерты.' },
      { id: 'kgd_fish', name: 'Рыбная деревня', cat: 'walk', price: 0, dur: 1, photo: 'kgd_fish', ll: [54.7071, 20.5180], desc: 'Фахверковая набережная Преголи и маяк-смотровая.' },
      { id: 'kgd_ocean', name: 'Музей Мирового океана', cat: 'museum', price: 600, dur: 2.5, photo: 'kgd_ocean', ll: [54.7065, 20.4973], desc: 'Корабли у причала и подводная лодка, в которую можно зайти.' },
      { id: 'kgd_curonian', name: 'Куршская коса', cat: 'nature', price: 400, dur: 6, long: true, photo: 'kgd_curonian', ll: [55.1786, 20.8606], desc: 'Дюны, «Танцующий лес» и море с двух сторон.' },
      { id: 'kgd_zeleno', name: 'Зеленоградск', cat: 'walk', price: 0, dur: 3, photo: 'kgd_zeleno', ll: [54.9594, 20.4752], desc: 'Курортный городок, променад и коты на каждом углу.' },
      { id: 'kgd_svetlo', name: 'Светлогорск', cat: 'nature', price: 0, dur: 4, photo: 'kgd_svetlo', ll: [54.9433, 20.1514], desc: 'Сосны на обрыве и терренкур над морем.' },
      { id: 'kgd_f1', name: 'Кофе с марципаном', cat: 'food', price: 400, dur: 0.7, ll: [54.7130, 20.5100], desc: 'Местный десерт ещё с кёнигсбергских времён.' },
      { id: 'kgd_f2', name: 'Копчёная рыба на набережной', cat: 'food', price: 900, dur: 1, ll: [54.7075, 20.5170], desc: 'Угорь, салака и балтийская килька.' },
      { id: 'kgd_f3', name: 'Ужин у Преголи', cat: 'food', price: 2000, dur: 1.5, ll: [54.7068, 20.5195], desc: 'Ресторан с террасой в Рыбной деревне.' },
      { id: 'kgd_n1', name: 'Закат на променаде', cat: 'night', price: 0, dur: 1, ll: [54.9605, 20.4790], desc: 'Солнце садится прямо в море.' },
    ],
    checklist: ['Ветровка — у моря дует', 'Проверить расписание электричек к морю'],
  },
  {
    id: 'sochi', name: 'Сочи', short: 'Сочи', photo: 'city_sochi',
    from: 'из Москвы', center: [43.5900, 39.7300], zoom: 10,
    tagline: 'Море утром, горы днём',
    transport: [
      { id: 'sochi_t1', name: 'Поезд, плацкарт', note: 'туда и обратно, сутки в пути', price: 6800 },
      { id: 'sochi_t2', name: 'Поезд, купе', note: 'туда и обратно, сутки в пути', price: 12500 },
      { id: 'sochi_t3', name: 'Самолёт', note: 'туда и обратно, 2,5 ч в пути', price: 11900 },
    ],
    stay: [
      { id: 'sochi_s1', name: 'Гостевой дом у моря', note: 'двухместная комната', price: 1500 },
      { id: 'sochi_s2', name: 'Отель 3★ на набережной', note: 'двухместный номер', price: 6200 },
      { id: 'sochi_s3', name: 'Отель в горах Розы Хутор', note: 'номер с видом', price: 12800 },
    ],
    places: [
      { id: 'sochi_rosa', name: 'Роза Хутор и канатка', cat: 'nature', price: 2500, dur: 5, long: true, photo: 'sochi_rosa', ll: [43.6720, 40.2970], desc: 'Подъём на 2 320 метров, тропы и смотровые.' },
      { id: 'sochi_polyana', name: 'Красная Поляна', cat: 'nature', price: 0, dur: 3, photo: 'sochi_polyana', ll: [43.6800, 40.2050], desc: 'Горный посёлок, река Мзымта и чистый воздух.' },
      { id: 'sochi_olymp', name: 'Олимпийский парк', cat: 'walk', price: 0, dur: 2, photo: 'sochi_olymp', ll: [43.4026, 39.9560], desc: 'Стадионы, поющий фонтан и велодорожки.' },
      { id: 'sochi_dendro', name: 'Дендрарий', cat: 'nature', price: 600, dur: 2, photo: 'sochi_dendro', ll: [43.5728, 39.7420], desc: 'Пальмы, бамбук и канатная дорога в верхний парк.' },
      { id: 'sochi_port', name: 'Морской вокзал и набережная', cat: 'walk', price: 0, dur: 1.5, photo: 'sochi_port', ll: [43.5786, 39.7201], desc: 'Шпиль вокзала, яхты и прогулка вдоль моря.' },
      { id: 'sochi_f1', name: 'Кофе и чурчхела на рынке', cat: 'food', price: 400, dur: 0.7, ll: [43.5915, 39.7270], desc: 'Центральный рынок — фрукты, специи, сладости.' },
      { id: 'sochi_f2', name: 'Хачапури у моря', cat: 'food', price: 900, dur: 1, ll: [43.5800, 39.7230], desc: 'Аджарский хачапури и лимонады.' },
      { id: 'sochi_f3', name: 'Рыбный ужин на набережной', cat: 'food', price: 2400, dur: 1.5, ll: [43.5770, 39.7210], desc: 'Черноморская барабулька и вид на закат.' },
      { id: 'sochi_n1', name: 'Поющий фонтан', cat: 'night', price: 0, dur: 1, ll: [43.4040, 39.9510], desc: 'Шоу света и музыки каждый вечер.' },
    ],
    checklist: ['Купальник и крем SPF', 'Удобная обувь для горных троп'],
  },
  {
    id: 'nn', name: 'Нижний Новгород', short: 'Нижний', photo: 'city_nn',
    from: 'из Москвы', center: [56.3270, 44.0000], zoom: 13,
    tagline: 'Стрелка, кремль и канатка над Волгой',
    transport: [
      { id: 'nn_t1', name: 'Ласточка', note: 'туда и обратно, 4 ч в пути', price: 3600 },
      { id: 'nn_t2', name: 'Сапсан', note: 'туда и обратно, 3,5 ч в пути', price: 6200 },
      { id: 'nn_t3', name: 'Поезд, СВ', note: 'туда и обратно, ночью', price: 9800 },
    ],
    stay: [
      { id: 'nn_s1', name: 'Хостел на Рождественской', note: 'кровать в комнате на 4', price: 1000 },
      { id: 'nn_s2', name: 'Отель 3★ на Покровке', note: 'двухместный номер', price: 3800 },
      { id: 'nn_s3', name: 'Апартаменты с видом на Волгу', note: 'до 4 гостей', price: 6900 },
    ],
    places: [
      { id: 'nn_kremlin', name: 'Нижегородский кремль', cat: 'sight', price: 0, dur: 1.5, photo: 'nn_kremlin', ll: [56.3282, 44.0035], desc: 'Красные стены на холме над слиянием рек.' },
      { id: 'nn_chkalov', name: 'Чкаловская лестница', cat: 'walk', price: 0, dur: 0.7, photo: 'nn_chkalov', ll: [56.3305, 44.0072], desc: 'Восьмёрка из 560 ступеней от кремля к Волге.' },
      { id: 'nn_pokrovka', name: 'Большая Покровская', cat: 'walk', price: 0, dur: 1.5, photo: 'nn_pokrovka', ll: [56.3230, 44.0010], desc: 'Главная пешеходная улица с особняками и музыкантами.' },
      { id: 'nn_cable', name: 'Канатная дорога через Волгу', cat: 'fun', price: 300, dur: 1, photo: 'nn_cable', ll: [56.3262, 44.0290], desc: 'Почти 4 км над рекой до Бора и обратно.' },
      { id: 'nn_strelka', name: 'Стрелка на закате', cat: 'nature', price: 0, dur: 1, photo: 'nn_strelka', ll: [56.3341, 43.9780], desc: 'Место, где Ока впадает в Волгу.' },
      { id: 'nn_rozhd', name: 'Рождественская улица', cat: 'night', price: 0, dur: 1.5, photo: 'nn_rozhd', ll: [56.3292, 43.9960], desc: 'Купеческие дома, бары и вечерняя подсветка.' },
      { id: 'nn_f1', name: 'Пряники и сбитень', cat: 'food', price: 350, dur: 0.7, ll: [56.3255, 44.0020], desc: 'Городецкие пряники в лавке на Покровке.' },
      { id: 'nn_f2', name: 'Бистро на Покровке', cat: 'food', price: 700, dur: 1, ll: [56.3200, 44.0000], desc: 'Быстрый и вкусный обед в центре.' },
      { id: 'nn_f3', name: 'Ужин с видом на Волгу', cat: 'food', price: 2200, dur: 1.5, ll: [56.3298, 44.0105], desc: 'Терраса на Верхне-Волжской набережной.' },
    ],
    checklist: ['Удобная обувь — лестницы и холмы', 'Пауэрбанк для фото на Стрелке'],
  },
];

// Готовые планы на главной
window.READY_PLANS = [
  { id: 'rp1', city: 'spb', days: 3, tier: 'opt', interests: ['museum', 'walk'], title: 'Петербург за выходные', note: 'Эрмитаж, кораблик и разводные мосты', photo: 'spb_bridge' },
  { id: 'rp2', city: 'kzn', days: 2, tier: 'eco', interests: ['food', 'arch'], title: 'Казань: кремль и чак-чак', note: 'Гастро-уикенд без больших трат', photo: 'kzn_kulsharif' },
  { id: 'rp3', city: 'kgd', days: 4, tier: 'opt', interests: ['nature', 'walk'], title: 'Калининград и Балтика', note: 'Куршская коса и два курорта', photo: 'kgd_curonian' },
  { id: 'rp4', city: 'nn', days: 2, tier: 'eco', interests: ['walk', 'fun'], title: 'Нижний на два дня', note: 'Канатка над Волгой и Стрелка', photo: 'nn_chkalov' },
];

window.TIERS = [
  { id: 'eco', name: 'Экономно', idx: 0, note: 'Главное за минимум денег' },
  { id: 'opt', name: 'Оптимально', idx: 1, note: 'Баланс цены и удобства' },
  { id: 'comfort', name: 'С комфортом', idx: 2, note: 'Быстрая дорога и хорошее жильё' },
];

// Программа лояльности
window.LEVELS = [
  { name: 'Новичок', min: 0, perk: 'Баллы за каждую сохранённую поездку' },
  { name: 'Путешественник', min: 300, perk: '+5% баллов за действия' },
  { name: 'Исследователь', min: 1000, perk: 'Ранний доступ к готовым планам' },
  { name: 'Легенда', min: 3000, perk: 'Персональный планировщик' },
];

window.EARN_RULES = [
  { id: 'firstSave', title: 'Сохраните первую поездку', amount: 100, once: true },
  { id: 'nextSave', title: 'Каждая следующая поездка', amount: 50 },
  { id: 'budgetFit', title: 'Уложитесь в свой бюджет', amount: 30, once: true },
  { id: 'checklist', title: 'Отметьте все дела в чек-листе', amount: 50 },
  { id: 'profile', title: 'Заполните профиль', amount: 50, once: true },
  { id: 'share', title: 'Поделитесь планом с другом', amount: 150, once: true },
  { id: 'invite', title: 'Пригласите друга в TravelMate', amount: 300, once: true },
];

window.REWARDS = [
  { id: 'rw1', title: 'Пышки и кофе в подарок', note: 'В партнёрских кафе Петербурга', cost: 100, icon: '☕' },
  { id: 'rw2', title: 'Аудиогид по городу', note: 'Любой город из каталога', cost: 150, icon: '🎧' },
  { id: 'rw3', title: 'Маршрут от местного гида', note: 'Персональный план на 1 день', cost: 300, icon: '🗺️' },
  { id: 'rw4', title: 'Скидка 500 ₽ на жильё', note: 'У отелей-партнёров', cost: 400, icon: '🏨' },
];
