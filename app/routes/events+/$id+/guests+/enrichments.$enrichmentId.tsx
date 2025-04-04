import {getFormProps, useForm} from '@conform-to/react'
import {parseWithZod} from '@conform-to/zod'
import {invariantResponse} from '@epic-web/invariant'
import {UserEdit01Icon} from '@hugeicons/react'
import {EnrichmentStatus} from '@prisma/client'
import {type ActionFunctionArgs, type LoaderFunctionArgs} from '@remix-run/node'
import {
	data,
	Link,
	redirect,
	useFetcher,
	useLoaderData,
	useNavigation,
} from '@remix-run/react'
import {useRealtimeRun} from '@trigger.dev/react-hooks'
import {AnimatePresence, motion} from 'motion/react'
import {useRef, useState} from 'react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {useSpinDelay} from 'spin-delay'
import {z} from 'zod'
import {EnrichmentProgress} from '~/components/enrichment-progress'
import {EnrichmentForm} from '~/components/enrichments/form'
import {EnrichmentNotes} from '~/components/enrichments/notes'
import {Spinner} from '~/components/spinner'
import {Button, buttonVariants} from '~/components/ui/button'
import {
	ResponsiveSheetFooter,
	ResponsiveSheetHeader,
	ResponsiveSheetTitle,
} from '~/components/ui/responsive-sheet'
import {ScrollArea} from '~/components/ui/scroll-area'
import {Tabs, TabsContent, TabsList, TabsTrigger} from '~/components/ui/tabs'
import {type enrichTask} from '~/tasks/enrich-task'
import {requireUser} from '~/utils/auth/auth.server'
import {createToastHeaders} from '~/utils/cookies/toast.server'
import {prisma} from '~/utils/data/db.server'
import {EnrichmentFormSchema} from '~/utils/enrichment/schemas'
import {validatePostRequest} from '~/utils/forms/forms.server'
import {cn} from '~/utils/misc/misc'

const TabsSchema = z.enum(['About', 'Notes'])

export type LoaderReturnType = Awaited<ReturnType<typeof loader>>

export async function loader({request, params}: LoaderFunctionArgs) {
	const {enrichmentId, id: eventId} = params
	const {client, user} = await requireUser(request)

	invariantResponse(enrichmentId, 'enrichmentId is required', {status: 400})
	invariantResponse(eventId, 'eventId is required', {status: 400})

	const event = await prisma.event.findUnique({
		where: {
			id: eventId,
			clientId: client.id,
		},
		select: {
			id: true,
		},
	})
	invariantResponse(event, 'event not found', {status: 404})

	const enrichment = await prisma.enrichment.findUnique({
		where: {
			id: enrichmentId,
			eventId: event.id,
		},
		select: {
			id: true,
			firstName: true,
			lastName: true,
			email: true,
			companyName: true,
			companyPosition: true,
			phone: true,
			linkedinProfileUrl: true,
			status: true,
			notes: true,
			guestScan: {
				select: {
					guestId: true,
				},
			},
		},
	})
	invariantResponse(enrichment, 'enrichment not found', {status: 404})

	if (enrichment.status === EnrichmentStatus.FAILED) {
		const searchParams = new URLSearchParams({
			enrichmentId: enrichment.id,
			firstName: enrichment.firstName || '',
			lastName: enrichment.lastName || '',
			email: enrichment.email || '',
			companyName: enrichment.companyName || '',
			companyPosition: enrichment.companyPosition || '',
			phone: enrichment.phone || '',
			linkedinProfileUrl: enrichment.linkedinProfileUrl || '',
		})
		throw redirect(`/events/${event.id}/guests/new?${searchParams.toString()}`)
	}

	const searchParams = new URL(request.url).searchParams
	const accessToken = searchParams.get('accessToken')
	const runId = searchParams.get('runId')

	return {enrichment, event, accessToken, runId, isAdmin: user.admin}
}

