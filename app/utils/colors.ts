export function hexToRGB(hex: string): [number, number, number] {
	const shorthandRegex = /^#?([a-f\d])([a-f\d])([a-f\d])$/i
	hex = hex.replace(shorthandRegex, (r, g, b) => `${r}${r}${g}${g}${b}${b}`)

	const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
	return result
		? [
				parseInt(result[1], 16),
				parseInt(result[2], 16),
				parseInt(result[3], 16),
			]
		: [0, 0, 0]
}

// ? luminence calculator for best contrasting color (thanks GPT)
function getLuminance(r: number, g: number, b: number): number {
	const [rr, gg, bb] = [r, g, b].map(v => {
		v /= 255
		return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
	})

	return 0.2126 * rr + 0.7152 * gg + 0.0722 * bb
}

export function isLowContrast(hexColor1: string, hexColor2: string): boolean {
	const luminance1 = getLuminance(...hexToRGB(hexColor1))
	const luminance2 = getLuminance(...hexToRGB(hexColor2))

	// ! luminence delta subject to change (untested)
	return Math.abs(luminance1 - luminance2) < 0.12
}

export function isHighLuminance(hexColor: string): boolean {
	const luminance = getLuminance(...hexToRGB(hexColor))

	return luminance > 0.179
}
