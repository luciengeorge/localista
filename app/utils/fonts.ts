import {type FontInfo} from '@prisma/client'

function getFontCDNLink(font: FontInfo) {
	const {id, defSubset, version, weights} = font

	let weight = weights.reduce(
		(maxWeight, w) => (w > maxWeight ? w : maxWeight),
		400,
	)

	return `https://cdn.jsdelivr.net/fontsource/fonts/${id}@${version}/${defSubset}-${weight}-normal.woff2`
}

export async function getFontStyleTagContents(
	font: FontInfo,
	options?: {temporary: boolean},
) {
	const {temporary} = options ?? {}
	const cdnLink = getFontCDNLink(font)

	let weight = font.weights.reduce(
		(maxWeight, w) => (w > maxWeight ? w : maxWeight),
		400,
	)

	return `
      ${temporary ? '/* temp font */' : ''}
      @font-face {
        font-family: '${font.family}';
        src: url('${cdnLink}') format('woff2');
        font-weight: ${weight};
        font-style: normal;
      }
    `
}

export async function appendTemporaryFontStyleTag(font: FontInfo) {
	try {
		const style = document.createElement('style')

		style.appendChild(
			document.createTextNode(
				await getFontStyleTagContents(font, {temporary: true}),
			),
		)

		document.head.appendChild(style)
	} catch (error) {
		console.error('Error while loading:', error)
	}
}

export async function updateTemporaryFontStyleTags(fonts: FontInfo[]) {
	try {
		const styleTags = document.querySelectorAll('style')
		const existingTempFontStyleTags = Array.from(styleTags).filter(
			tag =>
				tag.innerText.includes('@font-face') &&
				tag.innerText.includes('temp font'),
		)

		existingTempFontStyleTags.forEach(tag => document.head.removeChild(tag))

		await Promise.all(fonts.map(font => appendTemporaryFontStyleTag(font)))
	} catch (error) {
		console.error('Error loading fonts:', error)
	}
}
