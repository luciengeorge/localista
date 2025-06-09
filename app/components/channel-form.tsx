import {
	ChannelFormSchema,
	type action as channelAction,
} from '@/routes/api+/contacts+/$id.channel'
import {cn} from '@/utils/misc/misc'
import {
	getFormProps,
	getInputProps,
	useForm,
	useInputControl,
} from '@conform-to/react'
import {getZodConstraint, parseWithZod} from '@conform-to/zod'
import {Channel, type Contact} from '@prisma/client'
import {useCallback, useEffect, useRef, useState} from 'react'
import {useFetcher} from 'react-router'
import {AuthenticityTokenInput} from 'remix-utils/csrf/react'
import {HoneypotInputs} from 'remix-utils/honeypot/react'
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
	const [shouldUpdate, setShouldUpdate] = useState(false)
	const [currentChannel] = useState(contact.preferredCommunicationChannel)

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
	const channelValues = Object.keys(Channel)
	const onValueChange = useCallback(
		(value: string) => {
			if (preferredCommunicationChannelField.value === value) return
			preferredCommunicationChannelField.change(value)
			setShouldUpdate(true)
		},
		[preferredCommunicationChannelField],
	)

	useEffect(() => {
		if (ref.current && shouldUpdate) {
			fetcher.submit(ref.current)
			setShouldUpdate(false)
		}
	}, [fetcher, shouldUpdate])

	useEffect(() => {
		if (fetcher.state === 'idle' && fetcher.data?.status === 'error') {
			preferredCommunicationChannelField.change(currentChannel)
		}
	}, [currentChannel, fetcher, preferredCommunicationChannelField])

	return (
		<fetcher.Form
			{...getFormProps(form)}
			method="POST"
			action={`/api/contacts/${contact.id}/channel`}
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
				onValueChange={onValueChange}
				value={preferredCommunicationChannelField.value}
			>
				<SelectTrigger
					className={cn({
						'!border-[#62b02f] !bg-[#62b02f]/30 !outline-none !ring-0 [&_svg]:fill-[#62b02f] [&_svg]:!opacity-100':
							preferredCommunicationChannelField.value === Channel.WHATSAPP,
						'!border-[#d25000] !bg-[#d25000]/30 !outline-none !ring-0 [&_path]:fill-[#d25000] [&_svg]:!opacity-100':
							preferredCommunicationChannelField.value === Channel.EMAIL,
						'!border-[#ca87b4] !bg-[#ca87b4]/30 !outline-none !ring-0 [&_path]:fill-[#ca87b4] [&_svg]:!opacity-100':
							preferredCommunicationChannelField.value === Channel.INSTAGRAM,
						'!border-[#2a54eb] !bg-[#2a54eb]/30 !outline-none !ring-0 [&_path]:fill-[#2a54eb] [&_svg]:!opacity-100':
							preferredCommunicationChannelField.value === Channel.TELEGRAM,
						'!border-[#0b66c2] !bg-[#0b66c2]/30 !outline-none !ring-0 [&_path]:fill-[#0b66c2] [&_svg]:!opacity-100':
							preferredCommunicationChannelField.value === Channel.LINKEDIN,
						'!border-black !bg-black/30 !outline-none !ring-0 [&_path]:fill-black [&_svg]:!opacity-100':
							preferredCommunicationChannelField.value === Channel.TWITTER,
						'!border-red-600 !bg-red-600/30 !outline-none !ring-0 [&_path]:fill-red-600 [&_svg]:!opacity-100':
							preferredCommunicationChannelField.value === Channel.SMS,
					})}
				>
					<SelectValue placeholder="Select a channel" />
				</SelectTrigger>
				<SelectContent>
					{channelValues.map(channel => (
						<SelectItem
							className="group text-secondary-950"
							value={channel}
							key={channel}
						>
							<div className="flex items-center gap-4">
								<div
									className={cn('size-4 rounded-full', {
										'bg-[#62b02f]': channel === Channel.WHATSAPP,
										'bg-[#d25000]': channel === Channel.EMAIL,
										'bg-[#ca87b4]': channel === Channel.INSTAGRAM,
										'bg-[#2a54eb]': channel === Channel.TELEGRAM,
										'bg-[#0b66c2]': channel === Channel.LINKEDIN,
										'bg-black': channel === Channel.TWITTER,
										'bg-red-600': channel === Channel.SMS,
									})}
								/>{' '}
								<span className="font-heading text-secondary-950">
									{channel}
								</span>
							</div>
						</SelectItem>
					))}
				</SelectContent>
			</Select>
		</fetcher.Form>
	)
}
