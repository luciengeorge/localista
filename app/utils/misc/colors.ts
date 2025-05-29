import resolveConfig from 'tailwindcss/resolveConfig'
import tailwindConfigFile from '~/tailwind.config'
const tailwindConfig = resolveConfig(tailwindConfigFile)

export const HEX_COLOR_REGEXP = /^#?[0-9A-Fa-f]{6}([0-9A-Fa-f]{2})?$/
const TAILWIND_COLOR_REGEXP = /^[a-zA-Z]+(-[0-9]{2,3})?(\/[0-9]{1,3})?$/

export function getTailwindColorHex(tailwindColor: string): string | undefined {
	const hsl = getTailwindColorHSL(tailwindColor)
	return hsl ? hslToHex(hsl) : undefined
}

export function getTailwindColorHSL(tailwindColor: string): string | undefined {
	function invalidFormatError(): never {
		throw new Error(`Invalid Tailwind color format: ${tailwindColor}`)
	}

	function extractHSLFromValue(value: string) {
		const varMatch = value.match(/var\((--[\w-]+)\)/)
		const cssVar = varMatch?.[1]
		if (!cssVar)
			throw new Error(
				`CSS variable: ${cssVar} (as defined in Tailwind Config) not found`,
			)

		return getComputedStyle(document.documentElement)
			.getPropertyValue(cssVar)
			.trim()
	}

	try {
		if (!TAILWIND_COLOR_REGEXP.test(tailwindColor)) invalidFormatError()

		const [colorSpec, alpha] = tailwindColor.split('/')
		if (colorSpec === undefined) invalidFormatError()

		const [colorName, shade] = colorSpec.split('-')
		if (!colorName) invalidFormatError()

		const tailwindConfigColors = tailwindConfig.theme.colors
		const tailwindConfigColorGroup =
			tailwindConfigColors[colorName as keyof typeof tailwindConfigColors]
		if (!tailwindConfigColorGroup)
			throw new Error(`Color ${colorName} not found in config`)

		if (typeof tailwindConfigColorGroup !== 'object' && shade) {
			throw new Error(`Color ${colorName} in tailwind config is not an object`)
		}

		if (typeof tailwindConfigColorGroup === 'string') {
			const hslValue = extractHSLFromValue(tailwindConfigColorGroup)
			return `hsl(${hslValue}${alpha ? ` / ${parseInt(alpha)}%` : ''})`
		}

		const colorValue = tailwindConfigColorGroup[
			(shade ?? 'DEFAULT') as keyof typeof tailwindConfigColorGroup
		] as string
		if (!colorValue)
			throw new Error(`Shade ${shade || 'DEFAULT'} not found for ${colorName}`)

		const hslValue = extractHSLFromValue(colorValue)
		return `hsl(${hslValue}${alpha ? ` / ${parseInt(alpha)}%` : ''})`
	} catch (err) {
		console.error('Error in getTailwindColorHSL:', err)
		return undefined
	}
}

function normalizeHex(hex: string): [r: number, g: number, b: number] {
	if (!/^#?[0-9A-Fa-f]{6}([0-9A-Fa-f]{2})?$/.test(hex)) {
		throw new Error('Invalid hex color format. Use #RRGGBB or #RRGGBBAA.')
	}

	const normalizedHex = hex.startsWith('#') ? hex.slice(1) : hex

	const r = parseInt(normalizedHex.slice(0, 2), 16) / 255
	const g = parseInt(normalizedHex.slice(2, 4), 16) / 255
	const b = parseInt(normalizedHex.slice(4, 6), 16) / 255

	const a =
		normalizedHex.length === 8
			? parseInt(normalizedHex.slice(6, 8), 16) / 255
			: 1
	return [r * a, g * a, b * a]
}

