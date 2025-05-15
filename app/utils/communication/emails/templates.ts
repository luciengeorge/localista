import {TemplateType} from '~/prisma/client'

interface EmailTemplatePrefill {
	body: string
	rawBody: {
		html: string
		type: string
		content: any[]
	}
}

const invitationPreFill: EmailTemplatePrefill = {
	body: `<p class="mly-relative">Hi <div data-type="variable" data-id="firstName" data-required="true">firstName</div>,</p><p class="mly-relative">We’re thrilled to invite you to <div data-type="variable" data-id="eventName" data-required="true">eventName</div>!</p><h3 class="mly-relative">Event Details:</h3><p class="mly-relative">📅 <strong>Date</strong>: <div data-type="variable" data-id="eventStartDate" data-required="true">eventStartDate</div><br>🕒 <strong>Time</strong>: <div data-type="variable" data-id="eventStartTime" data-required="true">eventStartTime</div><br>📍 <strong>Location</strong>: <div data-type="variable" data-id="eventLocation" data-required="true">eventLocation</div></p><p class="mly-relative">Reserve your spot now to ensure you’re part of the experience!</p><div data-text="RSVP Here" data-url="eventLink" data-is-url-variable="true" data-alignment="left" data-variant="filled" data-border-radius="round" data-button-color="#000000" data-text-color="rgb(255, 255, 255)" data-padding-top="10" data-padding-right="32" data-padding-bottom="10" data-padding-left="32" data-type="button"></div><p class="mly-relative">Feel free to bring along a colleague or friend who’d enjoy this too.</p><p class="mly-relative">Looking forward to seeing you there!</p>`,
	rawBody: {
		html: `<p class="mly-relative">Hi <div data-type="variable" data-id="firstName" data-required="true">firstName</div>,</p><p class="mly-relative">We’re thrilled to invite you to <div data-type="variable" data-id="eventName" data-required="true">eventName</div>!</p><h3 class="mly-relative">Event Details:</h3><p class="mly-relative">📅 <strong>Date</strong>: <div data-type="variable" data-id="eventStartDate" data-required="true">eventStartDate</div><br>🕒 <strong>Time</strong>: <div data-type="variable" data-id="eventStartTime" data-required="true">eventStartTime</div><br>📍 <strong>Location</strong>: <div data-type="variable" data-id="eventLocation" data-required="true">eventLocation</div></p><p class="mly-relative">Reserve your spot now to ensure you’re part of the experience!</p><div data-text="RSVP Here" data-url="eventLink" data-is-url-variable="true" data-alignment="left" data-variant="filled" data-border-radius="round" data-button-color="#000000" data-text-color="rgb(255, 255, 255)" data-padding-top="10" data-padding-right="32" data-padding-bottom="10" data-padding-left="32" data-type="button"></div><p class="mly-relative">Feel free to bring along a colleague or friend who’d enjoy this too.</p><p class="mly-relative">Looking forward to seeing you there!</p>`,
		type: 'doc',
		content: [
			{
				type: 'paragraph',
				attrs: {showIfKey: null, textAlign: 'left'},
				content: [
					{text: 'Hi ', type: 'text'},
					{
						type: 'variable',
						attrs: {
							id: 'firstName',
							label: null,
							fallback: null,
							required: true,
						},
					},
					{text: ',', type: 'text'},
				],
			},
			{
				type: 'paragraph',
				attrs: {showIfKey: null, textAlign: 'left'},
				content: [
					{text: 'We’re thrilled to invite you to ', type: 'text'},
					{
						type: 'variable',
						attrs: {
							id: 'eventName',
							label: null,
							fallback: null,
							required: true,
						},
					},
					{text: '!', type: 'text'},
				],
			},
			{
				type: 'heading',
				attrs: {level: 3, showIfKey: null, textAlign: 'left'},
				content: [{text: 'Event Details:', type: 'text'}],
			},
			{
				type: 'paragraph',
				attrs: {showIfKey: null, textAlign: 'left'},
				content: [
					{text: '📅 ', type: 'text'},
					{
						text: 'Date',
						type: 'text',
						marks: [{type: 'bold'}],
					},
					{text: ': ', type: 'text'},
					{
						type: 'variable',
						attrs: {
							id: 'eventStartDate',
							label: null,
							fallback: null,
							required: true,
						},
					},
					{type: 'hardBreak'},
					{text: '🕒 ', type: 'text'},
					{
						text: 'Time',
						type: 'text',
						marks: [{type: 'bold'}],
					},
					{text: ': ', type: 'text'},
					{
						type: 'variable',
						attrs: {
							id: 'eventStartTime',
							label: null,
							fallback: null,
							required: true,
						},
					},
					{type: 'hardBreak'},
					{text: '📍 ', type: 'text'},
					{
						text: 'Location',
						type: 'text',
						marks: [{type: 'bold'}],
					},
					{text: ': ', type: 'text'},
					{
						type: 'variable',
						attrs: {
							id: 'eventLocation',
							label: null,
							fallback: null,
							required: true,
						},
					},
				],
			},
			{
				type: 'paragraph',
				attrs: {showIfKey: null, textAlign: 'left'},
				content: [
					{
						text: 'Reserve your spot now to ensure you’re part of the experience!',
						type: 'text',
					},
				],
			},
			{
				type: 'button',
				attrs: {
					url: 'eventLink',
					text: 'RSVP Here',
					variant: 'filled',
					alignment: 'left',
					showIfKey: null,
					textColor: 'rgb(255, 255, 255)',
					paddingTop: 10,
					buttonColor: '#000000',
					paddingLeft: 32,
					borderRadius: 'round',
					paddingRight: 32,
					isUrlVariable: true,
					paddingBottom: 10,
					isTextVariable: false,
				},
			},
			{
				type: 'paragraph',
				attrs: {showIfKey: null, textAlign: 'left'},
				content: [
					{
						text: 'Feel free to bring along a colleague or friend who’d enjoy this too.',
						type: 'text',
					},
				],
			},
			{
				type: 'paragraph',
				attrs: {showIfKey: null, textAlign: 'left'},
				content: [
					{
						text: 'Looking forward to seeing you there!',
						type: 'text',
					},
				],
			},
		],
	},
}

