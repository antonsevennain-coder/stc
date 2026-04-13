import { Router } from 'express';
import {
	addPatientTherapyChangeController,
    backfillLegacyPatientAccessScopeController,
	createDischargeController,
	evaluatePatientController,
	getPatientLiveFeedController,
	getPatientsController,
	markPatientBackendAlertsReadController,
	reactivatePatientMedicationCatalogController,
	requestExpeditedControlController,
	respondExpeditedControlController,
	stopPatientMedicationCatalogController,
	streamPatientLiveFeedController,
	updatePatientMedicationCatalogController,
	updatePatientKaderAssignmentController,
	updatePatientKaderVisitStatusController,
	updatePatientMedicationTrackerController,
	updatePatientSelfCheckDraftController,
	updatePatientWorkflowStatusController,
} from '../controllers/patientController.js';
import { authorizeRoles } from '../middleware/authorize.js';
import { validate } from '../middleware/validate.js';
import {
	addPatientTherapyChangeSchema,
	dischargeSchema,
	backfillLegacyPatientAccessScopeSchema,
	evaluateSchema,
	reactivatePatientMedicationCatalogSchema,
	requestExpeditedControlSchema,
	respondExpeditedControlSchema,
	stopPatientMedicationCatalogSchema,
	updateKaderAssignmentSchema,
	updatePatientMedicationCatalogSchema,
	updatePatientBackendAlertsReadSchema,
	updateKaderVisitStatusSchema,
	updateMedicationTrackerSchema,
	updateSelfCheckDraftSchema,
	updateWorkflowStatusSchema,
} from '../validators/patientSchemas.js';

export const patientRoutes = Router();

patientRoutes.get('/patients', getPatientsController);
patientRoutes.post('/patients/admin/backfill-access-scope', authorizeRoles('superadmin', 'admin'), validate(backfillLegacyPatientAccessScopeSchema), backfillLegacyPatientAccessScopeController);
patientRoutes.get('/patients/:id/live-feed', authorizeRoles('superadmin', 'pasien'), getPatientLiveFeedController);
patientRoutes.get('/patients/:id/live-stream', authorizeRoles('superadmin', 'pasien'), streamPatientLiveFeedController);
patientRoutes.patch('/patients/:id/backend-alerts/read', authorizeRoles('superadmin', 'pasien'), validate(updatePatientBackendAlertsReadSchema), markPatientBackendAlertsReadController);
patientRoutes.post('/patients/discharge', authorizeRoles('superadmin', 'rs'), validate(dischargeSchema), createDischargeController);
patientRoutes.patch('/patients/:id/workflow-status', authorizeRoles('superadmin', 'rs', 'puskesmas'), validate(updateWorkflowStatusSchema), updatePatientWorkflowStatusController);
patientRoutes.patch('/patients/:id/kader-assignment', authorizeRoles('superadmin', 'puskesmas'), validate(updateKaderAssignmentSchema), updatePatientKaderAssignmentController);
patientRoutes.patch('/patients/:id/kader-visit-status', authorizeRoles('superadmin', 'kader', 'puskesmas'), validate(updateKaderVisitStatusSchema), updatePatientKaderVisitStatusController);
patientRoutes.patch('/patients/:id/medications/:medicationId', authorizeRoles('superadmin', 'puskesmas'), validate(updatePatientMedicationCatalogSchema), updatePatientMedicationCatalogController);
patientRoutes.patch('/patients/:id/medications/:medicationId/stop', authorizeRoles('superadmin', 'puskesmas'), validate(stopPatientMedicationCatalogSchema), stopPatientMedicationCatalogController);
patientRoutes.patch('/patients/:id/medications/:medicationId/reactivate', authorizeRoles('superadmin', 'puskesmas'), validate(reactivatePatientMedicationCatalogSchema), reactivatePatientMedicationCatalogController);
patientRoutes.post('/patients/:id/expedited-control', authorizeRoles('superadmin', 'pasien', 'kader'), validate(requestExpeditedControlSchema), requestExpeditedControlController);
patientRoutes.patch('/patients/:id/expedited-control', authorizeRoles('superadmin', 'puskesmas'), validate(respondExpeditedControlSchema), respondExpeditedControlController);
patientRoutes.patch('/patients/:id/medication-tracker', authorizeRoles('superadmin', 'pasien', 'kader', 'puskesmas'), validate(updateMedicationTrackerSchema), updatePatientMedicationTrackerController);
patientRoutes.patch('/patients/:id/self-check-draft', authorizeRoles('superadmin', 'pasien'), validate(updateSelfCheckDraftSchema), updatePatientSelfCheckDraftController);
patientRoutes.post('/patients/:id/evaluate', authorizeRoles('superadmin', 'kader', 'pasien', 'puskesmas'), validate(evaluateSchema), evaluatePatientController);
patientRoutes.post('/patients/:id/therapy-changes', authorizeRoles('superadmin', 'puskesmas'), validate(addPatientTherapyChangeSchema), addPatientTherapyChangeController);