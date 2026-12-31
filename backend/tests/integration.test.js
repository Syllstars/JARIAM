// Tests d'intégration sur une VRAIE base PostgreSQL.
//
// Contrairement aux tests unitaires (qui simulent la base et l'authentification
// et passent donc même quand les accès sont cassés), ceux-ci démarrent l'app
// réelle et vérifient de bout en bout l'authentification, les rôles et une
// création. Ils ne s'exécutent que si RUN_DB_TESTS=1 et qu'une base est
// joignable (la CI fournit un service PostgreSQL) ; sinon ils sont ignorés,
// pour que `npm test` reste vert en local sans base.

const request = require('supertest');

const RUN = process.env.RUN_DB_TESTS === '1';
const d = RUN ? describe : describe.skip;

d('Intégration (base réelle)', () => {
  let app, sequelize, User;
  let adminToken, empToken;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET =
      process.env.JWT_SECRET && process.env.JWT_SECRET.length >= 32
        ? process.env.JWT_SECRET
        : 'ci_test_secret_key_at_least_32_characters_long';

    sequelize = require('../db_setup');
    User = require('../models/user');
    app = require('../server');

    await sequelize.sync();
    await User.destroy({ where: {}, truncate: { cascade: true } });
    await User.create({ username: 'admin', email: 'a@x.io', hashed_password: 'Passw0rd!', role: 'Admin', first_name: 'A', last_name: 'D' });
    await User.create({ username: 'emp', email: 'e@x.io', hashed_password: 'Passw0rd!', role: 'Employee', first_name: 'E', last_name: 'M' });

    adminToken = (await request(app).post('/login').send({ username: 'admin', password: 'Passw0rd!' })).body.token;
    empToken = (await request(app).post('/login').send({ username: 'emp', password: 'Passw0rd!' })).body.token;
  });

  afterAll(async () => {
    if (sequelize) await sequelize.close();
  });

  test('la connexion renvoie un token', () => {
    expect(typeof adminToken).toBe('string');
    expect(adminToken.length).toBeGreaterThan(20);
  });

  test('route admin sans jeton -> 401', async () => {
    await request(app).get('/admin/audit').expect(401);
  });

  test('route admin avec un Employee -> 403', async () => {
    await request(app).get('/admin/audit').set('Authorization', `Bearer ${empToken}`).expect(403);
  });

  test('route admin avec un Admin -> 200', async () => {
    await request(app).get('/admin/audit').set('Authorization', `Bearer ${adminToken}`).expect(200);
  });

  test('création d\'un utilisateur puis connexion avec ce compte', async () => {
    await request(app)
      .post('/api/users/create')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ username: 'bob', email: 'bob@x.io', password: 'Passw0rd!', first_name: 'B', last_name: 'B', role: 'Manager' })
      .expect(201);

    const login = await request(app).post('/login').send({ username: 'bob', password: 'Passw0rd!' });
    expect(login.status).toBe(200);
    expect(login.body.token).toBeTruthy();
  });

  test('la réponse de création ne divulgue pas le hash du mot de passe', async () => {
    const res = await request(app)
      .post('/api/users/create')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ username: 'carol', email: 'carol@x.io', password: 'Passw0rd!', first_name: 'C', last_name: 'R' });
    expect(res.status).toBe(201);
    expect(res.body.hashed_password).toBeUndefined();
  });

  test('un Employee ne peut pas créer de ressource -> 403', async () => {
    await request(app)
      .post('/api/ressources')
      .set('Authorization', `Bearer ${empToken}`)
      .send({ name: 'x', type: 'human', description: 'd', quantity: 1, unit: 'units', cost: 1 })
      .expect(403);
  });

  test('affectation manuelle : un employé ne voit un projet qu\'une fois affecté (faille n°9)', async () => {
    const admin = await User.findOne({ where: { username: 'admin' } });
    const emp = await User.findOne({ where: { username: 'emp' } });

    // L'admin crée un projet
    const create = await request(app)
      .post('/api/home/new')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Projet X', description: 'desc', start_date: '2027-01-01', end_date: '2027-02-01', budget: 1000, priority: 'medium', status: 'in progress', manager_id: admin.id });
    expect(create.status).toBe(201);
    const projectId = create.body.id;

    // La liste complète des projets est réservée aux Admin/Manager
    await request(app).get('/api/home/').set('Authorization', `Bearer ${empToken}`).expect(403);

    // Avant affectation : l'employé n'accède pas au projet
    await request(app).get(`/api/home/${projectId}`).set('Authorization', `Bearer ${empToken}`).expect(403);

    // L'admin affecte l'employé au projet
    await request(app)
      .post(`/api/home/${projectId}/assign`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ userId: emp.id })
      .expect(201);

    // Après affectation : l'employé accède au projet et le voit dans ses projets
    await request(app).get(`/api/home/${projectId}`).set('Authorization', `Bearer ${empToken}`).expect(200);
    const mine = await request(app).get('/api/home/user-projects').set('Authorization', `Bearer ${empToken}`);
    expect(mine.status).toBe(200);
    expect(mine.body.some((p) => p.id === projectId)).toBe(true);

    // Un employé ne peut pas affecter quelqu'un
    await request(app)
      .post(`/api/home/${projectId}/assign`)
      .set('Authorization', `Bearer ${empToken}`)
      .send({ userId: admin.id })
      .expect(403);
  });

  test('session par cookie HttpOnly + protection CSRF (faille n°11)', async () => {
    const admin = await User.findOne({ where: { username: 'admin' } });

    const login = await request(app).post('/login').send({ username: 'admin', password: 'Passw0rd!' });
    expect(login.status).toBe(200);
    expect(login.body.user).toMatchObject({ id: admin.id, username: 'admin', role: 'Admin' });

    const setCookies = login.headers['set-cookie'] || [];
    const tokenCookie = setCookies.find((c) => c.startsWith('token='));
    const csrfCookie = setCookies.find((c) => c.startsWith('csrfToken='));
    expect(tokenCookie).toMatch(/HttpOnly/i);   // jeton illisible par le JS (anti-XSS)
    expect(csrfCookie).toBeDefined();
    expect(csrfCookie).not.toMatch(/HttpOnly/i); // CSRF lisible côté client (double-submit)

    const cookieHeader = setCookies.map((c) => c.split(';')[0]).join('; ');
    const csrf = csrfCookie.split(';')[0].split('=')[1];
    const projectBody = { name: 'Projet CSRF', description: 'd', start_date: '2027-03-01', end_date: '2027-04-01', budget: 500, priority: 'medium', status: 'in progress', manager_id: admin.id };

    // Authentifié par cookie, une mutation SANS en-tête CSRF est refusée.
    await request(app).post('/api/home/new').set('Cookie', cookieHeader).send(projectBody).expect(403);

    // Avec l'en-tête CSRF correspondant, elle passe.
    await request(app).post('/api/home/new').set('Cookie', cookieHeader).set('X-CSRF-Token', csrf).send(projectBody).expect(201);

    // Les clients Bearer ne sont pas soumis au CSRF (aucun cookie ambiant).
    await request(app).post('/api/home/new').set('Authorization', `Bearer ${adminToken}`).send({ ...projectBody, name: 'Projet Bearer' }).expect(201);

    // Déconnexion : les cookies de session sont effacés.
    const logout = await request(app).post('/logout').set('Cookie', cookieHeader).set('X-CSRF-Token', csrf);
    expect(logout.status).toBe(200);
    const cleared = logout.headers['set-cookie'] || [];
    expect(cleared.some((c) => c.startsWith('token='))).toBe(true); // clearCookie renvoie un token= vide expiré
  });
});
