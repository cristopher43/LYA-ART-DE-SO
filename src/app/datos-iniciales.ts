import {
  Atencion,
  Clienta,
  ConfiguracionApp,
  ConfiguracionSitio,
  Consentimiento,
  FechaBloqueada,
  HorarioAtencion,
  ImagenGaleria,
  MovimientoSaldo,
  Pago,
  PreguntaFrecuente,
  ProgramaFidelizacion,
  Promocion,
  RegaloRecompensa,
  RegistroActividad,
  Reserva,
  Servicio,
  TarjetaFidelizacion,
  Testimonio,
} from './modelos';

export const CONFIGURACION_INICIAL: ConfiguracionSitio = {
  nombreMarca: 'Art de Soi',
  esNombreProvisional: false,
  telefonoWhatsapp: '56951887925',
  usuarioInstagram: '@lya.artdesoi',
  urlInstagram: 'https://www.instagram.com/lya.artdesoi/',
  direccion: 'Dirección del estudio por confirmar — Santiago, Chile',
  horarios: 'Horarios de atención por confirmar (Lunes a Sábado)',
  saludoPresentacion: 'Belleza que inspira. Cuidado consciente, higiene clínica y atención personalizada.',
  biografia:
    'Detrás de Art de Soi hay una cosmetóloga dedicada a realzar tu belleza natural mediante protocolos personalizados, higiene rigurosa y un espacio tranquilo pensado para desconectar y cuidarte.',
  certificaciones: [
    '[Formación profesional en Cosmetología — por completar con título verificable]',
    '[Certificación / Especialización en estética facial y cuidados de la piel — por confirmar]',
    '[Protocolos de bioseguridad e higiene en cabina]',
  ],
  politicas: [
    {
      titulo: 'Solicitud y confirmación',
      icono: 'calendar_month',
      contenido:
        'Puedes solicitar tu hora desde el sitio o por WhatsApp. La reserva queda solicitada hasta que el equipo revise la agenda y confirme la disponibilidad. El abono acordado asegura la hora.',
    },
    {
      titulo: 'Anticipación y modificaciones',
      icono: 'schedule',
      contenido:
        '[Política por definir: ej. avisar con al menos 24 horas de anticipación para reagendar o modificar la cita sin inconvenientes.]',
    },
    {
      titulo: 'Atrasos y cancelaciones',
      icono: 'event_busy',
      contenido:
        '[Política por definir: tiempo máximo de tolerancia por atraso y condiciones aplicables a cancelaciones tardías.]',
    },
    {
      titulo: 'Abonos y pagos manuales',
      icono: 'payments',
      contenido:
        'No existe pasarela de pago. El abono y el pago del servicio se realizan por transferencia o en cabina, y el equipo los registra y valida manualmente. Si pagas más que el valor acordado, el estudio revisa el excedente internamente y coordina contigo la devolución o su aplicación a una próxima atención, según lo acordado.',
    },
    {
      titulo: 'Consentimiento informado',
      icono: 'fact_check',
      contenido:
        'Antes de realizar cualquier servicio, nuestra especialista te entregará un consentimiento informado para que lo leas y lo firmes presencialmente. La firma queda guardada en tu ficha y es requisito previo a la atención.',
    },
    {
      titulo: 'Sellos, recompensas y regalos',
      icono: 'verified',
      contenido:
        'Los sellos se acreditan únicamente cuando la atención fue realizada y su pago fue validado por el equipo. Una recompensa pendiente debe entregarse antes de sumar nuevos sellos. Las recompensas pueden regalarse según las reglas acordadas y el equipo valida cada canje.',
    },
  ],
};

export const PROGRAMAS_INICIALES: ProgramaFidelizacion[] = [
  {
    idEspecialidad: 'unas',
    sufijoCodigo: 'UNA',
    nombre: 'Tarjeta Uñas',
    subtitulo: 'Manicure y tratamientos de uñas',
    visitasRequeridas: 6,
    tituloRecompensa: 'Regalo o beneficio especial en Uñas (editable)',
    descripcionRecompensa:
      'Al completar tus visitas en servicios de uñas podrás acceder al beneficio configurado por el estudio.',
    categoriasIncluidas: ['unas'],
  },
  {
    idEspecialidad: 'faciales',
    sufijoCodigo: 'FAC',
    nombre: 'Tarjeta Tratamientos Faciales',
    subtitulo: 'Limpieza, hidratación, exfoliación y antiedad',
    visitasRequeridas: 6,
    tituloRecompensa: 'Beneficio especial en Tratamiento Facial (editable)',
    descripcionRecompensa:
      'Acumula visitas en tratamientos faciales y desbloquea tu recompensa configurada por el estudio.',
    categoriasIncluidas: ['faciales'],
  },
  {
    idEspecialidad: 'masajes',
    sufijoCodigo: 'MAS',
    nombre: 'Tarjeta Masajes',
    subtitulo: 'Masajes faciales y corporales',
    visitasRequeridas: 6,
    tituloRecompensa: 'Sesión o beneficio especial en Masajes (editable)',
    descripcionRecompensa:
      'Programa independiente para tus sesiones de masajes faciales y corporales.',
    categoriasIncluidas: ['masajes'],
  },
  {
    idEspecialidad: 'belleza',
    sufijoCodigo: 'BEL',
    nombre: 'Tarjeta Belleza',
    subtitulo: 'Maquillaje y tratamientos de pestañas',
    visitasRequeridas: 6,
    tituloRecompensa: 'Beneficio especial en Belleza (editable)',
    descripcionRecompensa:
      'Tarjeta compartida entre atenciones de maquillaje y tratamientos de pestañas.',
    categoriasIncluidas: ['maquillaje', 'pestanas'],
    avisoCompartido:
      'Programa compartido entre Maquillaje y Pestañas (sujeto a confirmación definitiva del estudio).',
  },
];

