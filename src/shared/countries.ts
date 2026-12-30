export interface CountryDef {
  code: string;
  name: string;
  names: string[];
  timeZone: string;
  city: string;
  phones: string[];
  currencies: string[];
  currencySymbols: string[];
  tlds: string[];
  cities: string[];
}

export const COUNTRIES: CountryDef[] = [
  { code: "IN", name: "India", names: ["india", "bharat", "भारत"], timeZone: "Asia/Kolkata", city: "Ahmedabad", phones: ["91"], currencies: ["INR"], currencySymbols: ["₹"], tlds: ["in"], cities: ["ahmedabad", "mumbai", "delhi", "bengaluru", "bangalore", "chennai", "kolkata", "hyderabad", "pune", "surat"] },
  { code: "US", name: "USA", names: ["united states", "united states of america", "usa", "u.s.a", "u.s.", "america"], timeZone: "America/New_York", city: "New York", phones: ["1"], currencies: ["USD"], currencySymbols: [], tlds: ["us"], cities: ["new york", "chicago", "los angeles", "houston", "miami", "san francisco", "seattle", "boston", "dallas", "atlanta"] },
  { code: "BR", name: "Brazil", names: ["brazil", "brasil", "brazilian"], timeZone: "America/Sao_Paulo", city: "São Paulo", phones: ["55"], currencies: ["BRL"], currencySymbols: ["R$"], tlds: ["br"], cities: ["são paulo", "sao paulo", "rio de janeiro", "brasília", "brasilia", "belo horizonte", "curitiba", "porto alegre"] },
  { code: "LK", name: "Sri Lanka", names: ["sri lanka", "ceylon", "ශ්‍රී ලංකා"], timeZone: "Asia/Colombo", city: "Colombo", phones: ["94"], currencies: ["LKR"], currencySymbols: [], tlds: ["lk"], cities: ["colombo", "kandy", "galle", "negombo"] },
  { code: "ZA", name: "South Africa", names: ["south africa", "suid-afrika", "rsa"], timeZone: "Africa/Johannesburg", city: "Johannesburg", phones: ["27"], currencies: ["ZAR"], currencySymbols: [], tlds: ["za"], cities: ["johannesburg", "cape town", "durban", "pretoria", "sandton"] },
  { code: "AE", name: "UAE", names: ["united arab emirates", "uae", "u.a.e", "emirates", "الإمارات"], timeZone: "Asia/Dubai", city: "Dubai", phones: ["971"], currencies: ["AED"], currencySymbols: [], tlds: ["ae"], cities: ["dubai", "abu dhabi", "sharjah", "ajman"] },
  { code: "SA", name: "Saudi Arabia", names: ["saudi arabia", "saudi", "ksa", "المملكة العربية السعودية", "السعودية"], timeZone: "Asia/Riyadh", city: "Riyadh", phones: ["966"], currencies: ["SAR"], currencySymbols: [], tlds: ["sa"], cities: ["riyadh", "jeddah", "dammam", "mecca", "makkah"] },
  { code: "GB", name: "United Kingdom", names: ["united kingdom", "great britain", "england", "scotland", "wales", "uk", "u.k."], timeZone: "Europe/London", city: "London", phones: ["44"], currencies: ["GBP"], currencySymbols: ["£"], tlds: ["uk"], cities: ["london", "manchester", "birmingham", "edinburgh", "glasgow"] },
  { code: "DE", name: "Germany", names: ["germany", "deutschland"], timeZone: "Europe/Berlin", city: "Frankfurt", phones: ["49"], currencies: ["EUR"], currencySymbols: [], tlds: ["de"], cities: ["berlin", "frankfurt", "munich", "münchen", "hamburg"] },
  { code: "FR", name: "France", names: ["france", "french republic"], timeZone: "Europe/Paris", city: "Paris", phones: ["33"], currencies: ["EUR"], currencySymbols: [], tlds: ["fr"], cities: ["paris", "lyon", "marseille"] },
  { code: "NL", name: "Netherlands", names: ["netherlands", "holland", "nederland"], timeZone: "Europe/Amsterdam", city: "Amsterdam", phones: ["31"], currencies: ["EUR"], currencySymbols: [], tlds: ["nl"], cities: ["amsterdam", "rotterdam", "the hague"] },
  { code: "IT", name: "Italy", names: ["italy", "italia"], timeZone: "Europe/Rome", city: "Rome", phones: ["39"], currencies: ["EUR"], currencySymbols: [], tlds: ["it"], cities: ["rome", "roma", "milan", "milano"] },
  { code: "ES", name: "Spain", names: ["spain", "españa", "espana"], timeZone: "Europe/Madrid", city: "Madrid", phones: ["34"], currencies: ["EUR"], currencySymbols: [], tlds: ["es"], cities: ["madrid", "barcelona", "valencia"] },
  { code: "PT", name: "Portugal", names: ["portugal"], timeZone: "Europe/Lisbon", city: "Lisbon", phones: ["351"], currencies: ["EUR"], currencySymbols: [], tlds: ["pt"], cities: ["lisbon", "lisboa", "porto"] },
  { code: "CH", name: "Switzerland", names: ["switzerland", "schweiz", "suisse", "svizzera"], timeZone: "Europe/Zurich", city: "Zurich", phones: ["41"], currencies: ["CHF"], currencySymbols: [], tlds: ["ch"], cities: ["zurich", "zürich", "geneva", "genève"] },
  { code: "SG", name: "Singapore", names: ["singapore"], timeZone: "Asia/Singapore", city: "Singapore", phones: ["65"], currencies: ["SGD"], currencySymbols: [], tlds: ["sg"], cities: ["singapore"] },
  { code: "CN", name: "China", names: ["china", "people's republic of china", "中国"], timeZone: "Asia/Shanghai", city: "Shanghai", phones: ["86"], currencies: ["CNY", "RMB"], currencySymbols: [], tlds: ["cn"], cities: ["shanghai", "beijing", "shenzhen", "guangzhou"] },
  { code: "JP", name: "Japan", names: ["japan", "nippon", "日本"], timeZone: "Asia/Tokyo", city: "Tokyo", phones: ["81"], currencies: ["JPY"], currencySymbols: ["¥"], tlds: ["jp"], cities: ["tokyo", "osaka", "yokohama"] },
  { code: "AU", name: "Australia", names: ["australia"], timeZone: "Australia/Sydney", city: "Sydney", phones: ["61"], currencies: ["AUD"], currencySymbols: [], tlds: ["au"], cities: ["sydney", "melbourne", "brisbane", "perth"] },
  { code: "CA", name: "Canada", names: ["canada"], timeZone: "America/Toronto", city: "Toronto", phones: ["1"], currencies: ["CAD"], currencySymbols: [], tlds: ["ca"], cities: ["toronto", "vancouver", "montreal", "ottawa"] },
  { code: "MX", name: "Mexico", names: ["mexico", "méxico"], timeZone: "America/Mexico_City", city: "Mexico City", phones: ["52"], currencies: ["MXN"], currencySymbols: [], tlds: ["mx"], cities: ["mexico city", "ciudad de méxico", "guadalajara", "monterrey"] },
  { code: "NG", name: "Nigeria", names: ["nigeria"], timeZone: "Africa/Lagos", city: "Lagos", phones: ["234"], currencies: ["NGN"], currencySymbols: ["₦"], tlds: ["ng"], cities: ["lagos", "abuja"] },
  { code: "KE", name: "Kenya", names: ["kenya"], timeZone: "Africa/Nairobi", city: "Nairobi", phones: ["254"], currencies: ["KES"], currencySymbols: [], tlds: ["ke"], cities: ["nairobi", "mombasa"] },
  { code: "EG", name: "Egypt", names: ["egypt", "مصر"], timeZone: "Africa/Cairo", city: "Cairo", phones: ["20"], currencies: ["EGP"], currencySymbols: [], tlds: ["eg"], cities: ["cairo", "alexandria"] },
  { code: "TR", name: "Turkey", names: ["turkey", "türkiye", "turkiye"], timeZone: "Europe/Istanbul", city: "Istanbul", phones: ["90"], currencies: ["TRY"], currencySymbols: ["₺"], tlds: ["tr"], cities: ["istanbul", "ankara", "izmir"] },
  { code: "BD", name: "Bangladesh", names: ["bangladesh", "বাংলাদেশ"], timeZone: "Asia/Dhaka", city: "Dhaka", phones: ["880"], currencies: ["BDT"], currencySymbols: [], tlds: ["bd"], cities: ["dhaka", "chittagong", "chattogram"] },
  { code: "PK", name: "Pakistan", names: ["pakistan", "پاکستان"], timeZone: "Asia/Karachi", city: "Karachi", phones: ["92"], currencies: ["PKR"], currencySymbols: [], tlds: ["pk"], cities: ["karachi", "lahore", "islamabad"] },
  { code: "ID", name: "Indonesia", names: ["indonesia"], timeZone: "Asia/Jakarta", city: "Jakarta", phones: ["62"], currencies: ["IDR"], currencySymbols: [], tlds: ["id"], cities: ["jakarta", "surabaya", "bali"] },
  { code: "VN", name: "Vietnam", names: ["vietnam", "viet nam", "việt nam"], timeZone: "Asia/Ho_Chi_Minh", city: "Ho Chi Minh City", phones: ["84"], currencies: ["VND"], currencySymbols: ["₫"], tlds: ["vn"], cities: ["ho chi minh", "hanoi", "ha noi", "da nang"] },
  { code: "TH", name: "Thailand", names: ["thailand", "ประเทศไทย"], timeZone: "Asia/Bangkok", city: "Bangkok", phones: ["66"], currencies: ["THB"], currencySymbols: ["฿"], tlds: ["th"], cities: ["bangkok"] },
  { code: "KR", name: "South Korea", names: ["south korea", "korea", "republic of korea", "한국"], timeZone: "Asia/Seoul", city: "Seoul", phones: ["82"], currencies: ["KRW"], currencySymbols: ["₩"], tlds: ["kr"], cities: ["seoul", "busan"] },
  { code: "QA", name: "Qatar", names: ["qatar", "قطر"], timeZone: "Asia/Qatar", city: "Doha", phones: ["974"], currencies: ["QAR"], currencySymbols: [], tlds: ["qa"], cities: ["doha"] },
  { code: "KW", name: "Kuwait", names: ["kuwait", "الكويت"], timeZone: "Asia/Kuwait", city: "Kuwait City", phones: ["965"], currencies: ["KWD"], currencySymbols: [], tlds: ["kw"], cities: ["kuwait"] },
  { code: "OM", name: "Oman", names: ["oman", "عمان"], timeZone: "Asia/Muscat", city: "Muscat", phones: ["968"], currencies: ["OMR"], currencySymbols: [], tlds: ["om"], cities: ["muscat"] },
  { code: "BH", name: "Bahrain", names: ["bahrain", "البحرين"], timeZone: "Asia/Bahrain", city: "Manama", phones: ["973"], currencies: ["BHD"], currencySymbols: [], tlds: ["bh"], cities: ["manama"] },
  { code: "IL", name: "Israel", names: ["israel", "ישראל"], timeZone: "Asia/Jerusalem", city: "Tel Aviv", phones: ["972"], currencies: ["ILS"], currencySymbols: ["₪"], tlds: ["il"], cities: ["tel aviv", "jerusalem"] },
  { code: "AR", name: "Argentina", names: ["argentina"], timeZone: "America/Argentina/Buenos_Aires", city: "Buenos Aires", phones: ["54"], currencies: ["ARS"], currencySymbols: [], tlds: ["ar"], cities: ["buenos aires"] },
  { code: "CL", name: "Chile", names: ["chile"], timeZone: "America/Santiago", city: "Santiago", phones: ["56"], currencies: ["CLP"], currencySymbols: [], tlds: ["cl"], cities: ["santiago"] },
  { code: "CO", name: "Colombia", names: ["colombia"], timeZone: "America/Bogota", city: "Bogotá", phones: ["57"], currencies: ["COP"], currencySymbols: [], tlds: ["co"], cities: ["bogotá", "bogota", "medellín", "medellin"] },
  { code: "NZ", name: "New Zealand", names: ["new zealand", "aotearoa"], timeZone: "Pacific/Auckland", city: "Auckland", phones: ["64"], currencies: ["NZD"], currencySymbols: [], tlds: ["nz"], cities: ["auckland", "wellington"] },
  { code: "HK", name: "Hong Kong", names: ["hong kong", "hongkong"], timeZone: "Asia/Hong_Kong", city: "Hong Kong", phones: ["852"], currencies: ["HKD"], currencySymbols: [], tlds: ["hk"], cities: ["hong kong"] },
  { code: "MY", name: "Malaysia", names: ["malaysia"], timeZone: "Asia/Kuala_Lumpur", city: "Kuala Lumpur", phones: ["60"], currencies: ["MYR"], currencySymbols: [], tlds: ["my"], cities: ["kuala lumpur", "penang"] },
  { code: "PH", name: "Philippines", names: ["philippines", "pilipinas"], timeZone: "Asia/Manila", city: "Manila", phones: ["63"], currencies: ["PHP"], currencySymbols: ["₱"], tlds: ["ph"], cities: ["manila", "cebu"] },
  { code: "IE", name: "Ireland", names: ["ireland", "éire"], timeZone: "Europe/Dublin", city: "Dublin", phones: ["353"], currencies: ["EUR"], currencySymbols: [], tlds: ["ie"], cities: ["dublin", "cork"] },
  { code: "BE", name: "Belgium", names: ["belgium", "belgië", "belgique"], timeZone: "Europe/Brussels", city: "Brussels", phones: ["32"], currencies: ["EUR"], currencySymbols: [], tlds: ["be"], cities: ["brussels", "antwerp"] },
  { code: "SE", name: "Sweden", names: ["sweden", "sverige"], timeZone: "Europe/Stockholm", city: "Stockholm", phones: ["46"], currencies: ["SEK"], currencySymbols: [], tlds: ["se"], cities: ["stockholm"] },
  { code: "PL", name: "Poland", names: ["poland", "polska"], timeZone: "Europe/Warsaw", city: "Warsaw", phones: ["48"], currencies: ["PLN"], currencySymbols: [], tlds: ["pl"], cities: ["warsaw", "warszawa"] },
  { code: "RU", name: "Russia", names: ["russia", "россия"], timeZone: "Europe/Moscow", city: "Moscow", phones: ["7"], currencies: ["RUB"], currencySymbols: ["₽"], tlds: ["ru"], cities: ["moscow", "saint petersburg"] },
];