export function hslToHex(hslString: string): string {
	function invalidFormatError(): never {
		throw new Error(`Invalid HSL format: ${hslString}`)
	}
	const hslRegex =
		/^hsl\(\s*(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%\s*(?:\/\s*(\d+(?:\.\d+)?)%)?\s*\)$/
	if (!hslRegex.test(hslString)) invalidFormatError()

	const match = hslString.match(hslRegex)
	if (!match) invalidFormatError()

	const [, h, s, l, a] = match
	if (!h || !s || !l) invalidFormatError()

	const hue = parseFloat(h)
	let saturation = parseFloat(s) / 100
	let lightness = parseFloat(l) / 100
	const alpha = a ? parseFloat(a) / 100 : 1

	if (alpha < 1) {
		const white = 1
		lightness = lightness * alpha + white * (1 - alpha)
		saturation = saturation * alpha
	}

	const c = (1 - Math.abs(2 * lightness - 1)) * saturation
	const x = c * (1 - Math.abs(((hue / 60) % 2) - 1))
	const m = lightness - c / 2

	let r = 0,
		g = 0,
		b = 0

	if (hue >= 0 && hue < 60) {
		r = c
		g = x
		b = 0
	} else if (hue >= 60 && hue < 120) {
		r = x
		g = c
		b = 0
	} else if (hue >= 120 && hue < 180) {
		r = 0
		g = c
		b = x
	} else if (hue >= 180 && hue < 240) {
		r = 0
		g = x
		b = c
	} else if (hue >= 240 && hue < 300) {
		r = x
		g = 0
		b = c
	} else if (hue >= 300 && hue < 360) {
		r = c
		g = 0
		b = x
	}

	const red = Math.round((r + m) * 255)
	const green = Math.round((g + m) * 255)
	const blue = Math.round((b + m) * 255)

	return `#${red.toString(16).padStart(2, '0')}${green.toString(16).padStart(2, '0')}${blue.toString(16).padStart(2, '0')}`
}

export function hexToRgb(hex: string) {
	const [r, g, b] = normalizeHex(hex)

	return [r * 255, g * 255, b * 255]
}

export function rgbToHex([r, g, b]: [r: number, g: number, b: number]): string {
	if (r < 0 || r > 255 || g < 0 || g > 255 || b < 0 || b > 255) {
		throw new Error('RGB values must be in the range 0-255.')
	}

	const toHex = (value: number) => value.toString(16).padStart(2, '0')

	return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

// ? luminence calculator for best contrasting color (thanks GPT)
function getLuminance(r: number, g: number, b: number): number {
	const [rr, gg, bb] = [r, g, b].map(v => {
		return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
	})

	return 0.2126 * (rr ?? 0) + 0.7152 * (gg ?? 0) + 0.0722 * (bb ?? 0)
}

export function isLowContrast(hexColor1: string, hexColor2: string): boolean {
	const luminance1 = getLuminance(...normalizeHex(hexColor1))
	const luminance2 = getLuminance(...normalizeHex(hexColor2))

	return Math.abs(luminance1 - luminance2) < 0.12
}

export function isHighLuminance(hexColor?: string): boolean {
	if (!hexColor) return false

	const luminance = getLuminance(...normalizeHex(hexColor))

	return luminance > 0.179
}

export function isLowLuminance(hexColor?: string): boolean {
	if (!hexColor) return false

	const luminance = getLuminance(...normalizeHex(hexColor))

	return luminance < 0.179
}

export function darkenHexColor(hex: string, amount: number = 20): string {
	const [r, g, b] = hexToRgb(hex)

	const darken = (color: number) => Math.max(0, color - amount)

	const darkenedR = Math.round(darken(r ?? 0))
	const darkenedG = Math.round(darken(g ?? 0))
	const darkenedB = Math.round(darken(b ?? 0))

	return rgbToHex([darkenedR, darkenedG, darkenedB])
}

export function lightenHexColor(hex: string, amount: number = 20): string {
	const [r, g, b] = hexToRgb(hex)

	const lighten = (color: number) => Math.min(255, color + amount)

	const lightenedR = Math.round(lighten(r ?? 0))
	const lightenedG = Math.round(lighten(g ?? 0))
	const lightenedB = Math.round(lighten(b ?? 0))

	return rgbToHex([lightenedR, lightenedG, lightenedB])
}

export function shiftHexColor(hex: string, amount: number = 20): string {
	return isHighLuminance(hex)
		? darkenHexColor(hex, amount)
		: lightenHexColor(hex, amount)
}

export function getContrastingColor(
	hex: string,
	level?: 'very low' | 'low' | 'medium' | 'high' | 'very high',
) {
	const contrastLevel = level ?? 'medium'

	const [r, g, b] = normalizeHex(hex)

	const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b

	let contrastDelta: number
	switch (contrastLevel) {
		case 'very low':
			contrastDelta = 0.2
			break
		case 'low':
			contrastDelta = 0.3
			break
		case 'medium':
			contrastDelta = 0.375
			break
		case 'high':
			contrastDelta = 0.5
			break
		case 'very high':
			contrastDelta = 0.6
			break
		default:
			contrastDelta = 0.375
	}

	let targetLuminance =
		luminance > 0.5 ? luminance - contrastDelta : luminance + contrastDelta
	targetLuminance = Math.min(1, Math.max(0, targetLuminance))

	const contrastRGBColorValue = Math.round(targetLuminance * 255)

	return rgbToHex([
		contrastRGBColorValue,
		contrastRGBColorValue,
		contrastRGBColorValue,
	])
}
