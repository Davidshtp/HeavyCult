const { readFile } = require('node:fs/promises');
const path = require('node:path');
const { Client } = require('pg');
const bcrypt = require('bcrypt');
require('dotenv').config({ path: path.join(__dirname, '../.env'), quiet: true });

async function initialize() {
  const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NOMBRE } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 8 || !ADMIN_NOMBRE) {
    throw new Error('Configura ADMIN_EMAIL, ADMIN_NOMBRE y ADMIN_PASSWORD (mínimo 8 caracteres).');
  }
  const rounds = Number(process.env.BCRYPT_SALT_ROUNDS ?? 10);
  if (!Number.isInteger(rounds) || rounds < 10 || rounds > 14) {
    throw new Error('BCRYPT_SALT_ROUNDS debe estar entre 10 y 14.');
  }
  for (const key of ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_DATABASE']) {
    if (!process.env[key]) throw new Error(`Falta ${key}.`);
  }
  const client = new Client({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT ?? 5432),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE,
    connectionTimeoutMillis: 10000,
  });
  await client.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(7142027)');
    const { rows } = await client.query("SELECT tablename FROM pg_tables WHERE schemaname='public'");
    if (rows.length) throw new Error('db:init requiere una base vacía. Configura DB_DATABASE con una base nueva.');
    await client.query(await readFile(path.join(__dirname, '../src/database/schema.sql'), 'utf8'));
    const hash = await bcrypt.hash(ADMIN_PASSWORD, rounds);
    await client.query(
      "INSERT INTO usuario(nombre,apellido,correo,contrasena,telefono,rol,estado) VALUES($1,$2,$3,$4,$5,'ADMIN','ACTIVO')",
      [ADMIN_NOMBRE, process.env.ADMIN_APELLIDO ?? '', ADMIN_EMAIL.trim().toLowerCase(), hash, process.env.ADMIN_TELEFONO || null],
    );
    await client.query('COMMIT');
    console.log('Esquema HeavyCult y administrador inicial creados.');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    await client.end();
  }
}

initialize().catch((error) => {
  console.error(error instanceof Error ? error.message : 'No se pudo inicializar la base.');
  process.exitCode = 1;
});
