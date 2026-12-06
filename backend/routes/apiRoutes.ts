import { Router } from 'express';
import {
  handleGetAnalytics,
  handleGetDiagnostics,
  handleGetEvents,
  handleGetHardwareCommand,
  handleGetSensors,
  handleGetStatus,
  handlePostHardwareDisconnect,
  handlePostHardwareTelemetry,
  handlePostLight,
  handlePostSettings,
  handleStreamSse,
} from '../controllers/systemController';

const apiRouter = Router();

apiRouter.get('/status', handleGetStatus);
apiRouter.get('/sensors', handleGetSensors);
apiRouter.get('/events', handleGetEvents);
apiRouter.get('/diagnostics', handleGetDiagnostics);
apiRouter.get('/analytics', handleGetAnalytics);
apiRouter.get('/stream', handleStreamSse);

apiRouter.post('/hardware/telemetry', handlePostHardwareTelemetry);
apiRouter.post('/hardware/disconnect', handlePostHardwareDisconnect);
apiRouter.get('/hardware/command', handleGetHardwareCommand);

apiRouter.post('/light', handlePostLight);
apiRouter.post('/settings', handlePostSettings);

export default apiRouter;