const followupPreFill: EmailTemplatePrefill = {
	body: `<p class="mly-relative">Hi <div data-type="variable" data-id="firstName" data-required="true">firstName</div>,</p><p class="mly-relative"><div data-type="variable" data-id="eventName" data-required="true">eventName</div> is around the corner! A few spots are still available—grab yours now before we close RSVPs.</p><h3 class="mly-relative">Event Details:</h3><p class="mly-relative">📅 <strong>Date</strong>: <div data-type="variable" data-id="eventStartDate" data-required="true">eventStartDate</div><br>🕒 <strong>Time</strong>: <div data-type="variable" data-id="eventStartTime" data-required="true">eventStartTime</div><br>📍 <strong>Location</strong>: <div data-type="variable" data-id="eventLocation" data-required="true">eventLocation</div></p><div data-text="RSVP Here" data-url="eventLink" data-is-url-variable="true" data-alignment="left" data-variant="filled" data-border-radius="round" data-button-color="#000000" data-text-color="rgb(255, 255, 255)" data-padding-top="10" data-padding-right="32" data-padding-bottom="10" data-padding-left="32" data-type="button"></div><p class="mly-relative">Feel free to bring along a colleague or friend who’d enjoy this too.</p><p class="mly-relative">Looking forward to seeing you there!</p>`,
	rawBody: {
		html: `<p class="mly-relative">Hi <div data-type="variable" data-id="firstName" data-required="true">firstName</div>,</p><p class="mly-relative"><div data-type="variable" data-id="eventName" data-required="true">eventName</div> is around the corner! A few spots are still available—grab yours now before we close RSVPs.</p><h3 class="mly-relative">Event Details:</h3><p class="mly-relative">📅 <strong>Date</strong>: <div data-type="variable" data-id="eventStartDate" data-required="true">eventStartDate</div><br>🕒 <strong>Time</strong>: <div data-type="variable" data-id="eventStartTime" data-required="true">eventStartTime</div><br>📍 <strong>Location</strong>: <div data-type="variable" data-id="eventLocation" data-required="true">eventLocation</div></p><div data-text="RSVP Here" data-url="eventLink" data-is-url-variable="true" data-alignment="left" data-variant="filled" data-border-radius="round" data-button-color="#000000" data-text-color="rgb(255, 255, 255)" data-padding-top="10" data-padding-right="32" data-padding-bottom="10" data-padding-left="32" data-type="button"></div><p class="mly-relative">Feel free to bring along a colleague or friend who’d enjoy this too.</p><p class="mly-relative">Looking forward to seeing you there!</p>`,
		type: 'doc',
		content: [
			{
				type: 'paragraph',
				attrs: {showIfKey: null, textAlign: 'left'},
				content: [
					{text: 'Hi ', type: 'text'},
					{
						type: 'variable',
						attrs: {
							id: 'firstName',
							label: null,
							fallback: null,
							required: true,
						},
					},
					{text: ',', type: 'text'},
				],
			},
			{
				type: 'paragraph',
				attrs: {showIfKey: null, textAlign: 'left'},
				content: [
					{
						type: 'variable',
						attrs: {
							id: 'eventName',
							label: null,
							fallback: null,
							required: true,
						},
					},
					{
						text: ' is around the corner! A few spots are still available—grab yours now before we close RSVPs.',
						type: 'text',
					},
				],
			},
			{
				type: 'heading',
				attrs: {level: 3, showIfKey: null, textAlign: 'left'},
				content: [{text: 'Event Details:', type: 'text'}],
			},
			{
				type: 'paragraph',
				attrs: {showIfKey: null, textAlign: 'left'},
				content: [
					{text: '📅 ', type: 'text'},
					{text: 'Date', type: 'text', marks: [{type: 'bold'}]},
					{text: ': ', type: 'text'},
					{
						type: 'variable',
						attrs: {
							id: 'eventStartDate',
							label: null,
							fallback: null,
							required: true,
						},
					},
					{type: 'hardBreak'},
					{text: '🕒 ', type: 'text'},
					{text: 'Time', type: 'text', marks: [{type: 'bold'}]},
					{text: ': ', type: 'text'},
					{
						type: 'variable',
						attrs: {
							id: 'eventStartTime',
							label: null,
							fallback: null,
							required: true,
						},
					},
					{type: 'hardBreak'},
					{text: '📍 ', type: 'text'},
					{text: 'Location', type: 'text', marks: [{type: 'bold'}]},
					{text: ': ', type: 'text'},
					{
						type: 'variable',
						attrs: {
							id: 'eventLocation',
							label: null,
							fallback: null,
							required: true,
						},
					},
				],
			},
			{
				type: 'button',
				attrs: {
					url: 'eventLink',
					text: 'RSVP Here',
					variant: 'filled',
					alignment: 'left',
					showIfKey: null,
					textColor: 'rgb(255, 255, 255)',
					paddingTop: 10,
					buttonColor: '#000000',
					paddingLeft: 32,
					borderRadius: 'round',
					paddingRight: 32,
					isUrlVariable: true,
					paddingBottom: 10,
					isTextVariable: false,
				},
			},
			{
				type: 'paragraph',
				attrs: {showIfKey: null, textAlign: 'left'},
				content: [
					{
						text: 'Feel free to bring along a colleague or friend who’d enjoy this too.',
						type: 'text',
					},
				],
			},
			{
				type: 'paragraph',
				attrs: {showIfKey: null, textAlign: 'left'},
				content: [{text: 'Looking forward to seeing you there!', type: 'text'}],
			},
		],
	},
}

