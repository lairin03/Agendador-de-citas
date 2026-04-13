const { initDb, createNegocio, createService, createHorario, getNegocioBySlug } = require('./db');

async function seed() {
  await initDb();

  // Verificar si ya existe el negocio de prueba
  let negocio = await getNegocioBySlug('test-user');
  
  if (!negocio) {
    // Crear negocio de ejemplo
    negocio = await createNegocio({
      nombre: 'Test User',
      email: 'test@example.com',
      telefono: '123456789',
      logo: null,
      color: '#f472b6'
    });
    console.log('Negocio creado:', negocio);
  } else {
    console.log('Negocio de prueba ya existe:', negocio);
  }

  // Crear otro negocio de ejemplo
  let negocio2 = await getNegocioBySlug('unas-laura');
  
  if (!negocio2) {
    try {
      negocio2 = await createNegocio({
        nombre: 'Uñas Laura',
        email: 'laura@gmail.com',
        telefono: '123456789',
        logo: null,
        color: '#ff69b4'
      });
      console.log('Negocio 2 creado:', negocio2);
    } catch (err) {
      console.log('No se pudo crear negocio 2, continuando con servicios para negocio 1');
      negocio2 = null;
    }
  } else {
    console.log('Negocio 2 ya existe:', negocio2);
  }

  // Crear servicios para Test User
  const serviciosTest = [
    { negocio_id: negocio.id, nombre: 'Consulta General', duracion: 30, precio: 0 },
    { negocio_id: negocio.id, nombre: 'Servicio Completo', duracion: 60, precio: 0 },
    { negocio_id: negocio.id, nombre: 'Servicio Premium', duracion: 90, precio: 0 }
  ];

  for (const serv of serviciosTest) {
    try {
      const s = await createService(serv);
      console.log('Servicio Test creado:', s);
    } catch (err) {
      console.log('Servicio ya existe para Test User');
    }
  }

  // Crear servicios para Uñas Laura si existe
  if (negocio2) {
    const servicios2 = [
      { negocio_id: negocio2.id, nombre: 'Manicure básica', duracion: 30, precio: 20 },
      { negocio_id: negocio2.id, nombre: 'Uñas acrílicas', duracion: 120, precio: 50 },
      { negocio_id: negocio2.id, nombre: 'Esmaltado permanente', duracion: 45, precio: 30 }
    ];

    for (const serv of servicios2) {
      try {
        const s = await createService(serv);
        console.log('Servicio Laura creado:', s);
      } catch (err) {
        console.log('Servicio ya existe para Laura');
      }
    }
  }

  // Crear horarios para Test User (lunes a viernes, 9-18)
  try {
    const horario = await createHorario({
      negocio_id: negocio.id,
      hora_inicio: '09:00',
      hora_fin: '18:00',
      dias: '1,2,3,4,5'
    });
    console.log('Horario Test creado:', horario);
  } catch (err) {
    console.log('Horario ya existe para Test User');
  }

  // Crear horarios para Uñas Laura
  if (negocio2) {
    try {
      const horario2 = await createHorario({
        negocio_id: negocio2.id,
        hora_inicio: '09:00',
        hora_fin: '18:00',
        dias: '1,2,3,4,5'
      });
      console.log('Horario Laura creado:', horario2);
    } catch (err) {
      console.log('Horario ya existe para Laura');
    }
  }

  console.log('Seed completado');
  process.exit(0);
}

seed().catch(console.error);