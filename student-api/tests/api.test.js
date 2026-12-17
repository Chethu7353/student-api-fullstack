const test = require('node:test');
const assert = require('node:assert/strict');

process.env.USE_MEMORY_DB = 'true';

const { startServer, stopServer } = require('../server');

let server;
let baseUrl;
let createdStudentId;
let accessToken;
let refreshToken;

test.before(async () => {
  server = await startServer(0);
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

test.after(async () => {
  await stopServer(server);
});

test('B1: GET /health returns 200 { status: "ok" }', async () => {
  const res = await fetch(`${baseUrl}/health`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.deepEqual(body, { status: 'ok' });
});

test('B3: POST /api/students creates a student and validates input', async () => {
  const invalidRes = await fetch(`${baseUrl}/api/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'M', rollNumber: '', email: 'not-an-email' })
  });
  assert.equal(invalidRes.status, 400);
  const invalidBody = await invalidRes.json();
  assert.equal(invalidBody.success, false);

  const res = await fetch(`${baseUrl}/api/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Student Alpha',
      rollNumber: '1AT22IS042',
      email: 'alpha@dept.edu',
      marks: [
        { subject: 'DBMS', score: 92 },
        { subject: 'AI Lab', score: 96 }
      ]
    })
  });
  assert.equal(res.status, 201);
  const body = await res.json();
  assert.equal(body.success, true);
  assert.ok(body.id);
  assert.equal(body.data.name, 'Student Alpha');
  createdStudentId = body.id;
});

test('B3 & B4: GET /api/students supports pagination, search, and marks sort', async () => {
  await fetch(`${baseUrl}/api/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Student Beta',
      rollNumber: '1AT22IS011',
      email: 'beta@dept.edu',
      marks: [{ subject: 'DBMS', score: 70 }]
    })
  });

  await fetch(`${baseUrl}/api/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Student Gamma',
      rollNumber: '1AT22IS005',
      email: 'gamma@dept.edu',
      marks: [{ subject: 'DBMS', score: 85 }]
    })
  });

  const listRes = await fetch(`${baseUrl}/api/students?page=1&limit=2&sort=-marks`);
  assert.equal(listRes.status, 200);
  const listBody = await listRes.json();
  assert.equal(listBody.success, true);
  assert.equal(listBody.total, 3);
  assert.equal(listBody.page, 1);
  assert.equal(listBody.limit, 2);
  assert.equal(listBody.totalPages, 2);
  assert.equal(listBody.data.length, 2);
  assert.equal(listBody.data[0].name, 'Student Alpha');

  const searchRes = await fetch(`${baseUrl}/api/students?search=gamma`);
  const searchBody = await searchRes.json();
  assert.equal(searchBody.success, true);
  assert.equal(searchBody.total, 1);
});

test('B3: GET /api/students/:id returns student or 404', async () => {
  const res = await fetch(`${baseUrl}/api/students/${createdStudentId}`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.success, true);
  assert.equal(body.data.rollNumber, '1AT22IS042');

  const missingRes = await fetch(`${baseUrl}/api/students/507f1f77bcf86cd799439011`);
  assert.equal(missingRes.status, 404);
  const missingBody = await missingRes.json();
  assert.equal(missingBody.success, false);
});

test('B5: Auth register, login, refresh, and protected PUT/PATCH/DELETE', async () => {
  const unauthDelete = await fetch(`${baseUrl}/api/students/${createdStudentId}`, {
    method: 'DELETE'
  });
  assert.equal(unauthDelete.status, 401);

  const regRes = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Department Admin',
      email: 'admin@dept.edu',
      password: 'password123'
    })
  });
  assert.equal(regRes.status, 201);
  const regBody = await regRes.json();
  assert.equal(regBody.success, true);
  assert.ok(regBody.token);
  assert.ok(regBody.refreshToken);

  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'admin@dept.edu',
      password: 'password123'
    })
  });
  assert.equal(loginRes.status, 200);
  const loginBody = await loginRes.json();
  accessToken = loginBody.token;
  refreshToken = loginBody.refreshToken;

  const refreshRes = await fetch(`${baseUrl}/api/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken })
  });
  assert.equal(refreshRes.status, 200);
  const refreshBody = await refreshRes.json();
  accessToken = refreshBody.token;

  const patchRes = await fetch(`${baseUrl}/api/students/${createdStudentId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`
    },
    body: JSON.stringify({ isActive: false })
  });
  assert.equal(patchRes.status, 200);
  const patchBody = await patchRes.json();
  assert.equal(patchBody.data.isActive, false);

  const putRes = await fetch(`${baseUrl}/api/students/${createdStudentId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`
    },
    body: JSON.stringify({
      name: 'Student Alpha Updated',
      rollNumber: '1AT22IS042',
      email: 'alpha@dept.edu',
      marks: [{ subject: 'DBMS', score: 98 }],
      isActive: true
    })
  });
  assert.equal(putRes.status, 200);
  const putBody = await putRes.json();
  assert.equal(putBody.data.name, 'Student Alpha Updated');

  const delRes = await fetch(`${baseUrl}/api/students/${createdStudentId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${accessToken}` }
  });
  assert.equal(delRes.status, 204);
});
