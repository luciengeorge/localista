import {Column, Img, Link, Row, Section, Text} from '@react-email/components'

export function EmailFooter({french = false}: {french?: boolean}) {
	const year = new Date().getFullYear()
	return (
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
										width="24"
										height="24"
										alt="icon"
										style={socialMediaIcon}
									/>
								</Link>
							</Column>
							<Column>
								<Link href="https://www.linkedin.com/company/localista-club">
									<Img
										src="https://res.cloudinary.com/dkslekzyh/image/upload/v1728936615/x7dmr1yynk96djbweiot.png"
										width="24"
										height="24"
										alt="icon"
										style={socialMediaIcon}
									/>
								</Link>
							</Column>
							<Column>
								<Link href="https://x.com/localista_club">
									<Img
										src="https://res.cloudinary.com/dkslekzyh/image/upload/v1728936655/egtjctaz2prvjxaa20qo.png"
										width="24"
										height="24"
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

const socialMediaIcon = {
	display: 'inline',
	marginLeft: '4px',
}