export const SERVICIOS_INICIALES: Servicio[] = [
  {
    id: 'srv-facial-limpieza',
    nombre: 'Limpieza facial profunda',
    categoria: 'faciales',
    especialidadFidelizacion: 'faciales',
    descripcionCorta:
      'Higiene completa con extracción suave, vapor ozono y mascarilla calmante para purificar los poros.',
    descripcionCompleta:
      'Un ritual de renovación diseñado para purificar los poros en profundidad, retirar impurezas acumuladas y devolver luminosidad al rostro con técnicas manuales delicadas y activos calmantes.',
    beneficios: [
      'Oxigenación y descongestión de poros cuidando la barrera cutánea.',
      'Textura más suave, uniforme y luminosa.',
      'Mejor absorción de tu rutina diaria de cuidado facial.',
    ],
    duracionTexto: '[Duración por definir]',
    precioTexto: '[Precio por definir]',
    cuidadoPrevio:
      'Asistir idealmente con el rostro limpio y evitar exfoliantes químicos o retinoides 48 horas antes.',
    cuidadoPosterior:
      'Usar protector solar FPS 50+ diariamente, mantener hidratación y evitar sol directo o saunas por 24 horas.',
    imagenUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBPdGh_gvda3Dl5M2y4WsOY1ce4ElvPOfHLtIS8qB6RJHsQK_KciHXJap22HDlNQO9f5y12xbrlB4Yp__YVxd9Umdww9VTvilwZk2WDnmfrHjFRq0cl4KkCFlUQmDlY3E9zD1ljfT1gKjB_uqHK4S_HPHJZT3yaauuh25Cl-p0vtnIqjBKI5ZKdSiYas-yS4hpUY_T1QRG1mSQNZXIZ9_qHy6Sz3c3lU9BQjJ4pLWk',
    destacado: true,
    activo: true,
  },
  {
    id: 'srv-facial-hidratacion',
    nombre: 'Hidratación y nutrición facial',
    categoria: 'faciales',
    especialidadFidelizacion: 'faciales',
    descripcionCorta:
      'Reposición intensiva de agua y lípidos esenciales mediante activos hidratantes y vitaminas.',
    descripcionCompleta:
      'Tratamiento orientado a restaurar el nivel óptimo de hidratación, elasticidad y confort de la piel mediante sueros y mascarillas nutritivas adaptadas a cada biotipo.',
    beneficios: [
      'Alivio inmediato de tirantez y resequedad.',
      'Refuerzo de la barrera lipídica natural.',
      'Aspecto fresco, terso y descansado.',
    ],
    duracionTexto: '[Duración por definir]',
    precioTexto: '[Precio por definir]',
    cuidadoPrevio: 'Evitar exposición solar intensa el día previo a la sesión.',
    cuidadoPosterior: 'Mantener hidratación diaria y uso constante de protector solar.',
    imagenUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuD61EfCATOtcYsVSraOGEiwvILdk5cymQeeUarI_fHy6bPvsXmzgdR70ff9i-7jZUorhHtMME2FF9lgkYzFc2GoOB21B8_BmAGfUSDaVZjKNMByOyhtD5lEumr6Z4TzwbVIUZ_v6-CtzRSNyViYoSuF__vTu6LVImQF_PVPtFKm63m0H0l7VfHQ9pxuNwNynmZkNIV_RdCvuaJTq4bDRPjhoRwO6CAtkh0b6LkpLVI',
    destacado: true,
    activo: true,
  },
  {
    id: 'srv-facial-exfoliacion',
    nombre: 'Exfoliación y renovación de la piel',
    categoria: 'faciales',
    especialidadFidelizacion: 'faciales',
    descripcionCorta:
      'Renovación celular controlada para suavizar la textura cutánea y potenciar la luminosidad.',
    descripcionCompleta:
      'Protocolo de exfoliación cosmetológica suave adaptado a tu tolerancia cutánea para afinar poros, emparejar el tono superficial y estimular la renovación epidérmica.',
    beneficios: [
      'Suaviza textura irregular y asperezas.',
      'Aporta luminosidad progresiva al rostro.',
      'Prepara la piel para recibir activos hidratantes.',
    ],
    duracionTexto: '[Duración por definir]',
    precioTexto: '[Precio por definir]',
    cuidadoPrevio: 'Suspender ácidos o exfoliantes caseros 3 días antes de la cita.',
    cuidadoPosterior: 'Fotoprotección estricta y evitar fuentes de calor directo por 48 horas.',
    imagenUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAn9_Vz7Yl1PYjOQ2u-0OxpyF4wlu0mNf4xtvF3nQfNELAna85_zQOoAeJO0nzg2PDH8k7rAJyMK0TUThQx6nt5Ah16aqlY5xcEsfD6znjlez7kfHz4jO-CA9O98O_ADuuMmurAly0weejwFIe6d535-CD3OBwbHj6-c-TC7fRvRlQzNUmqys45Pf04Dd7_XSpg4lRokTWb6bv9JhCsVWjwRkffiJ4drbIajZ7keZ8',
    destacado: false,
    activo: true,
  },
  {
    id: 'srv-facial-antiedad',
    nombre: 'Tratamientos antiedad y rejuvenecimiento',
    categoria: 'faciales',
    especialidadFidelizacion: 'faciales',
    descripcionCorta:
      'Protocolo reafirmante con activos antioxidantes y técnicas estimulantes para mejorar firmeza.',
    descripcionCompleta:
      'Sesión enfocada en revitalizar pieles maduras o con signos tempranos de fatiga mediante maniobras tonificantes, péptidos y mascarillas reafirmantes.',
    beneficios: [
      'Sensación de mayor firmeza y tonicidad facial.',
      'Suaviza la apariencia de líneas de expresión por deshidratación.',
      'Efecto revitalizante e iluminador.',
    ],
    duracionTexto: '[Duración por definir]',
    precioTexto: '[Precio por definir]',
    cuidadoPrevio: 'Informar a nuestra especialista sobre tratamientos dermatológicos recientes o alergias.',
    cuidadoPosterior: 'Continuar con rutina nocturna hidratante y fotoprotección de día.',
    imagenUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuC1zAcZNm99mMxdubHqqMQRq8544QZH8J-2nLc9-Cxqsm6Hmycvvms4OzJH3nckRA5HfuEHxHgFcrmOP5XNqw344SEIjO08koUVApjKiVNr4TuvDT_xhI3eUS9jNqV3R2eeO_AlFbG7SXFuYCTRptHv_ExcVy01qPr7FzxEoK-WDCVEbE9qBkwvIHfZBI_d-knYXv-yDt3iS8hZaOdCRRp_W2UkXPmuOXsU3aEFzR4',
    destacado: false,
    activo: true,
  },
  {
    id: 'srv-masaje-facial',
    nombre: 'Masajes faciales',
    categoria: 'masajes',
    especialidadFidelizacion: 'masajes',
    descripcionCorta:
      'Maniobras drenantes y relajantes que liberan tensión muscular y revitalizan el contorno facial.',
    descripcionCompleta:
      'Técnica manual especializada para aliviar tensión en mandíbula, frente y cuello, favorecer el drenaje linfático y devolver frescura natural al rostro.',
    beneficios: [
      'Disminuye tensión muscular y signos de fatiga.',
      'Favorece el drenaje y desinflamación suave.',
      'Experiencia profundamente relajante.',
    ],
    duracionTexto: '[Duración por definir]',
    precioTexto: '[Precio por definir]',
    cuidadoPrevio: 'Asistir con ropa cómoda que permita trabajar cuello y escote.',
    cuidadoPosterior: 'Hidratarse bien después de la sesión.',
    imagenUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuB7vz4T-mgayCFt6OrbXA0-IX7njRduFe-ZdvN-CfeKtNbLqYEhKSGKxak9zfbVEQsp_9jZhMMwaMvoyipFWIgzrnMea7nsOCqSSQvmdRamUKtqSNx7xJnJe9MlNo5qLE1kybYWIcryZv-GA4Ew6uzlQtVVcUtLS2GyDUpMWpsD9AdZ8-7vCVmAa28Nxwdz7iCJqpoFJE-Ek5O69aASWBPkZfgDzL6hP6lE-Tcc6wo',
    destacado: false,
    activo: true,
  },
  {
    id: 'srv-masaje-corporal',
    nombre: 'Masaje corporal',
    categoria: 'masajes',
    especialidadFidelizacion: 'masajes',
    descripcionCorta:
      'Sesión terapéutica y relajante para aliviar tensiones musculares y restaurar tu bienestar.',
    descripcionCompleta:
      'Masaje corporal en ambiente cálido y sereno, adaptado a las zonas de mayor carga muscular para promover descanso físico y mental.',
    beneficios: [
      'Alivio de tensión muscular y estrés acumulado.',
      'Sensación integral de descanso y bienestar.',
      'Mejora la relajación corporal.',
    ],
    duracionTexto: '[Duración por definir]',
    precioTexto: '[Precio por definir]',
    cuidadoPrevio: 'Comunicar previamente zonas sensibles, molestias o condiciones médicas.',
    cuidadoPosterior: 'Tomar agua y evitar esfuerzos físicos intensos inmediatamente después.',
    imagenUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAqE5UnPY1dVoSXQaMXnKZShMBxpBgSaTV_miSR0Lrzgdt7d8N-9ZnvJoswQnk0_oeuTZdY0laaWSpCdOT5X_ChvJSha8P_NhOYa3ll5rST62TT0QzWOQ3Sajcou7bGOtaWd_pCgTF7VmBvg3mlgm84Neiz8Mur1bZ3V5Ki1vFrHVSYtB5ceImppDXR25T_ODbPGrspIcITF_WwiUMsa7TxXjByNRHcxP9tbP4EceY',
    destacado: false,
    activo: true,
  },
  {
    id: 'srv-pestanas',
    nombre: 'Tratamientos de pestañas',
    categoria: 'pestanas',
    especialidadFidelizacion: 'belleza',
    descripcionCorta:
      'Cuidado y realce de pestañas para destacar tu mirada de forma natural, cómoda y duradera.',
    descripcionCompleta:
      'Tratamientos orientados a curvar, nutrir y realzar tus pestañas naturales respetando su estructura y salud, con acabado limpio y femenino.',
    beneficios: [
      'Mirada más abierta y expresiva sin esfuerzo diario.',
      'Nutrición y cuidado de la fibra de la pestaña.',
      'Acabado natural y elegante.',
    ],
    duracionTexto: '[Duración por definir]',
    precioTexto: '[Precio por definir]',
    cuidadoPrevio: 'Asistir sin máscara de pestañas ni aceites en el contorno de ojos.',
    cuidadoPosterior: 'Evitar mojar las pestañas o usar vapor durante las primeras 24 horas.',
    imagenUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDJcpxKFNTp_OIJilTDMdjnwa7oLNCXR_KdGD_-5MA8idvWqd6HNTRFWhN6n_YEONL1FOZnIbNLeS5rWobGuNnPJjzWln6wjklgAZdxe4tVXZvIvD0sdBoh4huk350FrvzvkCRIWZ4osUwAwhJhQku-EsLFR-zgHohrr6Xw_tSeV9dNH_IEk6Xrx1FM9DXfCOgk-pJqwAKtYVqsiDL44IDGx23vBSzwPQKdq_Ql_xw',
    destacado: true,
    activo: true,
  },
  {
    id: 'srv-maquillaje',
    nombre: 'Maquillaje',
    categoria: 'maquillaje',
    especialidadFidelizacion: 'belleza',
    descripcionCorta:
      'Maquillaje social, de día o evento especial con piel cuidada y acabado luminoso.',
    descripcionCompleta:
      'Servicio personalizado que prepara previamente la piel para lograr un maquillaje armónico, duradero y acorde a tus facciones y ocasión.',
    beneficios: [
      'Preparación cosmetológica previa de la piel.',
      'Acabado prolijo, cómodo y de larga duración.',
      'Adaptado a tu estilo y tipo de evento.',
    ],
    duracionTexto: '[Duración por definir]',
    precioTexto: '[Precio por definir]',
    cuidadoPrevio: 'Asistir con rostro limpio e hidratado según rutina habitual.',
    cuidadoPosterior: 'Retirar completamente con desmaquillante suave y limpiar el rostro antes de dormir.',
    imagenUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAn20TEMVg8rgFmLtegQSdg1Qbd6GxKJqGx0Zbjxu4OPhZAlDw0kjRXTOnHwbLpm0Ghm29zqFJNUHFLr444de7YYgrOjQkKvSlpprgR_Uljna7aFHAtfq2T5XMjvRIAkfkDbklt_tQpbBC8FVuWFh--8zVVc6SY2kKaK-pEOHiRGY_ABwyakjG09_4MEeb9AHJfn_KyLy8PWh3BqUMS151UF2Bf6y84OAAPFKxx2b4',
    destacado: false,
    activo: true,
  },
  {
    id: 'srv-unas-manicure',
    nombre: 'Servicios de uñas y manicure',
    categoria: 'unas',
    especialidadFidelizacion: 'unas',
    descripcionCorta:
      'Manicure cuidada y tratamientos de uñas con higiene rigurosa y acabados delicados.',
    descripcionCompleta:
      'Atención dedicada al cuidado integral de manos y uñas, incluyendo preparación de cutícula, nivelación o esmaltado según los servicios que se definan para el catálogo (sin podología).',
    beneficios: [
      'Instrumental higienizado y protocolo prolijo.',
      'Acabados minimalistas, elegantes y duraderos.',
      'Cuidado respetuoso de la uña natural.',
    ],
    duracionTexto: '[Duración por definir]',
    precioTexto: '[Precio por definir]',
    cuidadoPrevio: 'Avisar si necesitas retiro de esmaltado previo antes de tu atención.',
    cuidadoPosterior: 'Hidratar cutículas regularmente y usar guantes en tareas domésticas.',
    imagenUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBYA95LGrtklVHKsMECbd-q8zK8LQtEKlF2uufUArxn892uSBhs0DHbvzo8Px8ecSnvKkwAfIu0oEZ5L6qIKCp87IXrXNkirb3wMYfg58TKDjfMltyXHF1BcjW4t_XZTXT34bnY-JqAwnLLCDYJEmIYRlLF2OsW42par2a3yWA1K55avYnEzMBzXa0Fgo_hHmnhCUCcMGKenoDFk0Cdo9ad1ZGdyftZ-dQaAGWVIgo',
    destacado: false,
    activo: true,
  },
];

