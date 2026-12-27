const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/metaController');
const { openApiSpec, renderDocsHtml } = require('../openapi/spec');

router.get('/health', ctrl.getHealth);
router.get('/meta', ctrl.getMeta);
router.get('/resources/official', ctrl.getOfficialResources);
router.get('/openapi.json', (_req, res) => res.json(openApiSpec));
router.get('/docs', (_req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(renderDocsHtml());
});

module.exports = router;
