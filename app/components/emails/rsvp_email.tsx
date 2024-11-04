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
import {getEventPublicUrl} from '~/utils/misc'

type RsvpEmailProps = {
	rsvp: Rsvp
	event: Pick<Event, 'id' | 'title' | 'externalLandingPageUrl'> & {
		client: {slug: string}
	}
	token?: string
}

export function RsvpEmail({rsvp, event, token}: RsvpEmailProps) {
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
					<Text style={heroText}>
						{rsvp === Rsvp.YES
							? 'We are excited to have you at our event.'
							: rsvp === Rsvp.NO
								? "We are sorry you can't make it to our event."
								: 'Please RSVP to our event when you get a chance.'}
					</Text>
					<Text>
						<Link href={eventUrl}>Click here to view the event details.</Link>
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

const main = {
	background: '#ffffff',
	margin: '0 auto',
	fontFamily:
		"-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue', sans-serif",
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
