import {z} from 'zod'

export const TranscribeAudioServices = z.enum(['deepgram', 'openai'])
export const TranscriptionAudioQuality = z.enum([
	'good',
	'average',
	'poor',
	'unknown',
])

export const DeepgramSupportedLanguageCodes = z.enum([
	'fr', // French
	'en', // English,
	'es', // Spanish
	'de', // German,
	'it', // Italian
	'zh', // Chinese (Mandarin)
	'bg', // Bulgarian
	'ca', // Catalan,
	'cs', // Czech
	'da', // Danish
	'nl', // Dutch
	'et', // Estonian
	'fi', // Finnish
	'el', // Greek
	'hi', // Hindi
	'hu', // Hungarian
	'id', // Indonesian
	'ja', // Japanese
	'ko', // Korean
	'lv', // Latvian
	'lt', // Lithuanian
	'ms', // Malay
	'no', // Norwegian
	'pl', // Polish
	'pt', // Portuguese
	'ro', // Romanian
	'ru', // Russian
	'sk', // Slovak
	'sv', // Swedish
	'th', // Thai
	'tr', // Turkish
	'uk', // Ukrainian
	'vi', // Vietnamese
])

export const TranscribeAudioActionSchema = z.object({
	audioBase64: z.string(),
	service: TranscribeAudioServices.optional().default('deepgram'),
	language: DeepgramSupportedLanguageCodes.optional().default('fr'),
})
