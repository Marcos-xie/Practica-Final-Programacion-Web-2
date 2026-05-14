import supertest from 'supertest';
import { connect, closeDatabase, clearDatabase } from './setup.js';
import app from '../src/app.js';

const request = supertest(app);
let token, clientId, projectId;

beforeAll(async () => { await connect(); });
afterAll(async () => { await closeDatabase(); });
afterEach(async () => { await clearDatabase(); token = null; clientId = null; projectId = null; });

const setupAll = async () => {
  const reg = await request.post('/api/user/register').send({ email: 'dn@test.com', password: 'password123' });
  token = reg.body.token;
  const { User } = await import('../src/models/User.js');
  const u = await User.findOne({ email: 'dn@test.com' });
  await request.put('/api/user/validation').set('Authorization', `Bearer ${token}`).send({ code: u.verificationCode });
  await request.put('/api/user/register').set('Authorization', `Bearer ${token}`).send({ name: 'T', lastName: 'U', nif: '33333333A' });
  await request.patch('/api/user/company').set('Authorization', `Bearer ${token}`).send({ name: 'DN Co', cif: 'B33333333', isFreelance: false });
  const cl = await request.post('/api/client').set('Authorization', `Bearer ${token}`).send({ name: 'DN Client', cif: 'DNC001' });
  clientId = cl.body.data.client._id;
  const pr = await request.post('/api/project').set('Authorization', `Bearer ${token}`).send({ name: 'DN Project', projectCode: 'DNP-001', client: clientId });
  projectId = pr.body.data.project._id;
};

describe('POST /api/deliverynote', () => {
  it('should create a hours delivery note', async () => {
    await setupAll();
    const res = await request.post('/api/deliverynote').set('Authorization', `Bearer ${token}`).send({
      project: projectId, client: clientId, format: 'hours', description: 'Jornada', workDate: '2025-06-15', hours: 8,
      workers: [{ name: 'Juan', hours: 8 }]
    });
    expect(res.status).toBe(201);
    expect(res.body.data.deliveryNote.format).toBe('hours');
  });

  it('should create a material delivery note', async () => {
    await setupAll();
    const res = await request.post('/api/deliverynote').set('Authorization', `Bearer ${token}`).send({
      project: projectId, client: clientId, format: 'material', description: 'Entrega cemento', workDate: '2025-06-16', material: 'Cemento', quantity: 50, unit: 'kg'
    });
    expect(res.status).toBe(201);
    expect(res.body.data.deliveryNote.material).toBe('Cemento');
  });

  it('should fail without project', async () => {
    await setupAll();
    const res = await request.post('/api/deliverynote').set('Authorization', `Bearer ${token}`).send({
      client: clientId, format: 'hours', description: 'Test', workDate: '2025-06-15', hours: 4
    });
    expect(res.status).toBe(400);
  });
});

describe('GET /api/deliverynote', () => {
  it('should list delivery notes with pagination', async () => {
    await setupAll();
    await request.post('/api/deliverynote').set('Authorization', `Bearer ${token}`).send({ project: projectId, client: clientId, format: 'hours', description: 'D1', workDate: '2025-06-15', hours: 4 });
    await request.post('/api/deliverynote').set('Authorization', `Bearer ${token}`).send({ project: projectId, client: clientId, format: 'material', description: 'D2', workDate: '2025-06-16', material: 'Wood', quantity: 10, unit: 'pcs' });

    const res = await request.get('/api/deliverynote?page=1&limit=10').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(2);
    expect(res.body.totalItems).toBe(2);
  });

  it('should filter by format', async () => {
    await setupAll();
    await request.post('/api/deliverynote').set('Authorization', `Bearer ${token}`).send({ project: projectId, client: clientId, format: 'hours', description: 'H', workDate: '2025-06-15', hours: 4 });
    await request.post('/api/deliverynote').set('Authorization', `Bearer ${token}`).send({ project: projectId, client: clientId, format: 'material', description: 'M', workDate: '2025-06-16', material: 'X', quantity: 1, unit: 'u' });

    const res = await request.get('/api/deliverynote?format=hours').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(1);
  });

  it('should filter by date range', async () => {
    await setupAll();
    await request.post('/api/deliverynote').set('Authorization', `Bearer ${token}`).send({ project: projectId, client: clientId, format: 'hours', description: 'Jan', workDate: '2025-01-15', hours: 2 });
    await request.post('/api/deliverynote').set('Authorization', `Bearer ${token}`).send({ project: projectId, client: clientId, format: 'hours', description: 'Jul', workDate: '2025-07-15', hours: 3 });

    const res = await request.get('/api/deliverynote?from=2025-06-01&to=2025-12-31').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(1);
  });
});