const approvedPreFill: EmailTemplatePrefill = {
	body: `<p class="mly-relative">Hi <div data-type="variable" data-id="firstName" data-required="true">firstName</div>,</p><p class="mly-relative">We’re happy to let you know that you’ve been confirmed for <div data-type="variable" data-id="eventName" data-required="false">eventName</div>! We’re curating a thoughtful group for this experience, and we’re looking forward to having you with us.</p><h3 class="mly-relative">Event Details:</h3><p class="mly-relative">📅 <strong>Date</strong>: <div data-type="variable" data-id="eventStartDate" data-required="true">eventStartDate</div><br>🕒 <strong>Time</strong>: <div data-type="variable" data-id="eventStartTime" data-required="true">eventStartTime</div><br>📍 <strong>Location</strong>: <div data-type="variable" data-id="eventLocation" data-required="true">eventLocation</div></p><p class="mly-relative">If your plans change, you can always update your RSVP here:</p><div data-text="Update my RSVP" data-url="eventLink" data-is-url-variable="true" data-alignment="left" data-variant="filled" data-border-radius="round" data-button-color="#000000" data-text-color="rgb(255, 255, 255)" data-padding-top="10" data-padding-right="32" data-padding-bottom="10" data-padding-left="32" data-type="button"></div><p class="mly-relative">Feel free to bring along a colleague or friend who’d enjoy this too.</p><p class="mly-relative">Looking forward to seeing you there!</p>`,
	rawBody: {
		html: `<p class="mly-relative">Hi <div data-type="variable" data-id="firstName" data-required="true">firstName</div>,</p><p class="mly-relative">We’re happy to let you know that you’ve been confirmed for <div data-type="variable" data-id="eventName" data-required="false">eventName</div>! We’re curating a thoughtful group for this experience, and we’re looking forward to having you with us.</p><h3 class="mly-relative">Event Details:</h3><p class="mly-relative">📅 <strong>Date</strong>: <div data-type="variable" data-id="eventStartDate" data-required="true">eventStartDate</div><br>🕒 <strong>Time</strong>: <div data-type="variable" data-id="eventStartTime" data-required="true">eventStartTime</div><br>📍 <strong>Location</strong>: <div data-type="variable" data-id="eventLocation" data-required="true">eventLocation</div></p><p class="mly-relative">If your plans change, you can always update your RSVP here:</p><div data-text="Update my RSVP" data-url="eventLink" data-is-url-variable="true" data-alignment="left" data-variant="filled" data-border-radius="round" data-button-color="#000000" data-text-color="rgb(255, 255, 255)" data-padding-top="10" data-padding-right="32" data-padding-bottom="10" data-padding-left="32" data-type="button"></div><p class="mly-relative">Feel free to bring along a colleague or friend who’d enjoy this too.</p><p class="mly-relative">Looking forward to seeing you there!</p>`,
		type: 'doc',
		content: [
			{
				type: 'paragraph',
				attrs: {showIfKey: null, textAlign: 'left'},
				content: [
					{text: 'Hi ', type: 'text'},
					{
						type: 'variable',
						attrs: {
							id: 'firstName',
							label: null,
							fallback: null,
							required: true,
						},
					},
					{text: ',', type: 'text'},
				],
			},
			{
				type: 'paragraph',
				attrs: {showIfKey: null, textAlign: 'left'},
				content: [
					{
						text: 'We’re happy to let you know that you’ve been confirmed for ',
						type: 'text',
					},
					{
						type: 'variable',
						attrs: {
							id: 'eventName',
							label: null,
							fallback: null,
							required: false,
						},
					},
					{
						text: '! We’re curating a thoughtful group for this experience, and we’re looking forward to having you with us.',
						type: 'text',
					},
				],
			},
			{
				type: 'heading',
				attrs: {level: 3, showIfKey: null, textAlign: 'left'},
				content: [{text: 'Event Details:', type: 'text'}],
			},
			{
				type: 'paragraph',
				attrs: {showIfKey: null, textAlign: 'left'},
				content: [
					{text: '📅 ', type: 'text'},
					{text: 'Date', type: 'text', marks: [{type: 'bold'}]},
					{text: ': ', type: 'text'},
					{
						type: 'variable',
						attrs: {
							id: 'eventStartDate',
							label: null,
							fallback: null,
							required: true,
						},
					},
					{type: 'hardBreak'},
					{text: '🕒 ', type: 'text'},
					{text: 'Time', type: 'text', marks: [{type: 'bold'}]},
					{text: ': ', type: 'text'},
					{
						type: 'variable',
						attrs: {
							id: 'eventStartTime',
							label: null,
							fallback: null,
							required: true,
						},
					},
					{type: 'hardBreak'},
					{text: '📍 ', type: 'text'},
					{text: 'Location', type: 'text', marks: [{type: 'bold'}]},
					{text: ': ', type: 'text'},
					{
						type: 'variable',
						attrs: {
							id: 'eventLocation',
							label: null,
							fallback: null,
							required: true,
						},
					},
				],
			},
			{
				type: 'paragraph',
				attrs: {showIfKey: null, textAlign: 'left'},
				content: [
					{
						text: 'If your plans change, you can always update your RSVP here:',
						type: 'text',
					},
				],
			},
			{
				type: 'button',
				attrs: {
					url: 'eventLink',
					text: 'Update my RSVP',
					variant: 'filled',
					alignment: 'left',
					showIfKey: null,
					textColor: 'rgb(255, 255, 255)',
					paddingTop: 10,
					buttonColor: '#000000',
					paddingLeft: 32,
					borderRadius: 'round',
					paddingRight: 32,
					isUrlVariable: true,
					paddingBottom: 10,
					isTextVariable: false,
				},
			},
			{
				type: 'paragraph',
				attrs: {showIfKey: null, textAlign: 'left'},
				content: [
					{
						text: 'Feel free to bring along a colleague or friend who’d enjoy this too.',
						type: 'text',
					},
				],
			},
			{
				type: 'paragraph',
				attrs: {showIfKey: null, textAlign: 'left'},
				content: [{text: 'Looking forward to seeing you there!', type: 'text'}],
			},
		],
	},
}

