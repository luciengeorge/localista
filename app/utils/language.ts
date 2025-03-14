export const languageToCountryCodeMap: Record<string, string> = {
	bg: 'BG', // Bulgaria
	ca: 'ES', // Catalonia (Spain)
	zh: 'CN', // China
	cs: 'CZ', // Czech Republic
	da: 'DK', // Denmark
	nl: 'NL', // Netherlands
	en: 'GB', // USA (default, could vary)
	et: 'EE', // Estonia
	fi: 'FI', // Finland
	fr: 'FR', // France
	de: 'DE', // Germany
	el: 'GR', // Greece
	hi: 'IN', // India
	hu: 'HU', // Hungary
	id: 'ID', // Indonesia
	it: 'IT', // Italy
	ja: 'JP', // Japan
	ko: 'KR', // South Korea
	lv: 'LV', // Latvia
	lt: 'LT', // Lithuania
	ms: 'MY', // Malaysia
	no: 'NO', // Norway
	pl: 'PL', // Poland
	pt: 'PT', // Portugal
	ro: 'RO', // Romania
	ru: 'RU', // Russia
	sk: 'SK', // Slovakia
	es: 'ES', // Spain
	sv: 'SE', // Sweden
	th: 'TH', // Thailand
	tr: 'TR', // Turkey
	uk: 'UA', // Ukraine
	vi: 'VN', // Vietnam
}

export function convertLangToCountryCode(langCode: string) {
	return languageToCountryCodeMap[langCode] || null
}
