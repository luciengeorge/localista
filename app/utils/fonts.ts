import {z} from 'zod'

const FontSchema = z.object({
	id: z.string(),
	family: z.string(),
	subsets: z.array(z.string()),
	weights: z.array(z.number()),
	styles: z.array(z.string()),
	defSubset: z.string(),
	variable: z.boolean(),
	lastModified: z.string(),
	category: z.string(),
	version: z.string().optional(),
	type: z.string(),
})

export async function getFontInfo(fontName: string) {
	const response = await fetch(
		`https://api.fontsource.org/v1/fonts?family=${fontName}`,
	)

	if (response.status !== 200)
		throw new Error(`Error fetching font data: ${response.status}`)

	const fontInfosRaw = await response.json()
	const fontInfo = fontInfosRaw[0]

	if (!fontInfo) throw new Error('No font information found.')

	return FontSchema.parse(fontInfo)
}

export async function loadFontFromFontSource(
	fontName: string,
	persist?: boolean,
) {
	try {
		const validatedFontInfo = await getFontInfo(fontName)
		const {id, defSubset, version, weights} = validatedFontInfo

		let weight = weights.reduce(
			(maxWeight, w) => (w > maxWeight ? w : maxWeight),
			400,
		)

		const cdnLink = `https://cdn.jsdelivr.net/fontsource/fonts/${id}@${version ?? 'latest'}/${defSubset}-${weight}-normal.woff2`

		const style = document.createElement('style')
		style.appendChild(
			document.createTextNode(`
      ${persist ? `/* persist */` : ''}
      @font-face {
        font-family: '${fontName}';
        src: url('${cdnLink}') format('woff2');
        font-weight: ${weight};
        font-style: normal;
      }
    `),
		)

		document.head.appendChild(style)
	} catch (error) {
		console.error('Error while loading:', error)
	}
}

export async function loadFontSourceFonts(fonts: string[], persist?: boolean) {
	// * persist will mark font style tags added to not be cleared by non persist loads/requests (from search invocation)
	try {
		const styleTags = document.querySelectorAll('style')
		const fontStyleTags = Array.from(styleTags).filter(
			tag =>
				tag.innerText.includes('@font-face') &&
				(!persist
					? !tag.innerText.includes('persist')
					: tag.innerText.includes('persist')),
		)

		fontStyleTags.forEach(fontTag => document.head.removeChild(fontTag))

		const fontLoadPromises = fonts.map(font =>
			loadFontFromFontSource(font, persist),
		)

		await Promise.all(fontLoadPromises)
	} catch (error) {
		console.error('Error loading fonts:', error)
	}
}
