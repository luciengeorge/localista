import {
	getFormProps,
	getInputProps,
	useForm,
	useInputControl,
} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {TextFontIcon, Tick02Icon} from '@hugeicons/react'
import {useFetcher, useLoaderData} from '@remix-run/react'
import {useCallback, useState} from 'react'
import {useAuthenticityToken} from 'remix-utils/csrf/react'
import ColorInput from '~/components/color_input'
import {ErrorList, Form} from '~/components/forms'
import {Button} from '~/components/ui/button'
import {
	Command,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
} from '~/components/ui/command'
import {Input} from '~/components/ui/input'
import {Popover, PopoverContent, PopoverTrigger} from '~/components/ui/popover'
import {type action as fontAction} from '~/routes/api+/fonts+/search'
import {cn} from '~/utils/misc'
import {EventConfigSchema} from './$id.eventConfig'
import {type loader} from './p.$id'

const presetColors = [
	'#000000',
	'#FFFFFF',
	'#3B2F70',
	'#B1D599',
	'#F4AA75',
	'#80CCD3',
	'#CCC6DE',
	'#73AC73',
	'#E8E3DD',
	'#ECECEC',
	'#EAB2C4',
	'#E3602A',
	'#F3D46F',
	'#EC6B58',
	'#DEF4FF',
	'#646464',
]

const presetFonts = ['Poppins', 'DM Sans', 'Roboto', 'Raleway', 'Urbanist']

interface Props {
	close: () => void
}

