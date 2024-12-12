import {type Client, type Event, Rsvp} from '@prisma/client'
import {
	Body,
	Column,
	Container,
	Head,
	Heading,
	Html,
	Img,
	Link,
	Preview,
	Row,
	Section,
	Text,
} from '@react-email/components'
import {format, isSameDay} from 'date-fns'
import {toZonedTime} from 'date-fns-tz'
import {fr} from 'date-fns/locale'
import {getEventPublicUrl} from '~/utils/misc'
import {LocalistaEnvelope} from '../icons/localista_envelope'

type RsvpEmailProps = {
	rsvp: Rsvp
	event: Pick<
		Event,
		| 'id'
		| 'title'
		| 'externalLandingPageUrl'
		| 'startDate'
		| 'endDate'
		| 'timezone'
	> & {
		client: Pick<Client, 'id' | 'slug'>
	} & {
		image: {
			id: string
			variants: {url: string}[]
		} | null
	}
	qrCodeUrl: string | null
	token?: string
}

const HARMONY_HOME_CLIENT_ID = 'cm4cw7v4k000nryg9ivwowqiz'
const HARMONY_HOME_TEST_EVENT_ID = 'cm4l67y6201bbmxacw2gfhgrz'

export function RsvpEmail({rsvp, event, token, qrCodeUrl}: RsvpEmailProps) {
	const year = new Date().getFullYear()
	const searchParams = new URLSearchParams({
		token: token || '',
	})
	const eventUrl = [
		getEventPublicUrl({
			eventId: event.id,
			clientSlug: event.client.slug,
			externalUrl: event.externalLandingPageUrl,
		}),
		searchParams.toString(),
	].join('?')
	const startDate = toZonedTime(event.startDate, event.timezone)
	const french =
		event.client.id === HARMONY_HOME_CLIENT_ID ||
		event.id === HARMONY_HOME_TEST_EVENT_ID
	const startDateString = format(startDate, 'MMMM d, yyyy h:mm a', {
		locale: french ? fr : undefined,
	})
	const endDate = toZonedTime(event.endDate, event.timezone)
	const sameDay = isSameDay(startDate, endDate)
	const endDateString = format(
		endDate,
		sameDay ? 'h:mm a' : 'MMMM d, yyyy h:mm a',
		{locale: french ? fr : undefined},
	)

	return (
		<Html>
			<Head />
			<Preview>
				{rsvp === Rsvp.YES
					? french
						? "Nous avons hâte de vous voir à l'événement!"
						: "We can't wait to see you!"
					: rsvp === Rsvp.NO
						? french
							? "Nous sommes désolés que vous ne puissiez pas assister à l'évènement..."
							: "We're sorry you can't make it..."
						: french
							? "Nous espérons que vous pourrez venir à l'événement"
							: 'We hope you can make it!'}
			</Preview>
			<Body style={main}>
				<Container style={container}>
					<Heading style={h1}>
						{rsvp === Rsvp.YES
							? french
								? `Nous avons hâte de vous voir à l'événement ${event.title}!`
								: `We can't wait to see you at ${event.title}!`
							: rsvp === Rsvp.NO
								? french
									? `Nous sommes désolés que vous ne puissiez pas assister à l'évènement ${event.title}...`
									: `We're sorry you can't make it to ${event.title}...`
								: french
									? `Nous espérons que vous pourrez assister à l'événement ${event.title}!`
									: `We hope you can make it to ${event.title}!`}
					</Heading>
					{event.image?.variants[0]?.url ? (
						<Img
							src={event.image.variants[0].url}
							alt={event.title}
							style={imageStyle}
						/>
					) : (
						<Section style={imageContainer}>
							<LocalistaEnvelope />
						</Section>
					)}
					<Text>
						{startDateString} - {endDateString}
					</Text>
					<Text style={heroText}>
						{rsvp === Rsvp.YES
							? french
								? 'Nous sommes ravis de vous compter parmi nous lors de notre événement. Veuillez présenter le code QR ci-dessous à l’hôte quand vous arrivez.'
								: 'We are excited to have you at our event. Please present the QR code below to the host.'
							: rsvp === Rsvp.NO
								? french
									? "Nous sommes désolés que vous ne puissiez pas être présent à notre événement. Vous pouvez mettre à jour votre statut directement sur la page de l'événement à tout moment."
									: "We are sorry you can't make it to our event."
								: french
									? "Vous pouvez mettre à jour votre statut directement sur la page de l'événement à tout moment."
									: 'Please RSVP to our event when you get a chance.'}
					</Text>
					{qrCodeUrl && rsvp === Rsvp.YES ? (
						<Section style={qrCodeContainer}>
							<Img src={qrCodeUrl} style={qrCode} />
						</Section>
					) : null}

					<Section style={eventLinkContainer}>
						<Link href={eventUrl} style={{...buttonStyle, textAlign: 'center'}}>
							{french
								? "Cliquez ici pour voir les détails de l'événement."
								: 'Click here to view the event details'}
						</Link>
					</Section>

					<Section style={{marginTop: '32px'}}>
						<Row>
							<Column>
								<Link
									style={footerLink}
									href="https://www.localista.ai"
									target="_blank"
									rel="noopener noreferrer"
								>
									{french ? 'Notre site web' : 'Our Website'}
								</Link>
								&nbsp;&nbsp;&nbsp;|&nbsp;&nbsp;&nbsp;
								<Link
									style={footerLink}
									href="mailto:lucien@localista.club"
									target="_blank"
									rel="noopener noreferrer"
								>
									{french ? 'Contactez-nous' : 'Contact Us'}
								</Link>
							</Column>
							<Column>
								<Section>
									<Row>
										<Column>
											<Link href="https://www.instagram.com/localista.club/">
												<Img
													src="https://res.cloudinary.com/dkslekzyh/image/upload/v1728936564/nubr0b8netlwerciz54i.png"
													width="32"
													height="32"
													alt="icon"
													style={socialMediaIcon}
												/>
											</Link>
										</Column>
										<Column>
											<Link href="https://www.linkedin.com/company/localista-club">
												<Img
													src="https://res.cloudinary.com/dkslekzyh/image/upload/v1728936615/x7dmr1yynk96djbweiot.png"
													width="32"
													height="32"
													alt="icon"
													style={socialMediaIcon}
												/>
											</Link>
										</Column>
										<Column>
											<Link href="https://x.com/localista_club">
												<Img
													src="https://res.cloudinary.com/dkslekzyh/image/upload/v1728936655/egtjctaz2prvjxaa20qo.png"
													width="32"
													height="32"
													alt="icon"
													style={socialMediaIcon}
												/>
											</Link>
										</Column>
									</Row>
								</Section>
							</Column>
						</Row>
						<Text style={footerText}>
							©{year} Localista,{' '}
							{french ? 'Tous droits réservés' : 'All rights reserved'}
						</Text>
					</Section>
				</Container>
			</Body>
		</Html>
	)
}

