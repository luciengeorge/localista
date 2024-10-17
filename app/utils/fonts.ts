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

export async function loadFontFromCDN(fontName: string) {
	try {
		const response = await fetch(
			`https://api.fontsource.org/v1/fonts?family=${fontName}`,
		)

		if (response.status !== 200)
			throw new Error(`Error fetching font data: ${response.status}`)

		const fontInfosRaw = await response.json()
		const fontInfo = fontInfosRaw[0]

		if (!fontInfo) throw new Error('No font information found.')

		const validatedFontInfo = FontSchema.parse(fontInfo)
		const {id, defSubset, version, weights} = validatedFontInfo

		let weight = weights.reduce(
			(maxWeight, w) => (w > maxWeight ? w : maxWeight),
			400,
		)

		const cdnLink = `https://cdn.jsdelivr.net/fontsource/fonts/${id}@${version ?? 'latest'}/${defSubset}-${weight}-normal.woff2`

		const style = document.createElement('style')
		style.appendChild(
			document.createTextNode(`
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
		console.error('Error during font loading:', error)
	}
}
