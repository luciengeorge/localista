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
import {match} from 'ts-pattern'

export function VerificationEmail({
	verificationCode,
	onboardingUrl,
	type,
}: {
	verificationCode: string
	onboardingUrl: string
	type: 'onboarding' | 'signup'
}) {
	const year = new Date().getFullYear()
	return (
		<Html>
			<Head />
			<Preview>Confirm your email address</Preview>
			<Body style={main}>
				<Container style={container}>
					<Section style={logoContainer}>
						<Img
							src="https://res.cloudinary.com/dkslekzyh/image/upload/v1730997819/localista_xlot2m.png"
							width="256"
							alt="Localista"
						/>
					</Section>
					<Heading style={h1}>Verify your email address</Heading>
					<Text style={heroText}>
						You are one step away from joining Localista! Please verify your
						email
					</Text>
					{match(type)
						.with('signup', () => (
							<>
								<Text style={heroText}>
									Your confirmation code is below - enter it in your open
									browser window and we'll help you get signed in.
								</Text>
								<Text>
									<Link href={onboardingUrl} style={{color: '#EA570C'}}>
										Or simply click here to verify your email
									</Link>
								</Text>

								<Section style={codeContainer}>
									<Text style={code}>{verificationCode}</Text>
								</Section>
							</>
						))
						.with('onboarding', () => (
							<Text>
								<Section style={codeContainer}>
									<Text style={code}>{verificationCode}</Text>
								</Section>
								<Link href={onboardingUrl} style={primaryCta}>
									Verify my email
								</Link>
							</Text>
						))
						.run()}

					<Text style={text}>
						If you didn't request this email, there's nothing to worry about,
						you can safely ignore it.
					</Text>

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

const socialMediaIcon = {
	display: 'inline',
	marginLeft: '32px',
}

const codeContainer = {
	background: 'rgba(0,0,0,.05)',
	borderRadius: '4px',
	margin: '16px auto 14px',
	verticalAlign: 'middle',
	width: '280px',
}

const primaryCta = {
	backgroundColor: '#EA570C',
	color: '#ffffff',
	height: '36px',
	display: 'flex',
	alignItems: 'center',
	justifyContent: 'center',
	borderRadius: '6px',
	fontSize: '14px',
}

const code = {
	color: '#000',
	display: 'inline-block',
	fontFamily: 'HelveticaNeue-Bold',
	fontSize: '32px',
	fontWeight: 700,
	letterSpacing: '6px',
	lineHeight: '40px',
	paddingBottom: '8px',
	paddingTop: '8px',
	margin: '0 auto',
	width: '100%',
	textAlign: 'center' as const,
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

const text = {
	color: '#000',
	fontSize: '14px',
	lineHeight: '24px',
}
