import {
	getFormProps,
	getInputProps,
	useForm,
	useInputControl,
} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {Channel, type Contact} from '@prisma/client'
import {useFetcher} from '@remix-run/react'
import {useEffect, useRef} from 'react'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
import {
	ChannelFormSchema,
	type action as channelAction,
} from '~/routes/contacts+/$id.channel'
import {cn, getEnumValues} from '~/utils/misc'
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from './ui/select'

export function ChannelForm({
	contact,
}: {
	contact: Pick<Contact, 'id' | 'preferredCommunicationChannel'>
}) {
	const fetcher = useFetcher<typeof channelAction>({
		key: `fetcher-channel-form-contact-${contact.id}`,
	})
	const ref = useRef<HTMLFormElement>(null)
	const currentChannel =
		fetcher.data?.status === 'success' && fetcher.data.result
			? fetcher.data.result.preferredCommunicationChannel
			: contact.preferredCommunicationChannel
	const [form, fields] = useForm({
		id: `channel-form-contact-${contact.id}`,
		constraint: getZodConstraint(ChannelFormSchema),
		defaultValue: {
			preferredCommunicationChannel: currentChannel,
		},
		onValidate({formData}) {
			return parseWithZod(formData, {schema: ChannelFormSchema})
		},
	})
	const preferredCommunicationChannelField = useInputControl(
		fields.preferredCommunicationChannel,
	)
	const channelValues = getEnumValues(Channel)

	useEffect(() => {
		if (
			ref.current &&
			fetcher.state === 'idle' &&
			preferredCommunicationChannelField.value !== currentChannel
		) {
			fetcher.submit(ref.current)
		}
	}, [currentChannel, fetcher, preferredCommunicationChannelField.value])

	useEffect(() => {
		if (fetcher.state === 'idle' && fetcher.data?.status === 'error') {
			preferredCommunicationChannelField.change(currentChannel)
		}
	}, [currentChannel, fetcher, preferredCommunicationChannelField])

	return (
		<fetcher.Form
			{...getFormProps(form)}
			method="POST"
			action={`/contacts/${contact.id}/channel`}
			ref={ref}
		>
			<AuthenticityTokenInput />
			<HoneypotInputs />
			<input
				{...getInputProps(fields.preferredCommunicationChannel, {
					type: 'hidden',
				})}
			/>
			<Select
				onValueChange={preferredCommunicationChannelField.change}
				value={preferredCommunicationChannelField.value}
			>
				<SelectTrigger
					className={cn({
						'!bg-[#b1d599] !border-[#62b02f] !outline-none !ring-0':
							preferredCommunicationChannelField.value === Channel.WHATSAPP,
						'!bg-[#f1ad93] !border-[#d25000] !outline-none !ring-0':
							preferredCommunicationChannelField.value === Channel.EMAIL,
						'!bg-[#eaaccd] !border-[#ca87b4] !outline-none !ring-0':
							preferredCommunicationChannelField.value === Channel.INSTAGRAM,
						'!bg-[#ccc6de] !border-[#9792c2] !outline-none !ring-0':
							preferredCommunicationChannelField.value === Channel.SMS,
					})}
				>
					<SelectValue placeholder="Select a verified email to display" />
				</SelectTrigger>
				<SelectContent>
					{channelValues.map(channel => (
						<SelectItem
							className="text-secondary-950 group"
							value={channel}
							key={channel}
						>
							<div className="flex items-center gap-4">
								<div
									className={cn('size-4 rounded-full', {
										'bg-[#62b02f]': channel === Channel.WHATSAPP,
										'bg-[#d25000]': channel === Channel.EMAIL,
										'bg-[#ca87b4]': channel === Channel.INSTAGRAM,
										'bg-[#9792c2]': channel === Channel.SMS,
									})}
								/>{' '}
								<span className="text-secondary-950">{channel}</span>
							</div>
						</SelectItem>
					))}
				</SelectContent>
			</Select>
		</fetcher.Form>
	)
}