export const PROMOCIONES_INICIALES: Promocion[] = [
  {
    id: 'promo-1',
    titulo: 'Pack Renovación: Limpieza Profunda + Hidratación',
    descripcion:
      '[Promoción de ejemplo editable] Combina limpieza facial profunda con reposición intensiva de hidratación.',
    precioOriginalTexto: '[Precio original por definir]',
    precioPromoTexto: '[Precio promocional por definir]',
    condiciones: 'Válido reservando directamente por WhatsApp. Cupos limitados por semana.',
    vigencia: 'Vigencia definida por el estudio',
    etiqueta: 'Promoción destacada',
    activa: true,
  },
  {
    id: 'promo-2',
    titulo: 'Especial Mirada y Belleza',
    descripcion:
      '[Promoción de ejemplo editable] Beneficio especial combinando tratamientos de pestañas y maquillaje.',
    precioOriginalTexto: '[Precio original por definir]',
    precioPromoTexto: '[Precio promocional por definir]',
    condiciones: 'Sujeto a disponibilidad de agenda.',
    vigencia: 'Vigencia definida por el estudio',
    etiqueta: 'Edición especial',
    activa: true,
  },
];

export const TESTIMONIOS_INICIALES: Testimonio[] = [
  {
    id: 'test-1',
    nombreClienta: 'Camila R. (Ejemplo provisional)',
    calificacion: 5,
    comentario:
      'La limpieza facial fue súper delicada y el estudio transmite una paz increíble. Mi piel quedó luminosa desde el primer día.',
    servicioTexto: 'Limpieza facial profunda',
    autorizado: true,
    provisional: true,
  },
  {
    id: 'test-2',
    nombreClienta: 'Valentina M. (Ejemplo provisional)',
    calificacion: 5,
    comentario:
      'La especialista explica cada paso con mucha paciencia y cariño. El tratamiento de pestañas se ve completamente natural.',
    servicioTexto: 'Tratamientos de pestañas',
    autorizado: true,
    provisional: true,
  },
  {
    id: 'test-3',
    nombreClienta: 'Sofía G. (Ejemplo provisional)',
    calificacion: 5,
    comentario:
      'Excelente higiene, puntualidad y trato cercano. Además es muy práctico llevar el progreso de la tarjeta desde el celular.',
    servicioTexto: 'Manicure y cuidado facial',
    autorizado: true,
    provisional: true,
  },
];

