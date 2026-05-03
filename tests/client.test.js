import supertest from 'supertest';
import { connect, closeDatabase, clearDatabase } from './setup.js';
import app from '../src/app.js';

const request = supertest(app);

let token;
let companyId;

beforeAll(async () => {
  await connect();
});

afterAll(async () => {
  await closeDatabase();
});

afterEach(async () => {
  await clearDatabase();
  token = null;
  companyId = null;
});

const setupUser = async () => {
  const registerRes = await request
    .post('/api/user/register')
    .send({ email: 'client-test@test.com', password: 'password123' });

  token = registerRes.body.token;

  const { User } = await import('../src/models/User.js');
  const user = await User.findOne({ email: 'client-test@test.com' });

  await request
    .put('/api/user/validation')
    .set('Authorization', `Bearer ${token}`)
    .send({ code: user.verificationCode });

  await request
    .put('/api/user/register')
    .set('Authorization', `Bearer ${token}`)
    .send({ name: 'Test', lastName: 'User', nif: '11111111A' });

  const companyRes = await request
    .patch('/api/user/company')
    .set('Authorization', `Bearer ${token}`)
    .send({ name: 'Test Company', cif: 'B11111111', isFreelance: false });

  companyId = companyRes.body.data.company._id;
};

describe('POST /api/client', () => {
  it('should create a client', async () => {
    await setupUser();

    const res = await request
      .post('/api/client')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Cliente García',
        cif: 'A12345678',
        email: 'garcia@test.com',
        phone: '912345678'
      });

    expect(res.status).toBe(201);
    expect(res.body.data.client.name).toBe('Cliente García');
    expect(res.body.data.client.company).toBe(companyId);
  });

  it('should fail with duplicate CIF in same company', async () => {
    await setupUser();

    await request
      .post('/api/client')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Client 1', cif: 'DUPCIF123' });

    const res = await request
      .post('/api/client')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Client 2', cif: 'DUPCIF123' });

    expect(res.status).toBe(409);
  });

  it('should fail without authentication', async () => {
    const res = await request
      .post('/api/client')
      .send({ name: 'Client', cif: 'B99999999' });

    expect(res.status).toBe(401);
  });
});

describe('GET /api/client', () => {
  it('should list clients with pagination', async () => {
    await setupUser();

    await request.post('/api/client').set('Authorization', `Bearer ${token}`).send({ name: 'Client A', cif: 'CIFA001' });
    await request.post('/api/client').set('Authorization', `Bearer ${token}`).send({ name: 'Client B', cif: 'CIFB002' });

    const res = await request
      .get('/api/client?page=1&limit=10')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(2);
    expect(res.body.totalItems).toBe(2);
    expect(res.body.currentPage).toBe(1);
  });

  it('should filter clients by name', async () => {
    await setupUser();

    await request.post('/api/client').set('Authorization', `Bearer ${token}`).send({ name: 'García SL', cif: 'CIFG001' });
    await request.post('/api/client').set('Authorization', `Bearer ${token}`).send({ name: 'López SA', cif: 'CIFL002' });

    const res = await request
      .get('/api/client?name=García')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(1);
    expect(res.body.data[0].name).toBe('García SL');
  });
});

describe('GET /api/client/:id', () => {
  it('should get a specific client', async () => {
    await setupUser();

    const createRes = await request
      .post('/api/client')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Specific Client', cif: 'SPEC001' });

    const clientId = createRes.body.data.client._id;

    const res = await request
      .get(`/api/client/${clientId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.client.name).toBe('Specific Client');
  });

  it('should return 404 for non-existent client', async () => {
    await setupUser();

    const res = await request
      .get('/api/client/000000000000000000000000')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(404);
  });
});

describe('PUT /api/client/:id', () => {
  it('should update a client', async () => {
    await setupUser();

    const createRes = await request
      .post('/api/client')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Old Name', cif: 'UPD001' });

    const clientId = createRes.body.data.client._id;

    const res = await request
      .put(`/api/client/${clientId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'New Name' });

    expect(res.status).toBe(200);
    expect(res.body.data.client.name).toBe('New Name');
  });
});

describe('DELETE /api/client/:id', () => {
  it('should soft delete a client', async () => {
    await setupUser();

    const createRes = await request
      .post('/api/client')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'To Archive', cif: 'ARCH001' });

    const clientId = createRes.body.data.client._id;

    const res = await request
      .delete(`/api/client/${clientId}?soft=true`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.message).toContain('archived');

    const getRes = await request
      .get(`/api/client/${clientId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(getRes.status).toBe(404);
  });

  it('should hard delete a client', async () => {
    await setupUser();

    const createRes = await request
      .post('/api/client')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'To Delete', cif: 'DEL001' });

    const clientId = createRes.body.data.client._id;

    const res = await request
      .delete(`/api/client/${clientId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.message).toContain('permanently');
  });
});

describe('GET /api/client/archived', () => {
  it('should list archived clients', async () => {
    await setupUser();

    const createRes = await request
      .post('/api/client')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Archived Client', cif: 'ARCHLIST001' });

    const clientId = createRes.body.data.client._id;

    await request
      .delete(`/api/client/${clientId}?soft=true`)
      .set('Authorization', `Bearer ${token}`);

    const res = await request
      .get('/api/client/archived')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(1);
    expect(res.body.data[0].name).toBe('Archived Client');
  });
});

describe('PATCH /api/client/:id/restore', () => {
  it('should restore an archived client', async () => {
    await setupUser();

    const createRes = await request
      .post('/api/client')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Restorable', cif: 'REST001' });

    const clientId = createRes.body.data.client._id;

    await request
      .delete(`/api/client/${clientId}?soft=true`)
      .set('Authorization', `Bearer ${token}`);

    const res = await request
      .patch(`/api/client/${clientId}/restore`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.client.deleted).toBe(false);
  });
});