const BY_CODE = new Map(COUNTRIES.map((c) => [c.code, c]));

export function countryByCode(code: string): CountryDef | undefined {
  return BY_CODE.get(code.toUpperCase());
}

/** Longest names first so "south africa" wins over a shorter accidental match. */
export const NAME_INDEX: { needle: string; code: string }[] = COUNTRIES.flatMap((c) =>
  c.names.map((name) => ({ needle: name.toLowerCase(), code: c.code })),
).sort((a, b) => b.needle.length - a.needle.length);

export const CITY_INDEX: { needle: string; code: string }[] = COUNTRIES.flatMap((c) =>
  c.cities.map((city) => ({ needle: city.toLowerCase(), code: c.code })),
).sort((a, b) => b.needle.length - a.needle.length);

/** Phone codes longest first. +1 is shared by US and Canada. */
export const PHONE_INDEX: { code: string; countries: string[] }[] = (() => {
  const map = new Map<string, string[]>();
  for (const c of COUNTRIES) {
    for (const p of c.phones) {
      const list = map.get(p) ?? [];
      list.push(c.code);
      map.set(p, list);
    }
  }
  return [...map.entries()]
    .map(([code, countries]) => ({ code, countries }))
    .sort((a, b) => b.code.length - a.code.length);
})();

export const GENERIC_TLDS = new Set([
  "com", "net", "org", "io", "co", "app", "dev", "info", "biz", "xyz", "ai", "me", "tv", "cc", "online", "site", "shop", "store", "cloud", "pro",
]);

export function tldOf(hostname: string): string {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  const parts = host.split(".");
  if (parts.length < 2) return "";
  const last = parts[parts.length - 1];
  const second = parts[parts.length - 2];
  if ((second === "com" || second === "co" || second === "org" || second === "net" || second === "gov") && last.length === 2) {
    return last;
  }
  return last;
}
