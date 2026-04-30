import express from 'express';
import { updatePersonalData, createCompany, updateLogo, getUser, deleteUser, inviteUser } from '../controllers/user.controller.js';
import { validate } from '../middleware/validate.js';
import { protect } from '../middleware/auth.middleware.js';
import { uploadLogo } from '../middleware/upload.js';
import { personalDataSchema, companyDataSchema, inviteSchema } from '../validators/user.validator.js';

const router = express.Router();

router.use(protect);

/**
 * @swagger
 * /api/user:
 *   get:
 *     summary: Obtener usuario autenticado
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Datos del usuario con compañía populada
 */
router.get('/', getUser);

/**
 * @swagger
 * /api/user/register:
 *   put:
 *     summary: Actualizar datos personales del usuario
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, lastName, nif]
 *             properties:
 *               name:
 *                 type: string
 *               lastName:
 *                 type: string
 *               nif:
 *                 type: string
 *     responses:
 *       200:
 *         description: Datos actualizados
 */
router.put('/register', validate(personalDataSchema), updatePersonalData);

/**
 * @swagger
 * /api/user/company:
 *   patch:
 *     summary: Crear o actualizar compañía
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               cif:
 *                 type: string
 *               isFreelance:
 *                 type: boolean
 *               address:
 *                 $ref: '#/components/schemas/Address'
 *     responses:
 *       201:
 *         description: Compañía creada
 *       400:
 *         description: Usuario ya tiene compañía
 *       403:
 *         description: Usuario no verificado o no admin
 */
router.patch('/company', validate(companyDataSchema), createCompany);

/**
 * @swagger
 * /api/user/logo:
 *   patch:
 *     summary: Subir logo de la compañía
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               logo:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Logo actualizado
 *       400:
 *         description: No se subió archivo o usuario sin compañía
 */
router.patch('/logo', uploadLogo.single('logo'), updateLogo);

/**
 * @swagger
 * /api/user:
 *   delete:
 *     summary: Eliminar usuario
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: soft
 *         schema:
 *           type: boolean
 *         description: Si true, soft delete
 *     responses:
 *       200:
 *         description: Usuario eliminado
 */
router.delete('/', deleteUser);

/**
 * @swagger
 * /api/user/invite:
 *   post:
 *     summary: Invitar un usuario a la compañía
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *     responses:
 *       200:
 *         description: Invitación enviada
 *       400:
 *         description: Usuario ya existe
 *       403:
 *         description: Solo admins pueden invitar
 */
router.post('/invite', validate(inviteSchema), inviteUser);

export default router;
