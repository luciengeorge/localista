import {z} from 'zod'

// Schema for validating font information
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

// Function to load a font from the CDN based on the font name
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

		const link = document.createElement('link')
		link.href = cdnLink
		link.rel = 'preload'
		link.as = 'font'
		link.type = 'font/woff2'

		if (!document.querySelector(`link[href="${link.href}"]`)) {
			document.head.appendChild(link)
		}
	} catch (error) {
		console.error('Error during font loading:', error)
	}
}