describe('GET /api/deliverynote/:id', () => {
  it('should get a delivery note with populated fields', async () => {
    await setupAll();
    const cr = await request.post('/api/deliverynote').set('Authorization', `Bearer ${token}`).send({ project: projectId, client: clientId, format: 'hours', description: 'Detail', workDate: '2025-06-15', hours: 8 });
    const id = cr.body.data.deliveryNote._id;

    const res = await request.get(`/api/deliverynote/${id}`).set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.deliveryNote.description).toBe('Detail');
  });
});

describe('DELETE /api/deliverynote/:id', () => {
  it('should delete an unsigned delivery note', async () => {
    await setupAll();
    const cr = await request.post('/api/deliverynote').set('Authorization', `Bearer ${token}`).send({ project: projectId, client: clientId, format: 'hours', description: 'Delete me', workDate: '2025-06-15', hours: 2 });
    const id = cr.body.data.deliveryNote._id;

    const res = await request.delete(`/api/deliverynote/${id}`).set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
  });

  it('should return 404 for non-existent note', async () => {
    await setupAll();
    const res = await request.delete('/api/deliverynote/000000000000000000000000').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(404);
  });

  it('should return 409 when trying to delete a signed delivery note', async () => {
    await setupAll();
    const cr = await request.post('/api/deliverynote').set('Authorization', `Bearer ${token}`).send({
      project: projectId, client: clientId, format: 'hours', description: 'Firmado', workDate: '2025-06-15', hours: 8
    });
    const id = cr.body.data.deliveryNote._id;

    const { DeliveryNote } = await import('../src/models/DeliveryNote.js');
    await DeliveryNote.findByIdAndUpdate(id, { signed: true, signedAt: new Date() });

    const res = await request.delete(`/api/deliverynote/${id}`).set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(409);
  });
});

describe('GET /api/deliverynote/:id — shape', () => {
  it('should return an object with format, workers, description and workDate', async () => {
    await setupAll();
    const cr = await request.post('/api/deliverynote').set('Authorization', `Bearer ${token}`).send({
      project: projectId, client: clientId, format: 'hours', description: 'Shape test', workDate: '2025-06-20', hours: 5,
      workers: [{ name: 'Luis', hours: 5 }]
    });
    const id = cr.body.data.deliveryNote._id;

    const res = await request.get(`/api/deliverynote/${id}`).set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.deliveryNote).toMatchObject({
      format: expect.any(String),
      workers: expect.any(Array),
      description: expect.any(String),
      workDate: expect.any(String)
    });
  });
});

describe('GET /api/deliverynote?format=hours — filter contract', () => {
  it('should only return delivery notes with format hours', async () => {
    await setupAll();
    await request.post('/api/deliverynote').set('Authorization', `Bearer ${token}`).send({
      project: projectId, client: clientId, format: 'material', description: 'Mat', workDate: '2025-06-15', material: 'Arena', quantity: 20, unit: 'kg'
    });
    await request.post('/api/deliverynote').set('Authorization', `Bearer ${token}`).send({
      project: projectId, client: clientId, format: 'hours', description: 'Hrs', workDate: '2025-06-16', hours: 6
    });

    const res = await request.get('/api/deliverynote?format=hours').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThanOrEqual(1);
    res.body.data.forEach((note) => {
      expect(note.format).toBe('hours');
    });
  });
});

describe('GET /api/deliverynote/pdf/:id', () => {
  it('should generate PDF for a delivery note', async () => {
    await setupAll();
    const cr = await request.post('/api/deliverynote').set('Authorization', `Bearer ${token}`).send({ project: projectId, client: clientId, format: 'hours', description: 'PDF test', workDate: '2025-06-15', hours: 4 });
    const id = cr.body.data.deliveryNote._id;

    const res = await request.get(`/api/deliverynote/pdf/${id}`).set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('application/pdf');
  });
});

describe('GET /health', () => {
  it('should return health status', async () => {
    const res = await request.get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.db).toBeDefined();
    expect(res.body.uptime).toBeDefined();
    expect(res.body.timestamp).toBeDefined();
  });
});
