import { Router } from 'express';
import { createUserController, deleteUserController, getUsersController, importUsersController, normalizeLegacyUserUnitNamesController, updateUserController } from '../controllers/userController.js';
import { authorizeRoles } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import { createUserSchema, getUsersSchema, importUsersSchema, normalizeLegacyUserUnitNamesSchema, updateUserSchema, userIdParamSchema } from '../validators/userSchemas.js';

export const userRoutes = Router();

userRoutes.get('/users', authorizeRoles('superadmin', 'admin', 'rs', 'puskesmas'), validate(getUsersSchema), getUsersController);
userRoutes.post('/users/admin/normalize-units', authorizeRoles('superadmin', 'admin'), validate(normalizeLegacyUserUnitNamesSchema), normalizeLegacyUserUnitNamesController);
userRoutes.post('/users', authorizeRoles('superadmin', 'admin', 'rs', 'puskesmas'), validate(createUserSchema), createUserController);
userRoutes.post('/users/import', authorizeRoles('superadmin', 'admin', 'rs', 'puskesmas'), validate(importUsersSchema), importUsersController);
userRoutes.patch('/users/:id', authorizeRoles('superadmin', 'admin', 'rs', 'puskesmas'), validate(updateUserSchema), updateUserController);
userRoutes.delete('/users/:id', authorizeRoles('superadmin', 'admin', 'rs', 'puskesmas'), validate(userIdParamSchema), deleteUserController);