export const GALERIA_INICIAL: ImagenGaleria[] = [
  {
    id: 'gal-1',
    titulo: 'Limpieza e iluminación facial',
    categoria: 'faciales',
    imagenUrl: SERVICIOS_INICIALES[0].imagenUrl,
    autorizada: true,
  },
  {
    id: 'gal-2',
    titulo: 'Hidratación profunda',
    categoria: 'faciales',
    imagenUrl: SERVICIOS_INICIALES[1].imagenUrl,
    autorizada: true,
  },
  {
    id: 'gal-3',
    titulo: 'Manicure minimalista',
    categoria: 'unas',
    imagenUrl: SERVICIOS_INICIALES[8].imagenUrl,
    autorizada: true,
  },
  {
    id: 'gal-4',
    titulo: 'Realce natural de pestañas',
    categoria: 'pestanas',
    imagenUrl: SERVICIOS_INICIALES[6].imagenUrl,
    autorizada: true,
  },
  {
    id: 'gal-5',
    titulo: 'Maquillaje social luminoso',
    categoria: 'maquillaje',
    imagenUrl: SERVICIOS_INICIALES[7].imagenUrl,
    autorizada: true,
  },
  {
    id: 'gal-6',
    titulo: 'Sesión de masaje relajante',
    categoria: 'masajes',
    imagenUrl: SERVICIOS_INICIALES[5].imagenUrl,
    autorizada: true,
  },
];

