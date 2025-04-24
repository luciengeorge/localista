import {
	getFormProps,
	getInputProps,
	useForm,
	useInputControl,
} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {ArrowRight01Icon, SquareArrowUpRightIcon} from '@hugeicons/react'
import {CustomerIoRegion} from '@prisma/client'
import {Link, useFetcher, useLoaderData} from 'react-router'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {useSpinDelay} from 'spin-delay'
import {
	type action as customerIoAction,
	CustomerIoFormSchema,
} from '~/routes/api+/clients+/customerio'
import {type loader as settingsLoader} from '~/routes/settings+/integrations'
import {ErrorList, Field} from './forms'
import {CustomerIoIcon} from './icons/customer_io_icon'
import {InputErrorWrapper} from './input_error_wrapper'
import {Spinner} from './spinner'
import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from './ui/accordion'
import {Button, buttonVariants} from './ui/button'
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from './ui/dialog'
import {Label} from './ui/label'
import {ScrollArea} from './ui/scroll-area'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from './ui/select'

export function CustomerIoOnboarding() {
	const fetcher = useFetcher<typeof customerIoAction>()
	const {clientWithCustomerIo} = useLoaderData<typeof settingsLoader>()
	const [form, fields] = useForm({
		constraint: getZodConstraint(CustomerIoFormSchema),
		defaultValue: {
			siteId: clientWithCustomerIo?.customerIoSiteId,
			apiKey: clientWithCustomerIo?.customerIoApiKey,
			region: clientWithCustomerIo?.customerIoRegion,
		},
		lastResult:
			fetcher.data?.status === 'error' ? fetcher.data.result : undefined,
		onValidate({formData}) {
			return parseWithZod(formData, {schema: CustomerIoFormSchema})
		},
	})
	const region = useInputControl(fields.region)
	const isPending = fetcher.state !== 'idle'
	const isLoading = useSpinDelay(isPending)

	return (
		<Dialog>
			<DialogTrigger className={buttonVariants({variant: 'default'})}>
				connect your account
			</DialogTrigger>
			<DialogContent className="max-w-screen-xl max-h-[90dvh] flex flex-col gap-2 overflow-visible">
				<div className="sm:flex sm:items-center">
					<div className="mx-auto flex size-12 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 sm:mx-0">
						<CustomerIoIcon
							className="size-6 text-primary"
							aria-hidden="true"
						/>
					</div>
					<div className="mt-3 text-center sm:ml-4 sm:mt-0 sm:text-left">
						<DialogHeader>
							<DialogTitle>Connect to Customer.io</DialogTitle>
						</DialogHeader>
					</div>
				</div>
				<p className="text-sm text-muted-foreground">
					Follow these steps to connect your Customer.io account to your
					account.
				</p>
				<ScrollArea className="overflow-auto overflow-x-visible">
					<ol className="list-decimal space-y-2 ml-4">
						<li>
							<Link
								to="https://fly.customer.io/workspaces"
								target="_blank"
								rel="noreferrer"
								className="flex items-center gap-1 font-body text-base normal-case"
							>
								Go to your workspace on Customer.io
								<SquareArrowUpRightIcon className="size-4" />
							</Link>
							<Accordion type="multiple">
								<AccordionItem value="item-1" className="border-b-0">
									<AccordionTrigger className="justify-start gap-2 items-center outline-none">
										View onboarding video
									</AccordionTrigger>
									<AccordionContent>
										<video
											src="https://res.cloudinary.com/dkslekzyh/video/upload/v1731087587/Monosnap_screencast_2024-11-08_6_E2_80_AFpm-30-26_ylmgut.mov"
											className="w-full rounded-lg border border-secondary-200 shadow-lg"
											muted
											controls
										/>
									</AccordionContent>
								</AccordionItem>
							</Accordion>
						</li>
						<li>
							<span className="flex items-center gap-1 text-base">
								In the left navigation bar, click on{' '}
								<span className="font-semibold flex items-center gap-1">
									Data & Integrations <ArrowRight01Icon className="size-4" />{' '}
									Integrations
								</span>
							</span>
						</li>
						<li className="text-base">
							In the{' '}
							<span className="font-semibold text-base">All integrations</span>{' '}
							section, search for{' '}
							<code className="bg-secondary-100 p-2 border rounded-lg">
								Customer.io API
							</code>{' '}
							and select it
						</li>
						<li>
							<Accordion type="multiple">
								<AccordionItem value="item-1" className="border-b-0">
									<AccordionTrigger className="justify-start gap-2 items-center outline-none">
										You will need to copy the <code>SITE ID</code> and{' '}
										<code>API KEY</code> and fill them in the form below.
									</AccordionTrigger>
									<AccordionContent>
										<img
											src="https://res.cloudinary.com/dkslekzyh/image/upload/v1731419529/customerio-integration_khz4qm.png"
											loading="lazy"
											className="w-full rounded-lg border border-secondary-200 shadow-lg object-cover mt-2"
											alt="Customer.io API"
										/>
									</AccordionContent>
								</AccordionItem>
							</Accordion>
						</li>
						<li>
							<Link
								to="https://fly.customer.io/settings/privacy"
								target="_blank"
								rel="noreferrer"
								className="flex items-center gap-1 font-body text-base normal-case"
							>
								Finally navigate to your account's settings and find the region
								of your data center{' '}
								<SquareArrowUpRightIcon className="size-4" />
							</Link>
							<Accordion type="multiple">
								<AccordionItem value="item-1" className="border-b-0">
									<AccordionTrigger className="justify-start gap-2 items-center outline-none">
										View screenshot
									</AccordionTrigger>
									<AccordionContent>
										<img
											src="https://res.cloudinary.com/dkslekzyh/image/upload/v1731420227/customerio-region_kqecmf.png"
											alt="Customer.io region"
											className="w-full rounded-lg border border-secondary-200 shadow-lg object-cover mt-2"
											loading="lazy"
										/>
									</AccordionContent>
								</AccordionItem>
							</Accordion>
						</li>
					</ol>
					<fetcher.Form
						{...getFormProps(form)}
						method="POST"
						action="/api/clients/customerio"
						className="px-1"
					>
						<AuthenticityTokenInput />
						<HoneypotInputs />
						<Field
							inputProps={{...getInputProps(fields.siteId, {type: 'password'})}}
							labelProps={{children: 'Site ID'}}
							errors={fields.siteId.errors}
						/>
						<Field
							inputProps={{...getInputProps(fields.apiKey, {type: 'password'})}}
							labelProps={{children: 'API Key'}}
							errors={fields.apiKey.errors}
						/>
						<input
							{...getInputProps(fields.region, {type: 'hidden'})}
							defaultValue={region.value}
						/>
						<Label htmlFor={fields.region.id}>
							Region <span className="text-primary text-lg">*</span>
						</Label>
						<Select value={region.value} onValueChange={region.change}>
							<SelectTrigger className="my-2">
								<SelectValue placeholder="Select a region" />
							</SelectTrigger>
							<SelectContent>
								{Object.values(CustomerIoRegion).map(region => (
									<SelectItem key={region} value={region}>
										{region}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
						<InputErrorWrapper>
							<ErrorList errors={fields.region.errors} />
						</InputErrorWrapper>
						<ErrorList errors={form.errors} />
						<Button disabled={isPending} className="gap-3 items-center">
							Save <Spinner active={isLoading} />
						</Button>
					</fetcher.Form>
				</ScrollArea>
			</DialogContent>
		</Dialog>
	)
}
