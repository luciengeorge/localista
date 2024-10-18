import {type FontInfo} from '@prisma/client'
import {prisma} from './db.server'

export async function getFontInfoByName(fontName: string) {
	const fontInfo = await prisma.fontInfo.findFirst({
		where: {family: fontName},
	})

	if (!fontInfo) throw new Error('No font information found.')

	return fontInfo
}

async function getFontCDNLink(font: FontInfo) {
	const {id, defSubset, version, weights} = font

	let weight = weights.reduce(
		(maxWeight, w) => (w > maxWeight ? w : maxWeight),
		400,
	)

	return `https://cdn.jsdelivr.net/fontsource/fonts/${id}@${version ?? 'latest'}/${defSubset}-${weight}-normal.woff2`
}

export async function getFontStyleTagContents(
	fontName: string,
	options?: {temporary: boolean},
) {
	const {temporary} = options ?? {}
	const fontInfo = await getFontInfoByName(fontName)
	const cdnLink = getFontCDNLink(fontInfo)

	let weight = fontInfo.weights.reduce(
		(maxWeight, w) => (w > maxWeight ? w : maxWeight),
		400,
	)

	return `
      ${temporary ? '/* temp font */' : ''}
      @font-face {
        font-family: '${fontName}';
        src: url('${cdnLink}') format('woff2');
        font-weight: ${weight};
        font-style: normal;
      }
    `
}

export async function appendTemporaryFontStyleTag(fontName: string) {
	try {
		const style = document.createElement('style')

		style.appendChild(
			document.createTextNode(
				await getFontStyleTagContents(fontName, {temporary: true}),
			),
		)

		document.head.appendChild(style)
	} catch (error) {
		console.error('Error while loading:', error)
	}
}

export async function updateTemporaryFontStyleTags(fontNames: string[]) {
	try {
		const styleTags = document.querySelectorAll('style')
		const existingTempFontStyleTags = Array.from(styleTags).filter(
			tag =>
				tag.innerText.includes('@font-face') &&
				tag.innerText.includes('temp font'),
		)

		existingTempFontStyleTags.forEach(tag => document.head.removeChild(tag))

		await Promise.all(
			fontNames.map(fontName => appendTemporaryFontStyleTag(fontName)),
		)
	} catch (error) {
		console.error('Error loading fonts:', error)
	}
}