export const PREGUNTAS_INICIALES: PreguntaFrecuente[] = [
  {
    id: 'faq-1',
    categoria: 'Reservas',
    pregunta: '¿Cómo reservo una hora de atención?',
    respuesta:
      'Puedes solicitarla desde la página "Solicitar hora" del sitio o por WhatsApp. El equipo revisa la agenda, confirma la disponibilidad y te indica el abono para asegurar la reserva.',
  },
  {
    id: 'faq-2',
    categoria: 'Fidelización',
    pregunta: '¿Si reservo una hora ya sumo un sello en mi tarjeta?',
    respuesta:
      'No. Solicitar una reserva no otorga sellos automáticamente. El sello se registra únicamente cuando la atención fue efectivamente realizada y su pago fue validado por el equipo.',
  },
  {
    id: 'faq-3',
    categoria: 'Fidelización',
    pregunta: '¿Cómo funcionan las 4 tarjetas de fidelización?',
    respuesta:
      'Cada especialidad tiene su propia tarjeta independiente: Uñas, Tratamientos Faciales, Masajes y Belleza (donde maquillaje y pestañas comparten progreso). Al completar la meta de visitas, desbloqueas tu recompensa.',
  },
  {
    id: 'faq-4',
    categoria: 'Fidelización',
    pregunta: '¿La tarjeta impresa y la digital acumulan por separado?',
    respuesta:
      'No, ambas representan el mismo registro oficial. Cuando el equipo registra tu visita en el panel, tu tarjeta digital se actualiza al instante y puede sellar tu tarjeta física si la llevas.',
  },
  {
    id: 'faq-5',
    categoria: 'Servicios',
    pregunta: '¿Realizan servicios de podología?',
    respuesta:
      'No. La plataforma contempla servicios de uñas (manicure y estética de manos), tratamientos faciales, masajes, maquillaje y pestañas.',
  },
  {
    id: 'faq-6',
    categoria: 'Pagos',
    pregunta: '¿Cómo pago el abono y el servicio?',
    respuesta:
      'No hay pasarela de pago en línea. El abono y el pago se realizan por transferencia o en cabina. Registras el pago desde "Mi cuenta", envías el comprobante por WhatsApp y el equipo lo valida manualmente.',
  },
  {
    id: 'faq-7',
    categoria: 'Pagos',
    pregunta: '¿Qué pasa si pago más que el valor del servicio?',
    respuesta:
      'El estudio revisa el excedente internamente y coordina contigo la devolución o su aplicación a una próxima atención, según lo acordado. No se muestra como saldo a favor en la web.',
  },
  {
    id: 'faq-8',
    categoria: 'Fidelización',
    pregunta: '¿Puedo regalar mi recompensa?',
    respuesta:
      'Sí. Cuando completas una tarjeta, puedes regalar la recompensa indicando a la persona destinataria. Se genera un código y el equipo valida el canje según las reglas acordadas.',
  },
  {
    id: 'faq-9',
    categoria: 'Servicios',
    pregunta: '¿Debo firmar algún consentimiento antes del servicio?',
    respuesta:
      'Sí. Antes de realizar cualquier servicio, nuestra especialista te entrega un consentimiento informado para que lo leas y lo firmes presencialmente. Es un requisito previo a la atención y queda guardado en tu ficha.',
  },
];

export const CLIENTAS_INICIALES: Clienta[] = [
  {
    id: 'cli-1',
    codigo: 'AS-0001',
    nombreCompleto: 'Valentina Méndez',
    telefono: '+56912345678',
    correo: 'valentina.demo@ejemplo.cl',
    fechaRegistro: '2026-10-15T14:30:00.000Z',
    tokenQr: 'AS-QR-0001-VAL',
  },
  {
    id: 'cli-2',
    codigo: 'AS-0002',
    nombreCompleto: 'Sofía Martínez',
    telefono: '+56987654321',
    correo: 'sofia.demo@ejemplo.cl',
    fechaRegistro: '2026-11-02T11:00:00.000Z',
    tokenQr: 'AS-QR-0002-SOF',
  },
];

