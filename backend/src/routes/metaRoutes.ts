import { Router } from 'express';
import * as ctrl from '../controllers/metaController';
import { openApiSpec, renderDocsHtml } from '../openapi/spec';

const router = Router();
router.get('/health', ctrl.getHealth);
router.get('/meta', ctrl.getMeta);
router.get('/resources/official', ctrl.getOfficialResources);
router.get('/openapi.json', (_req, res) => res.json(openApiSpec));
router.get('/docs', (_req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(renderDocsHtml());
});

export default router;