const rejectedPreFill: EmailTemplatePrefill = {
	body: `<p class="mly-relative">Hi <div data-type="variable" data-id="firstName" data-required="true">firstName</div>,</p><p class="mly-relative">Thanks so much for your interest in <div data-type="variable" data-id="eventName" data-required="true">eventName</div>.</p><p class="mly-relative">Due to high demand, we unfortunately won’t be able to accommodate you in person this time. We really wanted to welcome you, but even the best tech can’t stretch the room.</p><p class="mly-relative">Thanks again for your enthusiasm, and we hope to connect with you soon  😊</p>`,
	rawBody: {
		html: `<p class="mly-relative">Hi <div data-type="variable" data-id="firstName" data-required="true">firstName</div>,</p><p class="mly-relative">Thanks so much for your interest in <div data-type="variable" data-id="eventName" data-required="true">eventName</div>.</p><p class="mly-relative">Due to high demand, we unfortunately won’t be able to accommodate you in person this time. We really wanted to welcome you, but even the best tech can’t stretch the room.</p><p class="mly-relative">Thanks again for your enthusiasm, and we hope to connect with you soon 😊</p>`,
		type: 'doc',
		content: [
			{
				type: 'paragraph',
				attrs: {
					showIfKey: null,
					textAlign: 'left',
				},
				content: [
					{type: 'text', text: 'Hi '},
					{
						type: 'variable',
						attrs: {
							id: 'firstName',
							label: null,
							fallback: null,
							required: true,
						},
					},
					{type: 'text', text: ','},
				],
			},
			{
				type: 'paragraph',
				attrs: {
					showIfKey: null,
					textAlign: 'left',
				},
				content: [
					{type: 'text', text: 'Thanks so much for your interest in '},
					{
						type: 'variable',
						attrs: {
							id: 'eventName',
							label: null,
							fallback: null,
							required: true,
						},
					},
					{type: 'text', text: '.'},
				],
			},
			{
				type: 'paragraph',
				attrs: {
					showIfKey: null,
					textAlign: 'left',
				},
				content: [
					{
						type: 'text',
						text: 'Due to high demand, we unfortunately won’t be able to accommodate you in person this time. We really wanted to welcome you, but even the best tech can’t stretch the room.',
					},
				],
			},
			{
				type: 'paragraph',
				attrs: {
					showIfKey: null,
					textAlign: 'left',
				},
				content: [
					{
						type: 'text',
						text: 'Thanks again for your enthusiasm, and we hope to connect with you soon 😊',
					},
				],
			},
		],
	},
}