export const TARJETAS_INICIALES: TarjetaFidelizacion[] = [
  {
    id: 'card-1-unas',
    idClienta: 'cli-1',
    idEspecialidad: 'unas',
    numeroCiclo: 1,
    codigoTarjeta: 'AS-0001-UNA',
    estado: 'active',
    visitasRequeridas: 6,
    tituloRecompensa: 'Regalo o beneficio especial en Uñas (editable)',
    fechaCreacion: '2026-10-15T14:30:00.000Z',
    sellos: [
      {
        id: 'st-1',
        idAtencion: 'att-1',
        idServicio: 'srv-unas-manicure',
        nombreServicio: 'Servicios de uñas y manicure',
        fecha: '2026-10-20',
      },
      {
        id: 'st-2',
        idAtencion: 'att-2',
        idServicio: 'srv-unas-manicure',
        nombreServicio: 'Servicios de uñas y manicure',
        fecha: '2026-11-10',
      },
    ],
  },
  {
    id: 'card-1-faciales',
    idClienta: 'cli-1',
    idEspecialidad: 'faciales',
    numeroCiclo: 1,
    codigoTarjeta: 'AS-0001-FAC',
    estado: 'active',
    visitasRequeridas: 6,
    tituloRecompensa: 'Beneficio especial en Tratamiento Facial (editable)',
    fechaCreacion: '2026-10-15T14:30:00.000Z',
    sellos: [
      {
        id: 'st-3',
        idAtencion: 'att-3',
        idServicio: 'srv-facial-limpieza',
        nombreServicio: 'Limpieza facial profunda',
        fecha: '2026-10-28',
      },
      {
        id: 'st-4',
        idAtencion: 'att-4',
        idServicio: 'srv-facial-hidratacion',
        nombreServicio: 'Hidratación y nutrición facial',
        fecha: '2026-11-18',
      },
      {
        id: 'st-5',
        idAtencion: 'att-5',
        idServicio: 'srv-facial-exfoliacion',
        nombreServicio: 'Exfoliación y renovación de la piel',
        fecha: '2026-12-01',
      },
      {
        id: 'st-6',
        idAtencion: 'att-6',
        idServicio: 'srv-facial-limpieza',
        nombreServicio: 'Limpieza facial profunda',
        fecha: '2026-12-08',
      },
    ],
  },
  {
    id: 'card-1-masajes',
    idClienta: 'cli-1',
    idEspecialidad: 'masajes',
    numeroCiclo: 1,
    codigoTarjeta: 'AS-0001-MAS',
    estado: 'active',
    visitasRequeridas: 6,
    tituloRecompensa: 'Sesión o beneficio especial en Masajes (editable)',
    fechaCreacion: '2026-10-15T14:30:00.000Z',
    sellos: [],
  },
  {
    id: 'card-1-belleza',
    idClienta: 'cli-1',
    idEspecialidad: 'belleza',
    numeroCiclo: 1,
    codigoTarjeta: 'AS-0001-BEL',
    estado: 'active',
    visitasRequeridas: 6,
    tituloRecompensa: 'Beneficio especial en Belleza (editable)',
    fechaCreacion: '2026-10-15T14:30:00.000Z',
    sellos: [
      {
        id: 'st-7',
        idAtencion: 'att-7',
        idServicio: 'srv-pestanas',
        nombreServicio: 'Tratamientos de pestañas',
        fecha: '2026-11-05',
      },
      {
        id: 'st-8',
        idAtencion: 'att-8',
        idServicio: 'srv-maquillaje',
        nombreServicio: 'Maquillaje',
        fecha: '2026-11-29',
      },
    ],
  },
  {
    id: 'card-2-unas',
    idClienta: 'cli-2',
    idEspecialidad: 'unas',
    numeroCiclo: 1,
    codigoTarjeta: 'AS-0002-UNA',
    estado: 'active',
    visitasRequeridas: 6,
    tituloRecompensa: 'Regalo o beneficio especial en Uñas (editable)',
    fechaCreacion: '2026-11-02T11:00:00.000Z',
    sellos: [],
  },
  {
    id: 'card-2-faciales',
    idClienta: 'cli-2',
    idEspecialidad: 'faciales',
    numeroCiclo: 1,
    codigoTarjeta: 'AS-0002-FAC',
    estado: 'reward_pending',
    visitasRequeridas: 6,
    tituloRecompensa: 'Beneficio especial en Tratamiento Facial (editable)',
    fechaCreacion: '2026-11-02T11:00:00.000Z',
    fechaCompletada: '2026-12-09T16:00:00.000Z',
    sellos: [
      { id: 'st-21', idAtencion: 'att-21', idServicio: 'srv-facial-limpieza', nombreServicio: 'Limpieza facial profunda', fecha: '2026-11-02' },
      { id: 'st-22', idAtencion: 'att-22', idServicio: 'srv-facial-hidratacion', nombreServicio: 'Hidratación y nutrición facial', fecha: '2026-11-10' },
      { id: 'st-23', idAtencion: 'att-23', idServicio: 'srv-facial-exfoliacion', nombreServicio: 'Exfoliación y renovación de la piel', fecha: '2026-11-17' },
      { id: 'st-24', idAtencion: 'att-24', idServicio: 'srv-facial-antiedad', nombreServicio: 'Tratamientos antiedad y rejuvenecimiento', fecha: '2026-11-24' },
      { id: 'st-25', idAtencion: 'att-25', idServicio: 'srv-facial-limpieza', nombreServicio: 'Limpieza facial profunda', fecha: '2026-12-02' },
      { id: 'st-26', idAtencion: 'att-26', idServicio: 'srv-facial-hidratacion', nombreServicio: 'Hidratación y nutrición facial', fecha: '2026-12-09' },
    ],
  },
  {
    id: 'card-2-masajes',
    idClienta: 'cli-2',
    idEspecialidad: 'masajes',
    numeroCiclo: 1,
    codigoTarjeta: 'AS-0002-MAS',
    estado: 'active',
    visitasRequeridas: 6,
    tituloRecompensa: 'Sesión o beneficio especial en Masajes (editable)',
    fechaCreacion: '2026-11-02T11:00:00.000Z',
    sellos: [],
  },
  {
    id: 'card-2-belleza',
    idClienta: 'cli-2',
    idEspecialidad: 'belleza',
    numeroCiclo: 1,
    codigoTarjeta: 'AS-0002-BEL',
    estado: 'active',
    visitasRequeridas: 6,
    tituloRecompensa: 'Beneficio especial en Belleza (editable)',
    fechaCreacion: '2026-11-02T11:00:00.000Z',
    sellos: [],
  },
];

export const ATENCIONES_INICIALES: Atencion[] = [
  {
    id: 'att-6',
    idClienta: 'cli-1',
    idServicio: 'srv-facial-limpieza',
    nombreServicio: 'Limpieza facial profunda',
    idEspecialidad: 'faciales',
    idTarjeta: 'card-1-faciales',
    fechaRealizada: '2026-12-08',
    fechaCreacion: '2026-12-08T17:00:00.000Z',
    estado: 'confirmed',
  },
  {
    id: 'att-8',
    idClienta: 'cli-1',
    idServicio: 'srv-maquillaje',
    nombreServicio: 'Maquillaje',
    idEspecialidad: 'belleza',
    idTarjeta: 'card-1-belleza',
    fechaRealizada: '2026-11-29',
    fechaCreacion: '2026-11-29T18:30:00.000Z',
    estado: 'confirmed',
  },
  {
    id: 'att-5',
    idClienta: 'cli-1',
    idServicio: 'srv-facial-exfoliacion',
    nombreServicio: 'Exfoliación y renovación de la piel',
    idEspecialidad: 'faciales',
    idTarjeta: 'card-1-faciales',
    fechaRealizada: '2026-12-01',
    fechaCreacion: '2026-12-01T15:00:00.000Z',
    estado: 'confirmed',
  },
];

