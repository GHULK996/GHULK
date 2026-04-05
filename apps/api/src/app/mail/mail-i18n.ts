type MailSection = Record<string, string>;
type MailDict = Record<string, MailSection>;

const translations: Record<string, MailDict> = {
  en: {
    footer: {
      brand: 'Banking Platform',
      footerRights: 'All rights reserved',
      footerDisclaimer: 'This is an automated message — please do not reply to this email.',
    },
    registrationConfirmation: {
      subject: 'We received your registration — Banking Platform',
      preheader: 'Your registration is under review.',
      headerTitle: 'Registration Received',
      greeting: 'Hi {fullName},',
      body: "Thank you for signing up for Banking Platform. We've received your registration and it is now pending review by our admin team.",
      statusLabel: 'Status',
      statusValue: 'Pending Review',
      whatNext: 'What happens next?',
      whatNextBody: "Our team will review your details and approve or decline your request. Once a decision is made you'll receive another email — if approved, it will include your passkey which you'll need to log in.",
      callout: 'Please do not reply to this email. If you have questions, contact our support team directly.',
    },
    newRegistrationAlert: {
      subjectPrefix: 'New Registration Pending —',
      preheaderSuffix: 'is waiting for approval.',
      headerTitle: 'New Registration Pending',
      body: 'A new user has registered and is awaiting your approval.',
      instructions: 'Please log in to the admin panel to review and approve or reject this request.',
      buttonLabel: 'Open Admin Panel',
      labelFullName: 'Full Name',
      labelEmail: 'Email',
      labelUsername: 'Username',
    },
    approvalWithPasskey: {
      subject: 'Your account has been approved — Banking Platform',
      preheader: 'Great news — your account is ready!',
      headerTitle: 'Account Approved!',
      greeting: 'Congratulations, {fullName}!',
      body: 'Your Banking Platform account has been approved. You can now log in using your username, password, and the passkey below.',
      labelUsername: 'Username',
      passkeyHeading: 'Your Passkey',
      callout: 'Save this passkey now — you will need it every time you log in. Do not share it with anyone.',
      loginInstructions: 'To log in you will need:',
      listUsername: 'Your username or email address',
      listPassword: 'Your password',
      listPasskey: 'This passkey',
      buttonLabel: 'Log In Now',
    },
    rejectionNotice: {
      subject: 'Your registration request — Banking Platform',
      preheader: 'An update regarding your registration.',
      headerTitle: 'Registration Update',
      greeting: 'Hello, {fullName},',
      body: 'Thank you for your interest in Banking Platform. After reviewing your registration request, we regret to inform you that we are unable to approve your account at this time.',
      callout: 'If you believe this decision was made in error, or if you have any questions, please contact our support team.',
    },
    manualAccountCreated: {
      subject: 'Your Banking Platform account is ready',
      preheader: 'An administrator has created an account for you.',
      headerTitle: 'Account Created',
      greeting: 'Hello, {fullName}!',
      body: 'An administrator has created a Banking Platform account for you. Use the credentials below to log in.',
      labelUsername: 'Username',
      labelEmail: 'Email',
      passkeyHeading: 'Your Passkey',
      callout: 'Save this passkey — you will need it every time you log in alongside your username and password.',
      buttonLabel: 'Log In Now',
    },
  },
  es: {
    footer: {
      brand: 'Plataforma Bancaria',
      footerRights: 'Todos los derechos reservados',
      footerDisclaimer: 'Este es un mensaje automático — por favor no respondas a este correo.',
    },
    registrationConfirmation: {
      subject: 'Recibimos tu registro — Plataforma Bancaria',
      preheader: 'Tu registro está en revisión.',
      headerTitle: 'Registro Recibido',
      greeting: 'Hola {fullName},',
      body: 'Gracias por registrarte en la Plataforma Bancaria. Hemos recibido tu registro y está pendiente de revisión por nuestro equipo de administración.',
      statusLabel: 'Estado',
      statusValue: 'Pendiente de Revisión',
      whatNext: '¿Qué sigue?',
      whatNextBody: 'Nuestro equipo revisará tus datos y aprobará o rechazará tu solicitud. Una vez tomada la decisión, recibirás otro correo — si es aprobado, incluirá tu clave de acceso que necesitarás para iniciar sesión.',
      callout: 'Por favor no respondas a este correo. Si tienes preguntas, contacta directamente a nuestro equipo de soporte.',
    },
    newRegistrationAlert: {
      subjectPrefix: 'Nuevo Registro Pendiente —',
      preheaderSuffix: 'está esperando aprobación.',
      headerTitle: 'Nuevo Registro Pendiente',
      body: 'Un nuevo usuario se ha registrado y está esperando tu aprobación.',
      instructions: 'Por favor inicia sesión en el panel de administración para revisar y aprobar o rechazar esta solicitud.',
      buttonLabel: 'Abrir Panel de Administración',
      labelFullName: 'Nombre Completo',
      labelEmail: 'Correo',
      labelUsername: 'Usuario',
    },
    approvalWithPasskey: {
      subject: 'Tu cuenta ha sido aprobada — Plataforma Bancaria',
      preheader: '¡Buenas noticias — tu cuenta está lista!',
      headerTitle: '¡Cuenta Aprobada!',
      greeting: '¡Felicitaciones, {fullName}!',
      body: 'Tu cuenta de Plataforma Bancaria ha sido aprobada. Ahora puedes iniciar sesión usando tu nombre de usuario, contraseña y la clave de acceso a continuación.',
      labelUsername: 'Usuario',
      passkeyHeading: 'Tu Clave de Acceso',
      callout: 'Guarda esta clave ahora — la necesitarás cada vez que inicies sesión. No la compartas con nadie.',
      loginInstructions: 'Para iniciar sesión necesitarás:',
      listUsername: 'Tu nombre de usuario o correo electrónico',
      listPassword: 'Tu contraseña',
      listPasskey: 'Esta clave de acceso',
      buttonLabel: 'Iniciar Sesión',
    },
    rejectionNotice: {
      subject: 'Tu solicitud de registro — Plataforma Bancaria',
      preheader: 'Una actualización sobre tu registro.',
      headerTitle: 'Actualización de Registro',
      greeting: 'Hola, {fullName},',
      body: 'Gracias por tu interés en la Plataforma Bancaria. Después de revisar tu solicitud de registro, lamentamos informarte que no podemos aprobar tu cuenta en este momento.',
      callout: 'Si crees que esta decisión fue un error, o si tienes alguna pregunta, contacta a nuestro equipo de soporte.',
    },
    manualAccountCreated: {
      subject: 'Tu cuenta de Plataforma Bancaria está lista',
      preheader: 'Un administrador ha creado una cuenta para ti.',
      headerTitle: 'Cuenta Creada',
      greeting: '¡Hola, {fullName}!',
      body: 'Un administrador ha creado una cuenta de Plataforma Bancaria para ti. Usa las credenciales a continuación para iniciar sesión.',
      labelUsername: 'Usuario',
      labelEmail: 'Correo',
      passkeyHeading: 'Tu Clave de Acceso',
      callout: 'Guarda esta clave — la necesitarás cada vez que inicies sesión junto con tu nombre de usuario y contraseña.',
      buttonLabel: 'Iniciar Sesión',
    },
  },
};

/**
 * Get a translated string for mail templates.
 * Key format: 'section.field'  e.g. 'approvalWithPasskey.subject'
 */
export function mailT(lang: string, key: string, args?: Record<string, string>): string {
  const dict = translations[lang] ?? translations['en'];
  const [section, field] = key.split('.');
  let result = dict[section]?.[field] ?? translations['en'][section]?.[field] ?? key;
  if (args) {
    result = result.replace(/\{(\w+)\}/g, (_, k) => args[k] ?? '');
  }
  return result;
}