const EventConfigForm = (props: Props) => {
	const {close} = props

	const {id, event} = useLoaderData<typeof loader>()
	const eventId = id
	const eventConfig = event.eventConfig

	const fontFetcher = useFetcher<typeof fontAction>()
	const csrfToken = useAuthenticityToken()

	const onFontSearchChange = useCallback(
		(query: string) => {
			const formData = new FormData()
			formData.append('query', query)
			formData.append('csrf', csrfToken)
			fontFetcher.submit(formData, {
				method: 'POST',
				action: '/api/fonts/search',
				encType: 'multipart/form-data',
			})
		},
		[fontFetcher, csrfToken],
	)

	const [form, fields] = useForm({
		id: 'customise-page-form',
		constraint: getZodConstraint(EventConfigSchema),
		defaultValue: {
			textColor: eventConfig?.textColor ?? '#000000',
			textFont: eventConfig?.textFont ?? 'default',
			textFontSize: eventConfig?.textFontSize ?? 'medium',

			titleColor: eventConfig?.titleColor ?? '#ea560c',
			titleFont: eventConfig?.titleFont ?? 'default',
			titleFontSize: eventConfig?.titleFontSize ?? 'medium',

			accentColor: eventConfig?.accentColor ?? '#ea560c', // * localista orange hexCode
			accentFont: eventConfig?.accentFont ?? 'default',
			accentFontSize: eventConfig?.accentFontSize ?? 'medium',

			btnColor: eventConfig?.btnColor ?? '#ea560c',
			bgColor: eventConfig?.bgColor ?? '#F5EDE5',
			showAttendance: eventConfig?.showAttendance ?? true,
		},
		onValidate({formData}) {
			return parseWithZod(formData, {schema: EventConfigSchema})
		},
	})

	const textColorControl = useInputControl(fields.textColor)
	const textFontControl = useInputControl(fields.textFont)
	const textFontSizeControl = useInputControl(fields.textFontSize)

	const titleColorControl = useInputControl(fields.titleColor)
	const titleFontControl = useInputControl(fields.titleFont)
	const titleFontSizeControl = useInputControl(fields.titleFontSize)

	const accentColorControl = useInputControl(fields.accentColor)
	const accentFontControl = useInputControl(fields.accentFont)
	const accentFontSizeControl = useInputControl(fields.accentFontSize)

	const btnColorControl = useInputControl(fields.btnColor)
	const bgColorControl = useInputControl(fields.bgColor)

	const [fontFamilyPopoverOpen, setFontFamilyPopoverOpen] =
		useState<boolean>(false)

	return (
		<Form
			method="POST"
			action={`/events/${eventId}/eventConfig`}
			{...getFormProps(form)}
		>
			<div className="mb-4">
				<h3>Title</h3>
				<div className="flex flex-col gap-2 md:flex-row md:items-center">
					<div>
						{/* <label htmlFor={fields.titleColor.id}>Color</label> */}
						<ColorInput
							inputProps={getInputProps(fields.titleColor, {type: 'text'})}
							value={titleColorControl.value ?? ''}
							onValueChange={titleColorControl.change}
							colorSuggestions={presetColors}
						/>
						<ErrorList errors={fields.titleColor.errors} />
					</div>

					<Popover
						open={fontFamilyPopoverOpen}
						onOpenChange={setFontFamilyPopoverOpen}
					>
						<PopoverTrigger className="w-[36px] h-auto aspect-square flex items-center justify-center rounded bg-white border border-secondary">
							<TextFontIcon />
						</PopoverTrigger>
						<div className={cn('min-h-[32px] px-4 pb-3 pt-1')}>
							<ErrorList
								id={fields.textFont.id}
								errors={fields.textFont.errors}
							/>
						</div>
						<PopoverContent className="right-0 w-[200px]">
							<Command shouldFilter={false}>
								<CommandInput
									placeholder="Search for a font"
									onValueChange={onFontSearchChange}
								/>
								<CommandList className="w-full">
									{!fontFetcher.data?.results ? (
										<CommandEmpty>No results found.</CommandEmpty>
									) : (
										''
									)}
									<CommandGroup>
										{fontFetcher.data?.results ? (
											<>
												{fontFetcher.data?.results?.map(result => (
													<CommandItem
														key={result}
														value={result}
														onSelect={() => textFontControl.change(result)}
													>
														<Tick02Icon
															className={cn(
																'mr-2 h-4 w-4',
																textFontControl.value === result
																	? 'opacity-100'
																	: 'opacity-0',
															)}
														/>
														{result}
													</CommandItem>
												))}
												{fontFetcher.data?.extra > 0 ? (
													<p className="w-full py-3 px-2 text-black/40 text-center font-semibold border-2 border-black/20 rounded mb-2">
														+ {fontFetcher.data?.extra} more
													</p>
												) : (
													''
												)}
											</>
										) : (
											<>
												<p className="w-full py-3 px-2 text-black/40 text-center font-semibold border-2 border-black/20 rounded mb-2">
													Or choose from our recommended
												</p>
												{presetFonts.map(font => (
													<CommandItem
														key={font}
														value={font}
														onSelect={() => textFontControl.change(font)}
													>
														<Tick02Icon
															className={cn(
																'mr-2 h-4 w-4',
																textFontControl.value === font
																	? 'opacity-100'
																	: 'opacity-0',
															)}
														/>
														{font}
													</CommandItem>
												))}
											</>
										)}
									</CommandGroup>
								</CommandList>
							</Command>
						</PopoverContent>
					</Popover>
				</div>
			</div>

			<div className="mb-4">
				<h3>Header</h3>
				<div className="flex flex-col gap-2 md:flex-row md:items-center">
					<div>
						<label htmlFor={fields.accentColor.id}>Color</label>
						<ColorInput
							inputProps={getInputProps(fields.accentColor, {type: 'text'})}
							value={accentColorControl.value ?? ''}
							onValueChange={accentColorControl.change}
							colorSuggestions={presetColors}
						/>
						<ErrorList errors={fields.accentColor.errors} />
					</div>
				</div>
			</div>

			<div className="mb-4">
				<h3>Text</h3>
				<div className="flex flex-col gap-2 md:flex-row md:items-center">
					<div>
						<label htmlFor={fields.textColor.id}>Color</label>
						<ColorInput
							inputProps={getInputProps(fields.textColor, {type: 'text'})}
							value={textColorControl.value ?? ''}
							onValueChange={textColorControl.change}
							colorSuggestions={presetColors}
						/>
						<ErrorList errors={fields.textColor.errors} />
					</div>
				</div>
			</div>

			<div className="mb-4">
				<h2>Misc</h2>
				<div className="flex flex-col gap-2 md:flex-row md:items-center">
					<div>
						<label htmlFor={fields.btnColor.id}>Button Color</label>
						<ColorInput
							inputProps={getInputProps(fields.btnColor, {type: 'text'})}
							value={btnColorControl.value ?? ''}
							onValueChange={btnColorControl.change}
							colorSuggestions={presetColors}
						/>
						<ErrorList errors={fields.btnColor.errors} />
					</div>

					<div>
						<label htmlFor={fields.bgColor.id}>Background Color</label>
						<ColorInput
							inputProps={getInputProps(fields.bgColor, {type: 'text'})}
							value={bgColorControl.value ?? ''}
							onValueChange={bgColorControl.change}
							colorSuggestions={presetColors}
						/>
						<ErrorList errors={fields.bgColor.errors} />
					</div>
				</div>
			</div>

			<Input {...getInputProps(fields.showAttendance, {type: 'hidden'})} />

			<div className="flex items-center gap-x-2">
				<Button type="submit">Save Changes</Button>
				<Button
					type="button"
					variant="default"
					onClick={() => (close ? close() : null)}
				>
					Cancel
				</Button>
			</div>
		</Form>
	)
}

export default EventConfigForm