export async function action({request, params}: ActionFunctionArgs) {
	const {enrichmentId, id: eventId} = params
	const {client} = await requireUser(request)

	invariantResponse(enrichmentId, 'enrichmentId is required', {status: 400})
	invariantResponse(eventId, 'eventId is required', {status: 400})

	const event = await prisma.event.findUnique({
		where: {
			id: eventId,
			clientId: client.id,
		},
		select: {
			id: true,
		},
	})
	invariantResponse(event, 'event not found', {status: 404})

	const formData = await validatePostRequest(request)
	const submission = parseWithZod(formData, {schema: EnrichmentFormSchema})

	if (submission.status !== 'success') {
		return data(
			{
				status: 'error',
				result: submission.reply(),
			} as const,
			{
				status: submission.status === 'error' ? 400 : 200,
				headers: await createToastHeaders({
					status: 'error',
					title: 'Error',
					description: 'Please check the form for errors',
				}),
			},
		)
	}

	const {phoneNumber, ...enrichmentData} = submission.value

	try {
		await prisma.$transaction(async tx => {
			const result = await tx.enrichment.update({
				where: {
					id: enrichmentId,
				},
				data: {
					...enrichmentData,
					phone: phoneNumber,
				},
				select: {
					id: true,
					notes: true,
					guestScan: {
						select: {
							guest: {
								select: {
									id: true,
									notes: true,
								},
							},
						},
					},
				},
			})
			if (result.guestScan?.guest?.id) {
				await tx.guest.update({
					where: {id: result.guestScan.guest.id},
					data: {
						notes: [...new Set([result.notes, result.guestScan.guest.notes])]
							.filter(Boolean)
							.join('\n')
							.trim(),
						contact: {
							update: {
								firstName: enrichmentData.firstName,
								lastName: enrichmentData.lastName,
								email: enrichmentData.email,
								phone: phoneNumber,
								companyName: enrichmentData.companyName,
								companyPosition: enrichmentData.companyPosition,
							},
						},
					},
				})
			}
		})
		return data({status: 'success'} as const, {
			status: 200,
			headers: await createToastHeaders({
				status: 'success',
				title: 'Success',
				description: 'Data updated successfully',
			}),
		})
	} catch (error) {
		return data(
			{
				status: 'error',
				result: submission.reply(),
			} as const,
			{
				status: 400,
				headers: await createToastHeaders({
					status: 'error',
					title: 'Error',
					description: 'Please try again',
				}),
			},
		)
	}
}