const waitlistPreFill: EmailTemplatePrefill = {
	body: `<p class="mly-relative">Hi <div data-type="variable" data-id="firstName" data-required="true">firstName</div>,</p><p class="mly-relative">Thanks so much for your interest in <div data-type="variable" data-id="eventName" data-required="true">eventName</div>. We’re currently reviewing RSVPs and managing attendance to ensure a balanced guest list.</p><p class="mly-relative">You’re on our waitlist for now, and we’ll be in touch as soon as there’s an update.<br>Let us know if there's anything you'd like us to know in the meantime.</p><p class="mly-relative">Appreciate your patience✌️</p>`,
	rawBody: {
		html: `<p class="mly-relative">Hi <div data-type="variable" data-id="firstName" data-required="true">firstName</div>,</p><p class="mly-relative">Thanks so much for your interest in <div data-type="variable" data-id="eventName" data-required="true">eventName</div>. We’re currently reviewing RSVPs and managing attendance to ensure a balanced guest list.</p><p class="mly-relative">You’re on our waitlist for now, and we’ll be in touch as soon as there’s an update.<br>Let us know if there's anything you'd like us to know in the meantime.</p><p class="mly-relative">Appreciate your patience✌️</p>`,
		type: 'doc',
		content: [
			{
				type: 'paragraph',
				attrs: {
					showIfKey: null,
					textAlign: 'left',
				},
				content: [
					{text: 'Hi ', type: 'text'},
					{
						type: 'variable',
						attrs: {
							id: 'firstName',
							label: null,
							fallback: null,
							required: true,
						},
					},
					{text: ',', type: 'text'},
				],
			},
			{
				type: 'paragraph',
				attrs: {
					showIfKey: null,
					textAlign: 'left',
				},
				content: [
					{text: 'Thanks so much for your interest in ', type: 'text'},
					{
						type: 'variable',
						attrs: {
							id: 'eventName',
							label: null,
							fallback: null,
							required: true,
						},
					},
					{
						text: '. We’re currently reviewing RSVPs and managing attendance to ensure a balanced guest list.',
						type: 'text',
					},
				],
			},
			{
				type: 'paragraph',
				attrs: {
					showIfKey: null,
					textAlign: 'left',
				},
				content: [
					{
						text: 'You’re on our waitlist for now, and we’ll be in touch as soon as there’s an update.',
						type: 'text',
					},
					{type: 'hardBreak'},
					{
						text: "Let us know if there's anything you'd like us to know in the meantime.",
						type: 'text',
					},
				],
			},
			{
				type: 'paragraph',
				attrs: {
					showIfKey: null,
					textAlign: 'left',
				},
				content: [{text: 'Appreciate your patience✌️', type: 'text'}],
			},
		],
	},
}

