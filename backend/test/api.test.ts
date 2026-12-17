import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, test } from 'node:test';
import request from 'supertest';
import { runSqlFiles } from '../scripts/sql.js';

// Les tests tournent sur une base dédiée pour ne jamais toucher aux données de dev.
process.env.DB_NAME = process.env.DB_TEST_NAME ?? `${process.env.DB_NAME ?? 'salon'}_test`;

const { createApp } = await import('../src/app.js');
const { pool } = await import('../src/db.js');
const app = createApp();

let futureSlot: number;
let otherSlot: number;
let pastSlot: number;

before(() => runSqlFiles(process.env.DB_NAME!, ['01-schema.sql']));
after(() => pool.end());

beforeEach(async () => {
  await pool.query('DELETE FROM bookings');
  await pool.query('DELETE FROM slots');
  await pool.query(`INSERT INTO slots (starts_at) VALUES
    (TIMESTAMP(CURDATE() + INTERVAL 1 DAY, '10:00')),
    (TIMESTAMP(CURDATE() + INTERVAL 2 DAY, '11:30')),
    (TIMESTAMP(CURDATE() - INTERVAL 1 DAY, '10:00'))`);
  const [rows] = await pool.query<any[]>('SELECT id FROM slots ORDER BY id');
  [futureSlot, otherSlot, pastSlot] = rows.map((r) => r.id);
});

const book = (body: object) => request(app).post('/bookings').send(body);

describe('GET /slots', () => {
  test('liste les créneaux à venir avec date, heure et disponibilité', async () => {
    const res = await request(app).get('/slots').expect(200);
    assert.equal(res.body.data.length, 2, 'le créneau passé est exclu');
    const [first] = res.body.data;
    assert.match(first.date, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(first.time, '10:00');
    assert.equal(first.available, true);
  });

  test('marque un créneau réservé comme indisponible', async () => {
    await book({ name: 'Awa', email: 'awa@example.com', slotId: futureSlot }).expect(201);
    const res = await request(app).get('/slots').expect(200);
    assert.equal(res.body.data.find((s: any) => s.id === futureSlot).available, false);
  });

  test('filtre par date et refuse une date invalide', async () => {
    const all = await request(app).get('/slots');
    const day = all.body.data[1].date;
    const res = await request(app).get(`/slots?date=${day}`).expect(200);
    assert.deepEqual(res.body.data.map((s: any) => s.id), [otherSlot]);
    await request(app).get('/slots?date=2026-02-30').expect(400);
  });
});

describe('POST /bookings', () => {
  test('crée une réservation (201) et normalise les champs', async () => {
    const res = await book({ name: '  Awa   Koné ', email: ' AWA@Example.com ', slotId: futureSlot }).expect(201);
    assert.equal(res.body.data.name, 'Awa Koné');
    assert.equal(res.body.data.email, 'awa@example.com');
    assert.equal(res.body.data.slot.id, futureSlot);
    assert.equal(res.body.data.slot.time, '10:00');
  });

  test('refuse un créneau déjà pris (409) avec un message clair', async () => {
    await book({ name: 'Awa', email: 'awa@example.com', slotId: futureSlot }).expect(201);
    const res = await book({ name: 'Yao', email: 'yao@example.com', slotId: futureSlot }).expect(409);
    assert.equal(res.body.error.code, 'SLOT_ALREADY_BOOKED');
    assert.match(res.body.error.message, /déjà réservé/);
  });

  test("n'accepte qu'une réservation quand 10 clients valident en même temps", async () => {
    const results = await Promise.all(
      Array.from({ length: 10 }, (_, i) => book({ name: `Client ${i}`, email: `c${i}@example.com`, slotId: otherSlot })),
    );
    const statuses = results.map((r) => r.status).sort();
    assert.deepEqual(statuses, [201, ...Array(9).fill(409)]);
  });

  test('renvoie toutes les erreurs de validation (400)', async () => {
    const res = await book({ name: 'A', email: 'pas-un-email', slotId: 'abc' }).expect(400);
    assert.equal(res.body.error.code, 'VALIDATION_ERROR');
    assert.deepEqual(Object.keys(res.body.error.fields).sort(), ['email', 'name', 'slotId']);
  });

  test('créneau inexistant (404) et créneau passé (422)', async () => {
    assert.equal((await book({ name: 'Awa', email: 'awa@example.com', slotId: 999999 }).expect(404)).body.error.code, 'SLOT_NOT_FOUND');
    assert.equal((await book({ name: 'Awa', email: 'awa@example.com', slotId: pastSlot }).expect(422)).body.error.code, 'SLOT_IN_PAST');
  });

  test('JSON mal formé (400)', async () => {
    const res = await request(app).post('/bookings').set('Content-Type', 'application/json').send('{"name":').expect(400);
    assert.equal(res.body.error.code, 'INVALID_JSON');
  });
});

describe('GET /bookings?email=', () => {
  test("liste les réservations d'un client, sans tenir compte de la casse", async () => {
    await book({ name: 'Awa', email: 'awa@example.com', slotId: futureSlot }).expect(201);
    await book({ name: 'Awa', email: 'awa@example.com', slotId: otherSlot }).expect(201);
    await book({ name: 'Yao', email: 'yao@example.com', slotId: pastSlot }).expect(422);

    const res = await request(app).get('/bookings').query({ email: 'AWA@example.com' }).expect(200);
    assert.deepEqual(res.body.data.map((b: any) => b.slot.id), [futureSlot, otherSlot]);
    assert.equal(res.body.data[0].upcoming, true);
  });

  test('email manquant ou invalide (400), aucun résultat = liste vide', async () => {
    await request(app).get('/bookings').expect(400);
    await request(app).get('/bookings?email=nope').expect(400);
    const res = await request(app).get('/bookings?email=inconnu@example.com').expect(200);
    assert.deepEqual(res.body.data, []);
  });
});

test('route inconnue (404 JSON)', async () => {
  const res = await request(app).get('/nope').expect(404);
  assert.equal(res.body.error.code, 'NOT_FOUND');
});