const footerText = {
	fontSize: '12px',
	color: '#b7b7b7',
	lineHeight: '15px',
	textAlign: 'left' as const,
	marginBottom: '50px',
}

const footerLink = {
	color: '#b7b7b7',
	textDecoration: 'underline',
}

const qrCodeContainer = {
	display: 'flex',
	alignItems: 'center',
	justifyContent: 'center',
	flexDirection: 'column' as const,
	width: '100%',
}

const qrCode = {
	width: '300px',
	height: '300px',
}

const imageContainer = {
	width: '100%',
	height: '300px',
	background: '#f5f5f5',
	borderRadius: '8px',
	display: 'flex',
	alignItems: 'center',
	justifyContent: 'center',
}

const main = {
	background: '#ffffff',
	margin: '0 auto',
	fontFamily:
		"-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue', sans-serif",
}

const eventLinkContainer = {
	display: 'flex',
	alignItems: 'center',
	justifyContent: 'center',
}

const buttonStyle = {
	display: 'inline-flex',
	alignItems: 'center',
	justifyContent: 'center',
	borderRadius: '0.375rem',
	fontSize: '16px',
	fontWeight: '600',
	background: '#000000',
	color: '#ffffff',
	padding: '0.5rem 1rem',
}

const container = {
	background: '#ffffff',
	margin: '0 auto',
	padding: '0px 20px',
}

const h1 = {
	color: '#1d1c1d',
	fontSize: '28px',
	fontWeight: '700',
	margin: '30px 0',
	padding: '0',
	lineHeight: '42px',
}

const heroText = {
	fontSize: '16px',
	lineHeight: '28px',
	marginBottom: '30px',
}

const socialMediaIcon = {
	display: 'inline',
	marginLeft: '32px',
}

const imageStyle = {
	width: '60%',
	margin: '0 auto',
	height: 'auto',
}