const confirmationPreFill: EmailTemplatePrefill = {
	body: `<p class="mly-relative">Hi <div data-type="variable" data-id="firstName" data-required="true">firstName</div>,</p><p class="mly-relative">Thank you for registering! We're excited to confirm your attendance at <div data-type="variable" data-id="eventName" data-required="true">eventName</div>!</p><h3 class="mly-relative">Event Details:</h3><p class="mly-relative">📅 <strong>Date</strong>: <div data-type="variable" data-id="eventStartDate" data-required="true">eventStartDate</div><br>🕒 <strong>Time</strong>: <div data-type="variable" data-id="eventStartTime" data-required="true">eventStartTime</div><br>📍 <strong>Location</strong>: <div data-type="variable" data-id="eventLocation" data-required="true">eventLocation</div></p><p class="mly-relative">Here’s your QR code for seamless check-in:</p><p class="mly-relative"><div data-type="variable" data-id="qrcode" data-required="true">qrcode</div></p><p class="mly-relative">We look forward to seeing you there! Feel free to bring along a colleague or friend who’d enjoy this too.</p><p class="mly-relative">If you need to make any changes to your RSVP, click below:</p><div data-text="Update my RSVP" data-url="eventLink" data-is-url-variable="true" data-alignment="left" data-variant="filled" data-border-radius="round" data-button-color="#000000" data-text-color="rgb(255, 255, 255)" data-padding-top="10" data-padding-right="32" data-padding-bottom="10" data-padding-left="32" data-type="button"></div><p class="mly-relative">Looking forward to seeing you at <div data-type="variable" data-id="eventName" data-required="true">eventName</div>!</p>`,
	rawBody: {
		html: `<p class="mly-relative">Hi <div data-type="variable" data-id="firstName" data-required="true">firstName</div>,</p><p class="mly-relative">Thank you for registering! We're excited to confirm your attendance at <div data-type="variable" data-id="eventName" data-required="true">eventName</div>!</p><h3 class="mly-relative">Event Details:</h3><p class="mly-relative">📅 <strong>Date</strong>: <div data-type="variable" data-id="eventStartDate" data-required="true">eventStartDate</div><br>🕒 <strong>Time</strong>: <div data-type="variable" data-id="eventStartTime" data-required="true">eventStartTime</div><br>📍 <strong>Location</strong>: <div data-type="variable" data-id="eventLocation" data-required="true">eventLocation</div></p><p class="mly-relative">Here’s your QR code for seamless check-in:</p><p class="mly-relative"><div data-type="variable" data-id="qrcode" data-required="true">qrcode</div></p><p class="mly-relative">We look forward to seeing you there! Feel free to bring along a colleague or friend who’d enjoy this too.</p><p class="mly-relative">If you need to make any changes to your RSVP, click below:</p><div data-text="Update my RSVP" data-url="eventLink" data-is-url-variable="true" data-alignment="left" data-variant="filled" data-border-radius="round" data-button-color="#000000" data-text-color="rgb(255, 255, 255)" data-padding-top="10" data-padding-right="32" data-padding-bottom="10" data-padding-left="32" data-type="button"></div><p class="mly-relative">Looking forward to seeing you at <div data-type="variable" data-id="eventName" data-required="true">eventName</div>!</p>`,
		type: 'doc',
		content: [
			{
				type: 'paragraph',
				attrs: {showIfKey: null, textAlign: 'left'},
				content: [
					{type: 'text', text: 'Hi '},
					{
						type: 'variable',
						attrs: {
							id: 'firstName',
							label: null,
							fallback: null,
							required: true,
						},
					},
					{type: 'text', text: ','},
				],
			},
			{
				type: 'paragraph',
				attrs: {showIfKey: null, textAlign: 'left'},
				content: [
					{
						type: 'text',
						text: "Thank you for registering! We're excited to confirm your attendance at ",
					},
					{
						type: 'variable',
						attrs: {
							id: 'eventName',
							label: null,
							fallback: null,
							required: true,
						},
					},
					{type: 'text', text: '!'},
				],
			},
			{
				type: 'heading',
				attrs: {level: 3, showIfKey: null, textAlign: 'left'},
				content: [{type: 'text', text: 'Event Details:'}],
			},
			{
				type: 'paragraph',
				attrs: {showIfKey: null, textAlign: 'left'},
				content: [
					{type: 'text', text: '📅 '},
					{type: 'text', text: 'Date', marks: [{type: 'bold'}]},
					{type: 'text', text: ': '},
					{
						type: 'variable',
						attrs: {
							id: 'eventStartDate',
							label: null,
							fallback: null,
							required: true,
						},
					},
					{type: 'hardBreak'},
					{type: 'text', text: '🕒 '},
					{type: 'text', text: 'Time', marks: [{type: 'bold'}]},
					{type: 'text', text: ': '},
					{
						type: 'variable',
						attrs: {
							id: 'eventStartTime',
							label: null,
							fallback: null,
							required: true,
						},
					},
					{type: 'hardBreak'},
					{type: 'text', text: '📍 '},
					{type: 'text', text: 'Location', marks: [{type: 'bold'}]},
					{type: 'text', text: ': '},
					{
						type: 'variable',
						attrs: {
							id: 'eventLocation',
							label: null,
							fallback: null,
							required: true,
						},
					},
				],
			},
			{
				type: 'paragraph',
				attrs: {showIfKey: null, textAlign: 'left'},
				content: [
					{type: 'text', text: 'Here’s your QR code for seamless check-in:'},
				],
			},
			{
				type: 'paragraph',
				attrs: {showIfKey: null, textAlign: 'left'},
				content: [
					{
						type: 'variable',
						attrs: {id: 'qrcode', label: null, fallback: null, required: true},
					},
					{type: 'text', text: ' '},
				],
			},
			{
				type: 'paragraph',
				attrs: {showIfKey: null, textAlign: 'left'},
				content: [
					{
						type: 'text',
						text: 'We look forward to seeing you there! Feel free to bring along a colleague or friend who’d enjoy this too.',
					},
				],
			},
			{
				type: 'paragraph',
				attrs: {showIfKey: null, textAlign: 'left'},
				content: [
					{
						type: 'text',
						text: 'If you need to make any changes to your RSVP, click below:',
					},
				],
			},
			{
				type: 'button',
				attrs: {
					url: 'eventLink',
					text: 'Update my RSVP',
					variant: 'filled',
					alignment: 'left',
					showIfKey: null,
					textColor: 'rgb(255, 255, 255)',
					paddingTop: 10,
					buttonColor: '#000000',
					paddingLeft: 32,
					borderRadius: 'round',
					paddingRight: 32,
					isUrlVariable: true,
					paddingBottom: 10,
					isTextVariable: false,
				},
			},
			{
				type: 'paragraph',
				attrs: {showIfKey: null, textAlign: 'left'},
				content: [
					{type: 'text', text: 'Looking forward to seeing you at '},
					{
						type: 'variable',
						attrs: {
							id: 'eventName',
							label: null,
							fallback: null,
							required: true,
						},
					},
				],
			},
		],
	},
}

