import {type Event, Rsvp} from '@prisma/client'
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
		client: {slug: string}
	} & {
		image: {
			id: string
			variants: {url: string}[]
		} | null
	}
	qrCodeUrl: string | null
	token?: string
}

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
	const startDateString = format(startDate, 'MMMM d, yyyy h:mm a')
	const endDate = toZonedTime(event.endDate, event.timezone)
	const sameDay = isSameDay(startDate, endDate)
	const endDateString = format(
		endDate,
		sameDay ? 'h:mm a' : 'MMMM d, yyyy h:mm a',
	)

	return (
		<Html>
			<Head />
			<Preview>
				{rsvp === Rsvp.YES
					? "We can't wait to see you!"
					: rsvp === Rsvp.NO
						? "We're sorry you can't make it..."
						: 'We hope you can make it!'}
			</Preview>
			<Body style={main}>
				<Container style={container}>
					<Section style={logoContainer}>
						<Img
							src="https://res.cloudinary.com/dkslekzyh/image/upload/v1722619915/localista_hmri6z.jpg"
							width="256"
							alt="Localista"
						/>
					</Section>
					<Heading style={h1}>
						{rsvp === Rsvp.YES
							? `We can't wait to see you at ${event.title}!`
							: rsvp === Rsvp.NO
								? `We're sorry you can't make it to ${event.title}...`
								: `We hope you can make it to ${event.title}!`}
					</Heading>
					{event.image?.variants[0]?.url ? (
						<Img src={event.image.variants[0].url} alt={event.title} />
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
							? 'We are excited to have you at our event. Please present the QR code below to the host.'
							: rsvp === Rsvp.NO
								? "We are sorry you can't make it to our event."
								: 'Please RSVP to our event when you get a chance.'}
					</Text>
					{qrCodeUrl ? (
						<Section style={qrCodeContainer}>
							<Img src={qrCodeUrl} style={qrCode} />
						</Section>
					) : null}
					<Text>
						<Link href={eventUrl} style={buttonStyle}>
							Click here to view the event details.
						</Link>
					</Text>

					<Section>
						<Row style={footerLogos}>
							<Column style={{width: '66%'}}>
								<Img
									src="https://res.cloudinary.com/dkslekzyh/image/upload/v1722619915/localista_hmri6z.jpg"
									width="256"
									alt="Localista"
								/>
							</Column>
						</Row>
					</Section>

					<Section>
						<Row>
							<Column>
								<Link
									style={footerLink}
									href="https://www.localista.ai"
									target="_blank"
									rel="noopener noreferrer"
								>
									Our Website
								</Link>
								&nbsp;&nbsp;&nbsp;|&nbsp;&nbsp;&nbsp;
								<Link
									style={footerLink}
									href="mailto:lucien@localista.club"
									target="_blank"
									rel="noopener noreferrer"
								>
									Contact Us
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
							©{year} Localista, All rights reserved.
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

const footerLogos = {
	marginBottom: '32px',
	paddingLeft: '8px',
	paddingRight: '8px',
	width: '100%',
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

// inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:!outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary !text-white shadow hover:bg-primary/90
const buttonStyle = {
	display: 'inline-flex',
	alignItems: 'center',
	justifyContent: 'center',
	borderRadius: '0.375rem',
	fontSize: '1.25rem',
	fontWeight: '600',
	background: '#EA570C',
	color: '#ffffff',
	padding: '0.5rem 1rem',
	width: '100%',
}

const container = {
	background: '#ffffff',
	margin: '0 auto',
	padding: '0px 20px',
}

const logoContainer = {
	marginTop: '32px',
}

const h1 = {
	color: '#1d1c1d',
	fontSize: '36px',
	fontWeight: '700',
	margin: '30px 0',
	padding: '0',
	lineHeight: '42px',
}

const heroText = {
	fontSize: '20px',
	lineHeight: '28px',
	marginBottom: '30px',
}

const socialMediaIcon = {
	display: 'inline',
	marginLeft: '32px',
}
