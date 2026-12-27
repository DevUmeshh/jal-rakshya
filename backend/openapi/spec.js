const openApiSpec = {
  openapi: '3.1.0',
  info: {
    title: 'Jal-Rakshya API',
    version: '2.0.0',
    description:
      'REST API for groundwater snapshot monitoring in Nashik District. Read-only CSV mode on Vercel — zero synthetic history, single threshold source (Safe >= 70, Warning >= 40, Critical < 40).',
  },
  servers: [{ url: '/api', description: 'Same-origin API base' }],
  paths: {
    '/health': {
      get: {
        summary: 'Health check',
        tags: ['System'],
        responses: { 200: { description: 'Service healthy and CSV loaded' } },
      },
    },
    '/meta': {
      get: {
        summary: 'Dataset metadata, shared thresholds, limitations, and official links',
        tags: ['System'],
        responses: { 200: { description: 'Metadata returned' } },
      },
    },
    '/resources/official': {
      get: {
        summary: 'Verified official government portal links (replaces generated gov updates)',
        tags: ['System'],
        responses: { 200: { description: 'Official portal links' } },
      },
    },
    '/locations': {
      get: {
        summary: 'List locations with pagination and search',
        tags: ['Locations'],
        parameters: [
          { name: 'search', in: 'query', schema: { type: 'string' } },
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 500, default: 200 } },
        ],
        responses: { 200: { description: 'Paginated locations' }, 400: { description: 'Invalid query' } },
      },
    },
    '/locations/nearby': {
      get: {
        summary: 'Find nearest monitoring stations by GPS coordinates (Haversine distance)',
        tags: ['Locations'],
        parameters: [
          { name: 'lat', in: 'query', required: true, schema: { type: 'number', minimum: -90, maximum: 90 } },
          { name: 'lng', in: 'query', required: true, schema: { type: 'number', minimum: -180, maximum: 180 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 20, default: 5 } },
        ],
        responses: { 200: { description: 'Nearest stations with distanceKm' }, 400: { description: 'Invalid coordinates' } },
      },
    },
    '/locations/{name}': {
      get: {
        summary: 'Get location coordinates and metadata by exact name',
        tags: ['Locations'],
        parameters: [{ name: 'name', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Location found' }, 404: { description: 'Not found' } },
      },
    },
    '/water/overview/all': {
      get: { summary: 'Latest real snapshot record for every station', tags: ['Water'], responses: { 200: { description: 'All stations overview' } } },
    },
    '/water/stats/district': {
      get: {
        summary: 'District aggregates and status counts (matches district-alerts)',
        tags: ['Water'],
        responses: { 200: { description: 'District stats' } },
      },
    },
    '/water/district-alerts': {
      get: {
        summary: 'District-level threshold alerts and exact status counts',
        tags: ['Water'],
        responses: { 200: { description: 'District alerts' } },
      },
    },
    '/water/rankings': {
      get: { summary: 'Locations ranked by composite Water Score (descending)', tags: ['Water'], responses: { 200: { description: 'Rankings' } } },
    },
    '/water/priority': {
      get: {
        summary: 'Filterable priority list of stressed villages with threshold reasons',
        tags: ['Water'],
        parameters: [
          { name: 'status', in: 'query', schema: { type: 'string', enum: ['Safe', 'Warning', 'Critical'] } },
          { name: 'scarcity', in: 'query', schema: { type: 'string', enum: ['Low', 'Moderate', 'High', 'Severe', 'Extreme'] } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
          { name: 'minDepletion', in: 'query', schema: { type: 'number', minimum: 0, maximum: 100 } },
          { name: 'minDepth', in: 'query', schema: { type: 'number', minimum: 0, maximum: 300 } },
          { name: 'sort', in: 'query', schema: { type: 'string', enum: ['score_asc', 'score_desc', 'depth_desc', 'depletion_desc', 'rainfall_asc'] } },
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 500, default: 50 } },
        ],
        responses: { 200: { description: 'Filtered priority list' }, 400: { description: 'Invalid query' } },
      },
    },
    '/water/compare': {
      get: {
        summary: 'Compare a village with district average & nearby stations (?location=X) or a pair (?loc1=X&loc2=Y)',
        tags: ['Water'],
        parameters: [
          { name: 'location', in: 'query', schema: { type: 'string' } },
          { name: 'nearbyLimit', in: 'query', schema: { type: 'integer', default: 4 } },
          { name: 'loc1', in: 'query', schema: { type: 'string' } },
          { name: 'loc2', in: 'query', schema: { type: 'string' } },
        ],
        responses: { 200: { description: 'Comparison payload' }, 400: { description: 'Missing params' }, 404: { description: 'Location not found' } },
      },
    },
    '/water/search-suggestions': {
      get: {
        summary: 'Autocomplete suggestions with score and status preview',
        tags: ['Water'],
        parameters: [{ name: 'q', in: 'query', schema: { type: 'string' } }],
        responses: { 200: { description: 'Up to 10 suggestions' } },
      },
    },
    '/water/heatmap-data': {
      get: { summary: 'Latitude/longitude intensity points for map view', tags: ['Water'], responses: { 200: { description: 'Heatmap array' } } },
    },
    '/water/{location}': {
      get: {
        summary: 'Real recorded rows for a location (never synthetic)',
        tags: ['Water'],
        parameters: [{ name: 'location', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Location rows' }, 404: { description: 'Not found' } },
      },
    },
    '/water/{location}/latest': {
      get: { summary: 'Latest real row for a location', tags: ['Water'], responses: { 200: { description: 'Latest record' }, 404: { description: 'Not found' } } },
    },
    '/water/{location}/summary': {
      get: { summary: 'Plain-language answer, 3 actions, nearest stations, and trend availability', tags: ['Water'], responses: { 200: { description: 'Summary' }, 404: { description: 'Not found' } } },
    },
    '/water/{location}/alerts': {
      get: { summary: 'Threshold-based alerts (trend alerts only if >= 3 real years)', tags: ['Water'], responses: { 200: { description: 'Alerts' }, 404: { description: 'Not found' } } },
    },
    '/water/{location}/predictions': {
      get: { summary: 'Linear regression forecast only when >= 3 real years exist', tags: ['Water'], responses: { 200: { description: 'Forecast or honest unavailable reason' }, 404: { description: 'Not found' } } },
    },
    '/water/{location}/yearly-changes': {
      get: { summary: 'Year-over-year changes only when >= 2 real years exist', tags: ['Water'], responses: { 200: { description: 'Changes or honest unavailable reason' }, 404: { description: 'Not found' } } },
    },
    '/upload/csv': {
      post: {
        summary: 'Protected admin CSV upload with strict Zod row & range validation',
        tags: ['Admin'],
        security: [{ adminToken: [] }],
        responses: {
          200: { description: 'All rows valid and loaded into memory' },
          400: { description: 'Validation failed (rejected-row report returned)' },
          401: { description: 'Invalid or missing token' },
          413: { description: 'File exceeds 5 MB limit' },
          503: { description: 'Upload disabled (ADMIN_UPLOAD_TOKEN not set)' },
        },
      },
    },
  },
  components: {
    securitySchemes: {
      adminToken: { type: 'apiKey', in: 'header', name: 'x-admin-token' },
    },
  },
};

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderDocsHtml() {
  const rows = [];
  for (const [routePath, methods] of Object.entries(openApiSpec.paths)) {
    for (const [method, spec] of Object.entries(methods)) {
      const m = method.toUpperCase();
      const color = m === 'POST' ? '#0f766e' : '#4338ca';
      const params = (spec.parameters || [])
        .map((p) => `<code>${escapeHtml(p.name)}</code> (${escapeHtml(p.in)}${p.required ? ', required' : ''})`)
        .join(', ');
      const statuses = Object.entries(spec.responses || {})
        .map(([code, r]) => `<li><strong>${escapeHtml(code)}</strong>: ${escapeHtml(r.description)}</li>`)
        .join('');
      rows.push(`
        <section class="card">
          <div class="head">
            <span class="badge" style="background:${color}">${m}</span>
            <code class="path">/api${escapeHtml(routePath)}</code>
            <span class="tag">${escapeHtml((spec.tags || [])[0] || '')}</span>
          </div>
          <p>${escapeHtml(spec.summary)}</p>
          ${params ? `<p class="meta"><strong>Parameters:</strong> ${params}</p>` : ''}
          <ul>${statuses}</ul>
        </section>
      `);
    }
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Jal-Rakshya API Docs</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; margin: 0; padding: 24px; background: #f8fafc; color: #0f172a; line-height: 1.5; }
    .wrap { max-width: 920px; margin: 0 auto; }
    header { margin-bottom: 24px; padding-bottom: 16px; border-bottom: 1px solid #e2e8f0; }
    h1 { margin: 0 0 6px; font-size: 26px; }
    p.lead { margin: 0 0 10px; color: #475569; }
    a { color: #4338ca; }
    .card { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px 18px; margin-bottom: 12px; }
    .head { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-bottom: 6px; }
    .badge { color: #fff; font-weight: 700; font-size: 11px; padding: 3px 8px; border-radius: 6px; letter-spacing: 0.04em; }
    .path { font-size: 14px; font-weight: 600; }
    .tag { margin-left: auto; font-size: 11px; color: #64748b; background: #f1f5f9; padding: 2px 8px; border-radius: 99px; }
    .meta { font-size: 13px; color: #334155; }
    ul { margin: 8px 0 0; padding-left: 20px; font-size: 13px; color: #475569; }
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <h1>${escapeHtml(openApiSpec.info.title)} v${escapeHtml(openApiSpec.info.version)}</h1>
      <p class="lead">${escapeHtml(openApiSpec.info.description)}</p>
      <p class="meta">Machine-readable spec: <a href="/api/openapi.json">/api/openapi.json</a> &middot; <a href="/api/meta">/api/meta</a></p>
    </header>
    ${rows.join('\n')}
  </div>
</body>
</html>`;
}

module.exports = { openApiSpec, renderDocsHtml };