const postEventPreFill: EmailTemplatePrefill = {
	body: '<p class="mly-relative">Hi <div data-type="variable" data-id="firstName" data-required="true">firstName</div>,</p><p class="mly-relative">Thank you for being part of <div data-type="variable" data-id="eventName" data-required="true">eventName</div>! We hope you had a great time and made some meaningful connections.</p><p class="mly-relative">If you’d like to stay updated on future events, opportunities, or just stay in touch—feel free to reply or follow us.</p><p class="mly-relative">We’d also love your feedback if you have a minute:</p><div data-text="Add feedback link here" data-url="" data-alignment="left" data-variant="filled" data-border-radius="round" data-button-color="#000000" data-text-color="#ffffff" data-padding-top="10" data-padding-right="32" data-padding-bottom="10" data-padding-left="32" data-type="button"></div><p class="mly-relative">Hope to see you again soon!</p><p class="mly-relative">Looking forward to seeing you there!</p>',
	rawBody: {
		html: '<p class="mly-relative">Hi <div data-type="variable" data-id="firstName" data-required="true">firstName</div>,</p><p class="mly-relative">Thank you for being part of <div data-type="variable" data-id="eventName" data-required="true">eventName</div>! We hope you had a great time and made some meaningful connections.</p><p class="mly-relative">If you’d like to stay updated on future events, opportunities, or just stay in touch—feel free to reply or follow us.</p><p class="mly-relative">We’d also love your feedback if you have a minute:</p><div data-text="Add feedback link here" data-url="" data-alignment="left" data-variant="filled" data-border-radius="round" data-button-color="#000000" data-text-color="#ffffff" data-padding-top="10" data-padding-right="32" data-padding-bottom="10" data-padding-left="32" data-type="button"></div><p class="mly-relative">Hope to see you again soon!</p><p class="mly-relative">Looking forward to seeing you there!</p>',
		type: 'doc',
		content: [
			{
				type: 'paragraph',
				attrs: {showIfKey: null, textAlign: 'left'},
				content: [
					{text: 'Hi ', type: 'text'},
					{
						type: 'variable',
						attrs: {
							id: 'firstName',
							label: null,
							fallback: null,
							required: true,
						},
					},
					{text: ',', type: 'text'},
				],
			},
			{
				type: 'paragraph',
				attrs: {showIfKey: null, textAlign: 'left'},
				content: [
					{text: 'Thank you for being part of ', type: 'text'},
					{
						type: 'variable',
						attrs: {
							id: 'eventName',
							label: null,
							fallback: null,
							required: true,
						},
					},
					{
						text: '! We hope you had a great time and made some meaningful connections.',
						type: 'text',
					},
				],
			},
			{
				type: 'paragraph',
				attrs: {showIfKey: null, textAlign: 'left'},
				content: [
					{
						text: 'If you’d like to stay updated on future events, opportunities, or just stay in touch—feel free to reply or follow us.',
						type: 'text',
					},
				],
			},
			{
				type: 'paragraph',
				attrs: {showIfKey: null, textAlign: 'left'},
				content: [
					{
						text: 'We’d also love your feedback if you have a minute:',
						type: 'text',
					},
				],
			},
			{
				type: 'button',
				attrs: {
					url: '',
					text: 'Add feedback link here',
					variant: 'filled',
					alignment: 'left',
					showIfKey: null,
					textColor: '#ffffff',
					paddingTop: 10,
					buttonColor: '#000000',
					paddingLeft: 32,
					borderRadius: 'round',
					paddingRight: 32,
					isUrlVariable: false,
					paddingBottom: 10,
					isTextVariable: false,
				},
			},
			{
				type: 'paragraph',
				attrs: {showIfKey: null, textAlign: 'left'},
				content: [{text: 'Hope to see you again soon!', type: 'text'}],
			},
			{
				type: 'paragraph',
				attrs: {showIfKey: null, textAlign: 'left'},
				content: [{text: 'Looking forward to seeing you there!', type: 'text'}],
			},
		],
	},
}

