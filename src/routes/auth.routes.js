import express from 'express';
import {
  register,
  validateEmail,
  login,
  refresh,
  logout
} from '../controllers/auth.controller.js';
import { validate } from '../middleware/validate.js';
import { protect } from '../middleware/auth.middleware.js';
import {
  registerSchema,
  loginSchema,
  validateEmailSchema,
  refreshTokenSchema
} from '../validators/user.validator.js';

const router = express.Router();

/**
 * @swagger
 * /api/user/register:
 *   post:
 *     summary: Registro de usuario
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *                 minLength: 8
 *           example:
 *             email: "user@example.com"
 *             password: "password123"
 *     responses:
 *       201:
 *         description: Usuario registrado correctamente
 *       400:
 *         description: Error de validación
 *       409:
 *         description: Email ya registrado
 */
router.post('/register', validate(registerSchema), register);

/**
 * @swagger
 * /api/user/validation:
 *   put:
 *     summary: Validación del email con código
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [code]
 *             properties:
 *               code:
 *                 type: string
 *           example:
 *             code: "123456"
 *     responses:
 *       200:
 *         description: Email verificado
 *       400:
 *         description: Código inválido
 *       429:
 *         description: Demasiados intentos
 */
router.put('/validation', protect, validate(validateEmailSchema), validateEmail);

/**
 * @swagger
 * /api/user/login:
 *   post:
 *     summary: Login
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *           example:
 *             email: "user@example.com"
 *             password: "password123"
 *     responses:
 *       200:
 *         description: Login exitoso, devuelve token JWT
 *       401:
 *         description: Credenciales incorrectas
 */
router.post('/login', validate(loginSchema), login);

/**
 * @swagger
 * /api/user/refresh:
 *   post:
 *     summary: Refrescar token de acceso
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [refreshToken]
 *             properties:
 *               refreshToken:
 *                 type: string
 *     responses:
 *       200:
 *         description: Nuevos tokens generados
 *       401:
 *         description: Token inválido o expirado
 */
router.post('/refresh', validate(refreshTokenSchema), refresh);

/**
 * @swagger
 * /api/user/logout:
 *   post:
 *     summary: Logout
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Logout exitoso
 */
router.post('/logout', protect, logout);

export default router;