export const HISTORIAL_INICIAL: RegistroActividad[] = [
  {
    id: 'log-1',
    fechaHora: '2026-12-09T16:00:00.000Z',
    accion: 'Tarjeta completada',
    detalle: 'Sofía Martínez (AS-0002) completó AS-0002-FAC (6/6 visitas). Pendiente de canje.',
    autor: 'Sistema',
  },
  {
    id: 'log-2',
    fechaHora: '2026-12-08T17:00:00.000Z',
    accion: 'Atención registrada',
    detalle: 'Limpieza facial profunda para Valentina Méndez (AS-0001) -> Tarjeta Faciales (4/6).',
    autor: 'Administración',
  },
];

/* ------------------------------------------------------------------ *
 * Datos demo de los módulos nuevos (reservas, pagos, saldos, regalos,
 * agenda y consentimientos). Todos los estados internos van en inglés.
 * ------------------------------------------------------------------ */

export const CONFIGURACION_APP_INICIAL: ConfiguracionApp = {
  nombreNegocio: 'Art de Soi',
  telefonoWhatsapp: '56951887925',
  correoContacto: 'contacto@artdesoi.cl',
  abonoRequeridoClp: 10000,
  diasVigenciaRecompensa: 60,
  horasMinimasCancelacion: 24,
  datosTransferencia: {
    banco: 'Banco por definir',
    titular: 'Art de Soi',
    cuenta: '0000000000',
    rut: '11.111.111-1',
  },
};

export const HORARIOS_INICIALES: HorarioAtencion[] = [
  { diaSemana: 0, estaAbierto: false },
  { diaSemana: 1, abreALas: '10:00', cierraALas: '19:00', estaAbierto: true },
  { diaSemana: 2, abreALas: '10:00', cierraALas: '19:00', estaAbierto: true },
  { diaSemana: 3, abreALas: '10:00', cierraALas: '19:00', estaAbierto: true },
  { diaSemana: 4, abreALas: '10:00', cierraALas: '19:00', estaAbierto: true },
  { diaSemana: 5, abreALas: '10:00', cierraALas: '19:00', estaAbierto: true },
  { diaSemana: 6, abreALas: '10:00', cierraALas: '14:00', estaAbierto: true },
];

export const FECHAS_BLOQUEADAS_INICIALES: FechaBloqueada[] = [
  {
    id: 'bloq-1',
    comienzaEn: '2026-12-24T00:00:00.000-03:00',
    terminaEn: '2026-12-26T00:00:00.000-03:00',
    motivo: 'Feriado de Navidad',
    creadoEn: '2026-12-01T10:00:00.000Z',
  },
];

export const RESERVAS_INICIALES: Reserva[] = [
  {
    id: 'res-1',
    idClienta: 'cli-1',
    idServicio: 'srv-facial-limpieza',
    duracionMinutosCopia: 60,
    estado: 'requested',
    comienzaEn: '2026-12-15T15:00:00.000-03:00',
    terminaEn: '2026-12-15T16:00:00.000-03:00',
    precioListaCopia: 35000,
    precioAcordadoClp: 35000,
    abonoRequeridoClp: 10000,
    notasClienta: 'Prefiero horario de tarde.',
    creadoEn: '2026-12-10T12:00:00.000Z',
  },
  {
    id: 'res-2',
    idClienta: 'cli-2',
    idServicio: 'srv-unas-manicure',
    duracionMinutosCopia: 90,
    estado: 'confirmed',
    comienzaEn: '2026-12-16T11:00:00.000-03:00',
    terminaEn: '2026-12-16T12:30:00.000-03:00',
    precioListaCopia: 25000,
    precioAcordadoClp: 25000,
    abonoRequeridoClp: 10000,
    venceAbonoEn: '2026-12-14T23:59:00.000-03:00',
    confirmadoEn: '2026-12-09T18:00:00.000Z',
    creadoEn: '2026-12-09T16:00:00.000Z',
  },
  {
    id: 'res-3',
    idClienta: 'cli-1',
    idServicio: 'srv-masaje-corporal',
    duracionMinutosCopia: 60,
    estado: 'awaiting_deposit',
    comienzaEn: '2026-12-18T17:00:00.000-03:00',
    terminaEn: '2026-12-18T18:00:00.000-03:00',
    precioListaCopia: 30000,
    precioAcordadoClp: 30000,
    abonoRequeridoClp: 10000,
    venceAbonoEn: '2026-12-16T23:59:00.000-03:00',
    creadoEn: '2026-12-10T14:30:00.000Z',
  },
  {
    id: 'res-4',
    idClienta: 'cli-1',
    idServicio: 'srv-facial-limpieza',
    duracionMinutosCopia: 60,
    estado: 'finished',
    comienzaEn: '2026-12-08T16:00:00.000-03:00',
    terminaEn: '2026-12-08T17:00:00.000-03:00',
    precioListaCopia: 35000,
    precioAcordadoClp: 35000,
    abonoRequeridoClp: 10000,
    confirmadoEn: '2026-12-02T10:00:00.000Z',
    creadoEn: '2026-12-01T19:00:00.000Z',
  },
  {
    id: 'res-5',
    idClienta: 'cli-2',
    idServicio: 'srv-pestanas',
    duracionMinutosCopia: 75,
    estado: 'cancelled',
    comienzaEn: '2026-12-05T10:00:00.000-03:00',
    terminaEn: '2026-12-05T11:15:00.000-03:00',
    precioListaCopia: 28000,
    precioAcordadoClp: 28000,
    abonoRequeridoClp: 10000,
    canceladoEn: '2026-12-04T09:00:00.000Z',
    motivoCancelacion: 'La clienta avisó con 24 h de anticipación.',
    creadoEn: '2026-11-30T12:00:00.000Z',
  },
];