const reminderPreFill: EmailTemplatePrefill = {
	body: `<p class="mly-relative">Hi <div data-type="variable" data-id="firstName" data-required="true">firstName</div>,</p><p class="mly-relative">Thanks again for confirming your attendance. We’re looking forward to seeing you at <div data-type="variable" data-id="eventName" data-required="true">eventName</div>!</p><h3 class="mly-relative">Event Details:</h3><p class="mly-relative">📅 <strong>Date</strong>: <div data-type="variable" data-id="eventStartDate" data-required="true">eventStartDate</div><br>🕒 <strong>Time</strong>: <div data-type="variable" data-id="eventStartTime" data-required="true">eventStartTime</div><br>📍 <strong>Location</strong>: <div data-type="variable" data-id="eventLocation" data-required="true">eventLocation</div></p><p class="mly-relative">Here's your QR code for seamless check-in</p><p class="mly-relative"><div data-type="variable" data-id="qrcode" data-required="true">qrcode</div> </p><p class="mly-relative">If your plans change, you can always update your RSVP here:</p><div data-text="Update my RSVP" data-url="eventLink" data-is-url-variable="true" data-alignment="left" data-variant="filled" data-border-radius="round" data-button-color="#000000" data-text-color="rgb(255, 255, 255)" data-padding-top="10" data-padding-right="32" data-padding-bottom="10" data-padding-left="32" data-type="button"></div><p class="mly-relative">Feel free to bring along a colleague or friend who’d enjoy this too.</p><p class="mly-relative">Looking forward to seeing you there!</p>`,
	rawBody: {
		html: `<p class="mly-relative">Hi <div data-type="variable" data-id="firstName" data-required="true">firstName</div>,</p><p class="mly-relative">Thanks again for confirming your attendance. We’re looking forward to seeing you at <div data-type="variable" data-id="eventName" data-required="true">eventName</div>!</p><h3 class="mly-relative">Event Details:</h3><p class="mly-relative">📅 <strong>Date</strong>: <div data-type="variable" data-id="eventStartDate" data-required="true">eventStartDate</div><br>🕒 <strong>Time</strong>: <div data-type="variable" data-id="eventStartTime" data-required="true">eventStartTime</div><br>📍 <strong>Location</strong>: <div data-type="variable" data-id="eventLocation" data-required="true">eventLocation</div></p><p class="mly-relative">Here's your QR code for seamless check-in</p><p class="mly-relative"><div data-type="variable" data-id="qrcode" data-required="true">qrcode</div> </p><p class="mly-relative">If your plans change, you can always update your RSVP here:</p><div data-text="Update my RSVP" data-url="eventLink" data-is-url-variable="true" data-alignment="left" data-variant="filled" data-border-radius="round" data-button-color="#000000" data-text-color="rgb(255, 255, 255)" data-padding-top="10" data-padding-right="32" data-padding-bottom="10" data-padding-left="32" data-type="button"></div><p class="mly-relative">Feel free to bring along a colleague or friend who’d enjoy this too.</p><p class="mly-relative">Looking forward to seeing you there!</p>`,
		type: 'doc',
		content: [
			{
				type: 'paragraph',
				attrs: {showIfKey: null, textAlign: 'left'},
				content: [
					{type: 'text', text: 'Hi '},
					{
						type: 'variable',
						attrs: {
							id: 'firstName',
							label: null,
							fallback: null,
							required: true,
						},
					},
					{type: 'text', text: ','},
				],
			},
			{
				type: 'paragraph',
				attrs: {showIfKey: null, textAlign: 'left'},
				content: [
					{
						type: 'text',
						text: 'Thanks again for confirming your attendance. We’re looking forward to seeing you at ',
					},
					{
						type: 'variable',
						attrs: {
							id: 'eventName',
							label: null,
							fallback: null,
							required: true,
						},
					},
					{type: 'text', text: '!'},
				],
			},
			{
				type: 'heading',
				attrs: {level: 3, showIfKey: null, textAlign: 'left'},
				content: [{type: 'text', text: 'Event Details:'}],
			},
			{
				type: 'paragraph',
				attrs: {showIfKey: null, textAlign: 'left'},
				content: [
					{type: 'text', text: '📅 '},
					{type: 'text', text: 'Date', marks: [{type: 'bold'}]},
					{type: 'text', text: ': '},
					{
						type: 'variable',
						attrs: {
							id: 'eventStartDate',
							label: null,
							fallback: null,
							required: true,
						},
					},
					{type: 'hardBreak'},
					{type: 'text', text: '🕒 '},
					{type: 'text', text: 'Time', marks: [{type: 'bold'}]},
					{type: 'text', text: ': '},
					{
						type: 'variable',
						attrs: {
							id: 'eventStartTime',
							label: null,
							fallback: null,
							required: true,
						},
					},
					{type: 'hardBreak'},
					{type: 'text', text: '📍 '},
					{type: 'text', text: 'Location', marks: [{type: 'bold'}]},
					{type: 'text', text: ': '},
					{
						type: 'variable',
						attrs: {
							id: 'eventLocation',
							label: null,
							fallback: null,
							required: true,
						},
					},
				],
			},
			{
				type: 'paragraph',
				attrs: {showIfKey: null, textAlign: 'left'},
				content: [
					{type: 'text', text: "Here's your QR code for seamless check-in"},
				],
			},
			{
				type: 'paragraph',
				attrs: {showIfKey: null, textAlign: 'left'},
				content: [
					{
						type: 'variable',
						attrs: {id: 'qrcode', label: null, fallback: null, required: true},
					},
					{type: 'text', text: ' '},
				],
			},
			{
				type: 'paragraph',
				attrs: {showIfKey: null, textAlign: 'left'},
				content: [
					{
						type: 'text',
						text: 'If your plans change, you can always update your RSVP here:',
					},
				],
			},
			{
				type: 'button',
				attrs: {
					url: 'eventLink',
					text: 'Update my RSVP',
					variant: 'filled',
					alignment: 'left',
					showIfKey: null,
					textColor: 'rgb(255, 255, 255)',
					paddingTop: 10,
					buttonColor: '#000000',
					paddingLeft: 32,
					borderRadius: 'round',
					paddingRight: 32,
					isUrlVariable: true,
					paddingBottom: 10,
					isTextVariable: false,
				},
			},
			{
				type: 'paragraph',
				attrs: {showIfKey: null, textAlign: 'left'},
				content: [
					{
						type: 'text',
						text: 'Feel free to bring along a colleague or friend who’d enjoy this too.',
					},
				],
			},
			{
				type: 'paragraph',
				attrs: {showIfKey: null, textAlign: 'left'},
				content: [{type: 'text', text: 'Looking forward to seeing you there!'}],
			},
		],
	},
}

export function getTemplatePrefillForType(type: TemplateType) {
	switch (type) {
		case TemplateType.REMINDER:
			return reminderPreFill
		case TemplateType.FOLLOW_UP:
			return followupPreFill
		case TemplateType.INVITATION:
			return invitationPreFill
		case TemplateType.POST_EVENT:
			return postEventPreFill
		case TemplateType.WAITLIST:
			return waitlistPreFill
		case TemplateType.APPROVED:
			return approvedPreFill
		case TemplateType.REJECTED:
			return rejectedPreFill
		case TemplateType.CONFIRMATION:
			return confirmationPreFill
		default:
			return invitationPreFill
	}
}
