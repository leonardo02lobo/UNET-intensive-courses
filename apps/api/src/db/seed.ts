import { UNIDADES_CURRICULARES } from '@unet/shared';
import { hashPassword } from '../auth.js';
import { requireEnv } from '../env.js';
import { createNeonDb } from './client.js';
import { unidadesCurricularesTable, usuariosTable } from './schema.js';

async function seed() {
  const databaseUrl = requireEnv('DATABASE_URL');
  const adminEmail = requireEnv('ADMIN_EMAIL').toLowerCase();
  const adminName = process.env.ADMIN_NAME?.trim() || 'Administrador UNET';
  const adminPassword = requireEnv('ADMIN_INITIAL_PASSWORD');

  const db = createNeonDb(databaseUrl);

  for (const materia of UNIDADES_CURRICULARES) {
    await db
      .insert(unidadesCurricularesTable)
      .values({
        id: materia.id,
        codigo: materia.codigo,
        nombre: materia.nombre,
        carrera: materia.carrera,
        unidadesCredito: materia.unidadesCredito,
        estado: materia.estado,
        cuposDisponibles: materia.cuposDisponibles,
      })
      .onConflictDoUpdate({
        target: unidadesCurricularesTable.id,
        set: {
          codigo: materia.codigo,
          nombre: materia.nombre,
          carrera: materia.carrera,
          unidadesCredito: materia.unidadesCredito,
          estado: materia.estado,
          cuposDisponibles: materia.cuposDisponibles,
        },
      });
  }

  await db
    .insert(usuariosTable)
    .values({
      id: 'admin-inicial',
      nombre: adminName,
      correo: adminEmail,
      passwordHash: hashPassword(adminPassword),
      rol: 'admin',
    })
    .onConflictDoNothing({ target: usuariosTable.correo });

  console.log(
    `Seed completado: ${UNIDADES_CURRICULARES.length} unidades curriculares y usuario inicial (${adminEmail}) listos en Neon.`,
  );
}

seed().catch((err) => {
  console.error('Error ejecutando seed:', err);
  process.exit(1);
});
