import {type Event} from '@prisma/client'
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

type EventCancelledProps = {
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
}

export function EventCancelledEmail({event}: EventCancelledProps) {
	const year = new Date().getFullYear()
	const eventUrl = getEventPublicUrl({
		eventId: event.id,
		clientSlug: event.client.slug,
		externalUrl: event.externalLandingPageUrl,
	})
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
			<Preview>Event Cancelled: {event.title}</Preview>
			<Body style={main}>
				<Container style={container}>
					<Section style={logoContainer}>
						<Img
							src="https://res.cloudinary.com/dkslekzyh/image/upload/v1730997819/localista_xlot2m.png"
							width="256"
							alt="Localista"
						/>
					</Section>
					<Heading style={h1}>{event.title} was cancelled</Heading>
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
						We're sorry, but the event {event.title} has been cancelled by the
						host.
					</Text>

					<Section style={eventLinkContainer}>
						<Link href={eventUrl} style={{...buttonStyle, textAlign: 'center'}}>
							Click here to view the event details.
						</Link>
					</Section>

					<Section>
						<Row style={footerLogos}>
							<Column style={{width: '66%'}}>
								<Img
									src="https://res.cloudinary.com/dkslekzyh/image/upload/v1730997819/localista_xlot2m.png"
									width="256"
									alt="Localista"
									style={{marginTop: '32px'}}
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

const logoContainer = {
	marginTop: '32px',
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
