import { jest } from '@jest/globals';
import supertest from 'supertest';
import { connect, closeDatabase, clearDatabase } from './setup.js';
import app from '../src/app.js';

const request = supertest(app);

beforeAll(async () => {
  await connect();
});

afterEach(async () => {
  await clearDatabase();
});

afterAll(async () => {
  await closeDatabase();
});

const registerAndLogin = async (email = 'test@example.com', password = 'password123') => {
  const registerRes = await request
    .post('/api/user/register')
    .send({ email, password });

  return registerRes.body.token;
};

const registerVerifyAndLogin = async (email = 'test@example.com', password = 'password123') => {
  const registerRes = await request
    .post('/api/user/register')
    .send({ email, password });

  const token = registerRes.body.token;

  const { User } = await import('../src/models/User.js');
  const user = await User.findOne({ email });

  await request
    .put('/api/user/validation')
    .set('Authorization', `Bearer ${token}`)
    .send({ code: user.verificationCode });

  return token;
};

describe('POST /api/user/register', () => {
  it('should register a new user', async () => {
    const res = await request
      .post('/api/user/register')
      .send({ email: 'newuser@test.com', password: 'password123' });

    expect(res.status).toBe(201);
    expect(res.body.status).toBe('success');
    expect(res.body.token).toBeDefined();
    expect(res.body.data.user.email).toBe('newuser@test.com');
  });

  it('should fail with invalid email', async () => {
    const res = await request
      .post('/api/user/register')
      .send({ email: 'invalid', password: 'password123' });

    expect(res.status).toBe(400);
  });

  it('should fail with short password', async () => {
    const res = await request
      .post('/api/user/register')
      .send({ email: 'test@test.com', password: '123' });

    expect(res.status).toBe(400);
  });

  it('should fail with duplicate email', async () => {
    await request.post('/api/user/register').send({ email: 'dup@test.com', password: 'password123' });
    const res = await request.post('/api/user/register').send({ email: 'dup@test.com', password: 'password123' });

    expect(res.status).toBe(409);
  });
});

describe('PUT /api/user/validation', () => {
  it('should validate email with correct code', async () => {
    const registerRes = await request
      .post('/api/user/register')
      .send({ email: 'verify@test.com', password: 'password123' });

    const token = registerRes.body.token;

    const { User } = await import('../src/models/User.js');
    const user = await User.findOne({ email: 'verify@test.com' });

    const res = await request
      .put('/api/user/validation')
      .set('Authorization', `Bearer ${token}`)
      .send({ code: user.verificationCode });

    expect(res.status).toBe(200);
    expect(res.body.message).toBe('Email successfully verified');
  });

  it('should fail with wrong code', async () => {
    const token = await registerAndLogin('wrongcode@test.com');

    const res = await request
      .put('/api/user/validation')
      .set('Authorization', `Bearer ${token}`)
      .send({ code: '000000' });

    expect(res.status).toBe(400);
  });
});

describe('POST /api/user/login', () => {
  it('should login with valid credentials', async () => {
    await request.post('/api/user/register').send({ email: 'login@test.com', password: 'password123' });

    const res = await request
      .post('/api/user/login')
      .send({ email: 'login@test.com', password: 'password123' });

    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  it('should fail with wrong password', async () => {
    await request.post('/api/user/register').send({ email: 'wrongpw@test.com', password: 'password123' });

    const res = await request
      .post('/api/user/login')
      .send({ email: 'wrongpw@test.com', password: 'wrongpassword' });

    expect(res.status).toBe(401);
  });

  it('should fail with non-existent email', async () => {
    const res = await request
      .post('/api/user/login')
      .send({ email: 'noexist@test.com', password: 'password123' });

    expect(res.status).toBe(401);
  });
});

describe('GET /api/user', () => {
  it('should get authenticated user', async () => {
    const token = await registerAndLogin('getuser@test.com');

    const res = await request
      .get('/api/user')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe('getuser@test.com');
  });

  it('should fail without token', async () => {
    const res = await request.get('/api/user');

    expect(res.status).toBe(401);
  });
});

describe('PUT /api/user/register (personal data)', () => {
  it('should update personal data', async () => {
    const token = await registerAndLogin('personal@test.com');

    const res = await request
      .put('/api/user/register')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Juan', lastName: 'García', nif: '12345678A' });

    expect(res.status).toBe(200);
    expect(res.body.data.user.name).toBe('Juan');
  });
});

describe('PATCH /api/user/company', () => {
  it('should create a company for verified user', async () => {
    const token = await registerVerifyAndLogin('company@test.com');

    await request
      .put('/api/user/register')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Test', lastName: 'User', nif: '12345678B' });

    const res = await request
      .patch('/api/user/company')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Test Company', cif: 'B12345678', isFreelance: false });

    expect(res.status).toBe(201);
    expect(res.body.data.company.name).toBe('Test Company');
  });

  it('should fail for unverified user', async () => {
    const token = await registerAndLogin('unverified@test.com');

    const res = await request
      .patch('/api/user/company')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Company', cif: 'B99999999', isFreelance: false });

    expect(res.status).toBe(403);
  });
});

describe('DELETE /api/user', () => {
  it('should soft delete user', async () => {
    const token = await registerAndLogin('softdel@test.com');

    const res = await request
      .delete('/api/user?soft=true')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.message).toContain('archived');
  });
});
