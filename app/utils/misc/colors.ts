export const HEX_COLOR_REGEXP = /^#?[0-9A-Fa-f]{6}([0-9A-Fa-f]{2})?$/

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
