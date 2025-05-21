import {type PreviewEventConfig} from '@/routes/events+/p.$id+'
import {type CSSProperties} from 'react'

interface RelativeFontSizeValue {
	toTailwindCn: string
	toPX: number
}

export const RelativeFontSizeValuesByType: Record<
	'title' | 'accent' | 'text',
	RelativeFontSizeValue
> = {
	title: {
		toTailwindCn: '!text-5xl',
		toPX: 48,
	},
	accent: {
		toTailwindCn: '!text-2xl',
		toPX: 24,
	},
	text: {
		toTailwindCn: '!text-base',
		toPX: 16,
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

	const fontFamily = getFontFamilyFromString(eventConfig.font)
	const fontSizeTailwind =
		type === 'title'
			? RelativeFontSizeValuesByType['title'].toTailwindCn
			: type === 'header'
				? RelativeFontSizeValuesByType['accent'].toTailwindCn
				: type === 'text'
					? RelativeFontSizeValuesByType['text'].toTailwindCn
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
