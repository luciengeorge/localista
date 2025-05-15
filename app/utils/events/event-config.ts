import {type PreviewEventConfig} from '@/routes/events+/p.$id+'
import {type CSSProperties} from 'react'

interface RelativeFontSizeValue {
	toTailwindCn: string
	toPX: number
}

interface RelativeFontSizeValues {
	smaller: RelativeFontSizeValue
	normal: RelativeFontSizeValue
	larger: RelativeFontSizeValue
}

const RelativeFontSizeValuesByType: Record<
	'title' | 'accent' | 'text',
	RelativeFontSizeValues
> = {
	title: {
		smaller: {
			toTailwindCn: '!text-lg',
			toPX: 18,
		},
		normal: {
			toTailwindCn: '!text-2xl',
			toPX: 24,
		},
		larger: {
			toTailwindCn: '!text-5xl',
			toPX: 48,
		},
	},
	accent: {
		smaller: {
			toTailwindCn: '!text-sm',
			toPX: 14,
		},
		normal: {
			toTailwindCn: '!text-base',
			toPX: 16,
		},
		larger: {
			toTailwindCn: '!text-2xl',
			toPX: 24,
		},
	},
	text: {
		smaller: {
			toTailwindCn: '!text-xs',
			toPX: 12,
		},
		normal: {
			toTailwindCn: '!text-base',
			toPX: 16,
		},
		larger: {
			toTailwindCn: '!text-xl',
			toPX: 20,
		},
	},
}

type EventConfigStyleType = 'title' | 'header' | 'text' | 'button'

function getFontFamilyFromString(fontString: string) {
	// ? extracts from a string like: "Roboto#sans-serif"
	if (fontString === 'default') return ''
	return `'${fontString.split('#')[0]}', ${fontString.split('#')[1]}`
}

export function getEventConfigComponentProps({
	type,
	eventConfig,
}: {
	type: EventConfigStyleType
	eventConfig: PreviewEventConfig | null | undefined
}): {className: string; props: {style: CSSProperties}} {
	if (!eventConfig) {
		return {className: '', props: {style: {}}}
	}

	const fontFamily =
		type === 'title'
			? getFontFamilyFromString(eventConfig.titleFont)
			: type === 'header'
				? getFontFamilyFromString(eventConfig.accentFont)
				: getFontFamilyFromString(eventConfig.textFont)
	const fontSizeTailwind =
		type === 'title'
			? RelativeFontSizeValuesByType['title'][
					eventConfig.titleFontSize as keyof RelativeFontSizeValues
				].toTailwindCn
			: type === 'header'
				? RelativeFontSizeValuesByType['accent'][
						eventConfig.accentFontSize as keyof RelativeFontSizeValues
					].toTailwindCn
				: type === 'text'
					? RelativeFontSizeValuesByType['text'][
							eventConfig.textFontSize as keyof RelativeFontSizeValues
						].toTailwindCn
					: ''
	const color =
		type === 'title'
			? eventConfig.titleColor
			: type === 'header'
				? eventConfig.accentColor
				: type === 'text'
					? eventConfig.textColor
					: ''
	const backgroundColor = type === 'button' ? eventConfig.btnColor : ''

	const className = [fontSizeTailwind].join(' ')
	const props = {
		style: {
			color,
			...(backgroundColor ? {backgroundColor} : {}),
			fontFamily,
		},
	}

	return {className, props}
}
