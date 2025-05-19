import {prisma} from '@/utils/data/db.server'
import chalk from 'chalk'
import ky from 'ky'
import {z} from 'zod'
const args = process.argv

const FamiliesResponseSchema = z.record(z.string(), z.string())

const FontResponseSchema = z.object({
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

function isFontValid(fontInfo: z.infer<typeof FontResponseSchema>) {
	return fontInfo.defSubset === 'latin' && fontInfo.styles.includes('normal')
}

async function getFontSourceFontInfo(fontName: string) {
	const response = await fetch(
		`https://api.fontsource.org/v1/fonts?family=${fontName}`,
	)

	if (response.status !== 200)
		throw new Error(`Error fetching font data: ${response.status}`)

	const fontInfosRaw = await response.json()
	const fontInfo = fontInfosRaw[0]

	if (!fontInfo) throw new Error('No font information found.')

	return FontResponseSchema.parse(fontInfo)
}

export async function updateFontInfos() {
	const fontSourceFontFamilies = Object.values(
		await ky
			.get('https://api.fontsource.org/fontlist?family')
			.json<z.infer<typeof FamiliesResponseSchema>>(),
	)
	const localFontFamilies = (
		await prisma.fontInfo.findMany({
			select: {family: true},
		})
	).map(fontObj => fontObj.family)

	const newFontFamilies = fontSourceFontFamilies.filter(
		fontName =>
			!localFontFamilies.find(localFamilyName => localFamilyName === fontName),
	)

	const outdatedFontFamilies = localFontFamilies.filter(
		fontName =>
			!fontSourceFontFamilies.find(
				fontSourceName => fontName === fontSourceName,
			),
	)

	const requestInterval = 50 // ? ms interval between FontSource API Calls
	const estimatedSeconds = Math.round(
		(newFontFamilies.length * requestInterval) / 1000,
	)
	const estimatedMinutes = Math.round(estimatedSeconds / 60)

	if (newFontFamilies.length > 0) {
		console.log(
			`Grabbing ${chalk.blue(newFontFamilies.length)} fonts from FontSource, this should take ⌛: ${chalk.yellow(`${estimatedMinutes} mins (${estimatedSeconds}s)`)}`,
		)
	}

	if (outdatedFontFamilies.length > 0) {
		console.log(`Removing ${chalk.red(newFontFamilies.length)} outdated fonts`)
	}

	const fontInfos = []
	for (const fontName of newFontFamilies) {
		await new Promise(res => setTimeout(res, requestInterval))
		const fontInfo = await getFontSourceFontInfo(fontName)
		if (isFontValid(fontInfo)) fontInfos.push(fontInfo)
	}

	await prisma.$transaction([
		...fontInfos.map(fontInfo =>
			prisma.fontInfo.create({
				data: {...fontInfo, version: fontInfo.version ?? 'latest'},
			}),
		),
		prisma.fontInfo.deleteMany({
			where: {family: {in: outdatedFontFamilies}},
		}),
	])

	if (newFontFamilies.length + outdatedFontFamilies.length == 0) {
		console.log(chalk.green('Fonts already up to date!'))
	}

	console.log(
		chalk.green(
			`${newFontFamilies.length} fonts seeded, ${chalk.red(`${outdatedFontFamilies.length} outdated fonts removed`)} 🌱`,
		),
	)
}

// ? manual invocation
if (args.includes('-m')) {
	updateFontInfos()
		.catch(e => {
			console.error(e)
			process.exit(1)
		})
		.finally(async () => {
			await prisma.$disconnect()
		})
}
