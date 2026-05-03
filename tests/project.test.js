import supertest from 'supertest';
import { connect, closeDatabase, clearDatabase } from './setup.js';
import app from '../src/app.js';

const request = supertest(app);
let token, clientId;

beforeAll(async () => { await connect(); });
afterAll(async () => { await closeDatabase(); });
afterEach(async () => { await clearDatabase(); token = null; clientId = null; });

const setupUserAndClient = async () => {
  const reg = await request.post('/api/user/register').send({ email: 'proj@test.com', password: 'password123' });
  token = reg.body.token;
  const { User } = await import('../src/models/User.js');
  const u = await User.findOne({ email: 'proj@test.com' });
  await request.put('/api/user/validation').set('Authorization', `Bearer ${token}`).send({ code: u.verificationCode });
  await request.put('/api/user/register').set('Authorization', `Bearer ${token}`).send({ name: 'T', lastName: 'U', nif: '22222222A' });
  await request.patch('/api/user/company').set('Authorization', `Bearer ${token}`).send({ name: 'Proj Co', cif: 'B22222222', isFreelance: false });
  const cl = await request.post('/api/client').set('Authorization', `Bearer ${token}`).send({ name: 'Proj Client', cif: 'PC001' });
  clientId = cl.body.data.client._id;
};

describe('POST /api/project', () => {
  it('should create a project', async () => {
    await setupUserAndClient();
    const res = await request.post('/api/project').set('Authorization', `Bearer ${token}`).send({ name: 'Reforma', projectCode: 'P-001', client: clientId });
    expect(res.status).toBe(201);
    expect(res.body.data.project.name).toBe('Reforma');
  });

  it('should fail with duplicate project code', async () => {
    await setupUserAndClient();
    await request.post('/api/project').set('Authorization', `Bearer ${token}`).send({ name: 'P1', projectCode: 'DUP', client: clientId });
    const res = await request.post('/api/project').set('Authorization', `Bearer ${token}`).send({ name: 'P2', projectCode: 'DUP', client: clientId });
    expect(res.status).toBe(409);
  });

  it('should fail with non-existent client', async () => {
    await setupUserAndClient();
    const res = await request.post('/api/project').set('Authorization', `Bearer ${token}`).send({ name: 'P', projectCode: 'X', client: '000000000000000000000000' });
    expect(res.status).toBe(404);
  });
});

describe('GET /api/project', () => {
  it('should list projects with pagination', async () => {
    await setupUserAndClient();
    await request.post('/api/project').set('Authorization', `Bearer ${token}`).send({ name: 'A', projectCode: 'A1', client: clientId });
    await request.post('/api/project').set('Authorization', `Bearer ${token}`).send({ name: 'B', projectCode: 'B1', client: clientId });
    const res = await request.get('/api/project?page=1&limit=10').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(2);
    expect(res.body.totalItems).toBe(2);
  });

  it('should filter by name', async () => {
    await setupUserAndClient();
    await request.post('/api/project').set('Authorization', `Bearer ${token}`).send({ name: 'Reforma Total', projectCode: 'R1', client: clientId });
    await request.post('/api/project').set('Authorization', `Bearer ${token}`).send({ name: 'Instalación', projectCode: 'I1', client: clientId });
    const res = await request.get('/api/project?name=Reforma').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(1);
  });
});

describe('GET /api/project/:id', () => {
  it('should get a specific project', async () => {
    await setupUserAndClient();
    const cr = await request.post('/api/project').set('Authorization', `Bearer ${token}`).send({ name: 'Specific', projectCode: 'SP', client: clientId });
    const res = await request.get(`/api/project/${cr.body.data.project._id}`).set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.project.name).toBe('Specific');
  });
});

describe('PUT /api/project/:id', () => {
  it('should update a project', async () => {
    await setupUserAndClient();
    const cr = await request.post('/api/project').set('Authorization', `Bearer ${token}`).send({ name: 'Old', projectCode: 'UP', client: clientId });
    const res = await request.put(`/api/project/${cr.body.data.project._id}`).set('Authorization', `Bearer ${token}`).send({ name: 'Updated' });
    expect(res.status).toBe(200);
    expect(res.body.data.project.name).toBe('Updated');
  });
});

describe('DELETE /api/project/:id', () => {
  it('should soft delete a project', async () => {
    await setupUserAndClient();
    const cr = await request.post('/api/project').set('Authorization', `Bearer ${token}`).send({ name: 'Archive', projectCode: 'AR', client: clientId });
    const res = await request.delete(`/api/project/${cr.body.data.project._id}?soft=true`).set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
  });

  it('should hard delete a project', async () => {
    await setupUserAndClient();
    const cr = await request.post('/api/project').set('Authorization', `Bearer ${token}`).send({ name: 'Delete', projectCode: 'DL', client: clientId });
    const res = await request.delete(`/api/project/${cr.body.data.project._id}`).set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.message).toContain('permanently');
  });
});

describe('PATCH /api/project/:id/restore', () => {
  it('should restore an archived project', async () => {
    await setupUserAndClient();
    const cr = await request.post('/api/project').set('Authorization', `Bearer ${token}`).send({ name: 'Restorable', projectCode: 'RS', client: clientId });
    const id = cr.body.data.project._id;
    await request.delete(`/api/project/${id}?soft=true`).set('Authorization', `Bearer ${token}`);
    const res = await request.patch(`/api/project/${id}/restore`).set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.project.deleted).toBe(false);
  });
});