export const PAGOS_INICIALES: Pago[] = [
  {
    id: 'pay-1',
    idClienta: 'cli-1',
    idReserva: 'res-1',
    montoClp: 40000,
    montoAplicadoClp: 35000,
    metodo: 'transferencia',
    referenciaTransferencia: 'TRX-DEMO-0001',
    estado: 'validated',
    pagadoEn: '2026-12-10T13:00:00.000Z',
    revisadoEn: '2026-12-10T14:00:00.000Z',
    notaRevision: 'Abono recibido. La clienta eligió dejar el excedente como saldo a favor.',
    creadoEn: '2026-12-10T13:00:00.000Z',
  },
  {
    id: 'pay-2',
    idClienta: 'cli-2',
    idReserva: 'res-2',
    montoClp: 10000,
    montoAplicadoClp: 10000,
    metodo: 'transferencia',
    referenciaTransferencia: 'TRX-DEMO-0002',
    estado: 'validated',
    pagadoEn: '2026-12-09T17:00:00.000Z',
    revisadoEn: '2026-12-09T18:00:00.000Z',
    creadoEn: '2026-12-09T17:00:00.000Z',
  },
  {
    id: 'pay-3',
    idClienta: 'cli-1',
    idReserva: 'res-3',
    montoClp: 10000,
    metodo: 'transferencia',
    referenciaTransferencia: 'TRX-DEMO-0003',
    rutaComprobante: 'comprobantes/pay-3.jpg',
    estado: 'pending_review',
    pagadoEn: '2026-12-11T09:00:00.000Z',
    creadoEn: '2026-12-11T09:05:00.000Z',
  },
  {
    id: 'pay-4',
    idClienta: 'cli-1',
    montoClp: 35000,
    metodo: 'transferencia',
    referenciaTransferencia: 'TRX-DEMO-0004',
    estado: 'validated',
    pagadoEn: '2026-12-08T16:30:00.000Z',
    revisadoEn: '2026-12-08T17:00:00.000Z',
    creadoEn: '2026-12-08T16:30:00.000Z',
  },
  {
    id: 'pay-5',
    idClienta: 'cli-2',
    montoClp: 25000,
    metodo: 'efectivo',
    estado: 'validated',
    pagadoEn: '2026-12-10T18:00:00.000Z',
    revisadoEn: '2026-12-10T18:05:00.000Z',
    creadoEn: '2026-12-10T18:00:00.000Z',
  },
  {
    id: 'pay-6',
    idClienta: 'cli-2',
    montoClp: 12000,
    metodo: 'transferencia',
    referenciaTransferencia: 'TRX-DEMO-0006',
    estado: 'duplicate',
    pagoDuplicadoDeId: 'pay-2',
    pagadoEn: '2026-12-10T10:00:00.000Z',
    revisadoEn: '2026-12-10T11:00:00.000Z',
    notaRevision: 'Duplicado del abono TRX-DEMO-0002.',
    creadoEn: '2026-12-10T10:00:00.000Z',
  },
];

export const MOVIMIENTOS_SALDO_INICIALES: MovimientoSaldo[] = [
  {
    id: 'mov-1',
    idClienta: 'cli-1',
    tipoMovimiento: 'credit_in',
    montoClp: 5000,
    idPago: 'pay-1',
    nota: 'Excedente del abono elegido como saldo a favor.',
    creadoEn: '2026-12-10T14:10:00.000Z',
  },
  {
    id: 'mov-2',
    idClienta: 'cli-2',
    tipoMovimiento: 'refund_requested',
    montoClp: 7000,
    idPago: 'pay-2',
    nota: 'La clienta solicitó devolución de excedente.',
    creadoEn: '2026-12-09T18:10:00.000Z',
  },
];

export const REGALOS_INICIALES: RegaloRecompensa[] = [
  {
    id: 'reg-1',
    idCiclo: 'card-2-faciales',
    idClientaRegaladora: 'cli-2',
    codigo: 'AS-REG-DEMO1',
    estado: 'gift_pending',
    venceEn: '2027-02-09T23:59:00.000-03:00',
    nombreDestinataria: 'María José (hermana)',
    nombrePersonaAutorizada: 'María José Martínez',
    notaAutorizacion: 'Puede canjear presentando el código en cabina.',
    creadoEn: '2026-12-09T16:30:00.000Z',
  },
];

export const CONSENTIMIENTOS_INICIALES: Consentimiento[] = [
  {
    id: 'cons-1',
    idClienta: 'cli-1',
    finalidad: 'tratamiento_datos',
    otorgado: true,
    versionTextoLegal: 'v1-2026-12',
    origen: 'formulario_reserva',
    creadoEn: '2026-10-15T14:30:00.000Z',
  },
  {
    id: 'cons-2',
    idClienta: 'cli-1',
    finalidad: 'testimonio',
    otorgado: true,
    versionTextoLegal: 'v1-2026-12',
    origen: 'panel_admin',
    creadoEn: '2026-10-15T14:35:00.000Z',
  },
  {
    id: 'cons-3',
    idClienta: 'cli-1',
    finalidad: 'galeria',
    otorgado: true,
    versionTextoLegal: 'v1-2026-12',
    origen: 'panel_admin',
    creadoEn: '2026-10-15T14:36:00.000Z',
  },
  {
    id: 'cons-4',
    idClienta: 'cli-2',
    finalidad: 'testimonio',
    otorgado: true,
    versionTextoLegal: 'v1-2026-12',
    origen: 'panel_admin',
    creadoEn: '2026-11-02T11:10:00.000Z',
  },
];