export default function EnrichmentsEnrichmentId() {
	const {enrichment, event, accessToken, runId, isAdmin} =
		useLoaderData<typeof loader>()
	const navigation = useNavigation()
	const [tab, setTab] = useState<z.infer<typeof TabsSchema>>(
		TabsSchema.Values.About,
	)

	const {run} = useRealtimeRun<typeof enrichTask>(runId ?? undefined, {
		accessToken: accessToken ?? undefined,
		enabled: !!runId,
	})
	const fetcher = useFetcher<typeof action>({
		key: `enrichment-${enrichment.id}`,
	})
	const [form, fields] = useForm({
		id: `enrichment-${enrichment.id}`,
		lastResult:
			fetcher?.data?.status === 'error' ? fetcher.data.result : undefined,
		defaultValue: {
			...enrichment,
			phoneNumber: enrichment.phone,
		},
		onValidate({formData}) {
			return parseWithZod(formData, {schema: EnrichmentFormSchema})
		},
	})
	const enrichmentResult =
		run?.output?.status === 'success' ? run.output.result : undefined

	const isPending = fetcher.state !== 'idle'
	const isLoading = useSpinDelay(isPending)
	const formRef = useRef<HTMLFormElement | null>(null)

	return (
		<>
			<ResponsiveSheetHeader className="px-0 flex flex-row items-center justify-between mt-3">
				<ResponsiveSheetTitle className="flex items-center gap-3">
					<div className="flex size-12 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 sm:mx-0">
						<UserEdit01Icon
							className="size-6 text-primary"
							aria-hidden="true"
						/>
					</div>
					{enrichment.firstName} {enrichment.lastName}
				</ResponsiveSheetTitle>
				{navigation.state === 'idle' ? (
					<Link
						to={`/events/${event.id}/guests`}
						prefetch="intent"
						preventScrollReset
						className={cn(buttonVariants({variant: 'default'}), '!mt-0')}
					>
						Back
					</Link>
				) : (
					<Button className="!mt-0" variant="default" disabled>
						Back
					</Button>
				)}
			</ResponsiveSheetHeader>

			{runId && accessToken ? (
				<EnrichmentProgress runId={runId} accessToken={accessToken} />
			) : null}

			<fetcher.Form
				{...getFormProps(form)}
				method="POST"
				className="flex flex-col grow overflow-y-auto"
				ref={formRef}
			>
				<AuthenticityTokenInput />
				<HoneypotInputs />
				{run?.output?.status === 'success' &&
				run?.output?.result?.contact?.image?.variants?.[0]?.url ? (
					<img
						src={run.output.result.contact.image.variants[0].url}
						alt={'Contact'}
						className="size-[50px] sm:size-[100px] border rounded-2xl sm:rounded-3xl mb-4"
					/>
				) : enrichment.firstName || enrichment.lastName ? (
					<div className="size-[50px] sm:size-[100px] border rounded-2xl sm:rounded-3xl mb-4 flex items-center justify-center text-2xl font-bold">
						{enrichment.firstName?.[0]}
						{enrichment.lastName?.[0]}
					</div>
				) : null}
				<Tabs
					defaultValue={tab}
					onValueChange={tab => setTab(tab as z.infer<typeof TabsSchema>)}
					className="grow"
				>
					<TabsList>
						<TabsTrigger value={TabsSchema.Values.About}>About</TabsTrigger>
						<TabsTrigger value={TabsSchema.Values.Notes}>Notes</TabsTrigger>
					</TabsList>
					<ScrollArea className="grow">
						<TabsContent value={TabsSchema.Values.About}>
							<EnrichmentForm
								enrichment={enrichment}
								enrichmentResult={enrichmentResult}
								fields={fields}
							/>
						</TabsContent>
						<TabsContent value={TabsSchema.Values.Notes}>
							<EnrichmentNotes
								isAdmin={isAdmin}
								formRef={formRef}
								enrichmentId={enrichment.id}
								notes={enrichment.notes}
								fields={fields}
							/>
						</TabsContent>
					</ScrollArea>
				</Tabs>
				<ResponsiveSheetFooter className="px-0 pb-0 pt-3 shrink-0">
					<div className="flex justify-end align-center gap-3">
						<Link
							to={`/events/${event.id}/guests`}
							className={cn(buttonVariants({variant: 'default'}))}
						>
							Back
						</Link>
						<Button
							disabled={isPending}
							className="transition-all"
							variant={
								Boolean(form.errors?.length) ||
								Boolean(fields.firstName.errors?.length) ||
								Boolean(fields.lastName.errors?.length) ||
								Boolean(fields.email.errors?.length) ||
								Boolean(fields.companyName.errors?.length) ||
								Boolean(fields.companyPosition.errors?.length) ||
								Boolean(fields.phoneNumber.errors?.length)
									? 'destructive'
									: 'primary'
							}
						>
							Save
							<AnimatePresence>
								{isLoading ? (
									<motion.div
										initial={{scale: 0}}
										animate={{scale: 1}}
										exit={{scale: 0}}
									>
										<Spinner active={isLoading} />
									</motion.div>
								) : null}
							</AnimatePresence>
						</Button>
					</div>
				</ResponsiveSheetFooter>
			</fetcher.Form>
		</>
	)
}
