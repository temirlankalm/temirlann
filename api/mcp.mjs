import { readFileSync } from 'node:fs';
import path from 'node:path';

const PROTOCOL_VERSION = '2025-03-26';
const SERVER_VERSION = '1.0.0';
const BASE_URL = 'https://temr.dev';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers':
    'Content-Type, Accept, Mcp-Session-Id, MCP-Protocol-Version, Authorization',
  'Access-Control-Max-Age': '86400',
};

let cache = null;

function readAsset(relPath, moduleUrl) {
  try {
    return readFileSync(moduleUrl, 'utf8');
  } catch {
    return readFileSync(path.join(process.cwd(), relPath), 'utf8');
  }
}

function getCatalogs() {
  if (cache) return cache;
  const launchRaw = readAsset(
    'data/launch.json',
    new URL('../data/launch.json', import.meta.url)
  );
  const sitesRaw = readAsset(
    'data/sites.json',
    new URL('../data/sites.json', import.meta.url)
  );
  const launchSkill = readAsset(
    'launch/skill.md',
    new URL('../launch/skill.md', import.meta.url)
  );
  const sitesSkill = readAsset(
    'sites/skill.md',
    new URL('../sites/skill.md', import.meta.url)
  );

  cache = {
    launch: JSON.parse(launchRaw),
    sites: JSON.parse(sitesRaw),
    launchRaw,
    sitesRaw,
    launchSkill,
    sitesSkill,
  };
  return cache;
}

function resolveScope(request) {
  const url = new URL(request.url);
  const param = (url.searchParams.get('scope') || '').toLowerCase();
  if (param === 'launch' || param === 'sites') return param;
  const p = url.pathname.toLowerCase();
  if (p.includes('/launch')) return 'launch';
  if (p.includes('/sites')) return 'sites';
  return 'all';
}

function scopeMeta(scope) {
  if (scope === 'launch') {
    return {
      name: 'temr-launch',
      title: 'temr.dev/launch MCP',
      endpoint: `${BASE_URL}/launch/mcp`,
      skillUrl: `${BASE_URL}/launch/skill.md`,
      catalogUrl: `${BASE_URL}/data/launch.json`,
      instructions:
        'Use search_launch_videos, get_launch_video, and get_launch_blueprint to pull curated startup launch video breakdowns (hook, demo, proof, CTA), motion grammar, and storyboard prompts.',
    };
  }
  if (scope === 'sites') {
    return {
      name: 'temr-sites',
      title: 'temr.dev/sites MCP',
      endpoint: `${BASE_URL}/sites/mcp`,
      skillUrl: `${BASE_URL}/sites/skill.md`,
      catalogUrl: `${BASE_URL}/data/sites.json`,
      instructions:
        'Use search_sites, get_site_spec, and get_site_section to pull curated benchmark website design tokens, typography pairings, grid anatomy, and section-by-section implementation prompts.',
    };
  }
  return {
    name: 'temr-libraries',
    title: 'temr.dev Unified MCP (launch + sites)',
    endpoint: `${BASE_URL}/mcp`,
    skillUrl: `${BASE_URL}/llms.txt`,
    catalogUrl: `${BASE_URL}/llms.txt`,
    instructions:
      'Unified MCP server for temr.dev curated libraries: startup launch videos (/launch) and benchmark websites & landings (/sites).',
  };
}

const LAUNCH_TOOLS = [
  {
    name: 'search_launch_videos',
    description:
      'Search curated startup launch videos and product motion films by keyword, visual style, or product category.',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description:
            'Free-text query matching brand, title, tags, motion style, or beat breakdown (e.g. "linear", "kinetic", "voice", "agents").',
        },
        style: {
          type: 'string',
          enum: ['editorial', 'kinetic-ui', 'cinema-3d', 'typography', 'founder-keynote'],
          description: 'Filter by motion direction style.',
        },
        category: {
          type: 'string',
          enum: ['dev-tools', 'ai-agents', 'design', 'workspace', 'creative-ai'],
          description: 'Filter by product category.',
        },
        limit: {
          type: 'integer',
          minimum: 1,
          maximum: 30,
          default: 10,
          description: 'Maximum number of videos to return.',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'get_launch_video',
    description:
      'Retrieve the complete 4-beat anatomy (hook, demo, proof, cta), motion grammar (camera, pacing, typography, sound), verified YouTube URL, and copy-ready agent prompt for a launch video.',
    inputSchema: {
      type: 'object',
      properties: {
        id: {
          type: 'string',
          description: 'Video id (e.g. "linear-new", "raycast-glaze") or brand/title query.',
        },
      },
      required: ['id'],
      additionalProperties: false,
    },
  },
  {
    name: 'get_launch_blueprint',
    description:
      'Generate a tailored 4-beat launch video storyboard, pacing timeline, and motion direction prompt for a product, grounded in a curated reference video.',
    inputSchema: {
      type: 'object',
      properties: {
        productName: {
          type: 'string',
          description: 'Name of the product or feature being launched.',
        },
        productPitch: {
          type: 'string',
          description: '1-2 sentence pitch explaining what the product does and who it is for.',
        },
        style: {
          type: 'string',
          enum: ['editorial', 'kinetic-ui', 'cinema-3d', 'typography', 'founder-keynote'],
          description: 'Preferred visual/motion style.',
        },
        referenceId: {
          type: 'string',
          description: 'Optional specific video id from search_launch_videos to model after.',
        },
      },
      required: ['productName', 'productPitch'],
      additionalProperties: false,
    },
  },
];

const SITES_TOOLS = [
  {
    name: 'search_sites',
    description:
      'Search curated benchmark websites and landing pages by keyword, theme (light/dark), aesthetic style, or category.',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description:
            'Free-text query matching site name, domain, tags, typography, or layout patterns (e.g. "stripe", "grid", "editorial", "mono").',
        },
        theme: {
          type: 'string',
          enum: ['light', 'dark'],
          description: 'Filter by light or dark canvas.',
        },
        style: {
          type: 'string',
          enum: ['swiss-grid', 'tactile', 'editorial', 'cinema', 'brutalist-os'],
          description: 'Filter by structural/visual design style.',
        },
        category: {
          type: 'string',
          enum: ['dev-tools', 'infrastructure', 'ai', 'design', 'consumer', 'registry'],
          description: 'Filter by product category.',
        },
        limit: {
          type: 'integer',
          minimum: 1,
          maximum: 30,
          default: 10,
          description: 'Maximum number of sites to return.',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'get_site_spec',
    description:
      'Retrieve full design tokens (palette hex values + ready CSS variables), typography pairing, grid anatomy, signature motion, section blueprints, and an agent-ready build prompt for a benchmark website.',
    inputSchema: {
      type: 'object',
      properties: {
        id: {
          type: 'string',
          description: 'Site id (e.g. "linear", "stripe", "mintlify", "paper") or name/domain.',
        },
      },
      required: ['id'],
      additionalProperties: false,
    },
  },
  {
    name: 'get_site_section',
    description:
      'Retrieve a focused section blueprint (e.g. hero, feature-grid, rail-grid, bento-grid, sdk-tabs) with its exact implementation prompt and design tokens.',
    inputSchema: {
      type: 'object',
      properties: {
        id: {
          type: 'string',
          description: 'Site id (e.g. "stripe", "linear", "vercel").',
        },
        section: {
          type: 'string',
          description:
            'Section name (e.g. "hero", "feature-grid", "rail-grid"). Omit to list all sections for that site.',
        },
      },
      required: ['id'],
      additionalProperties: false,
    },
  },
];

function getScopedTools(scope) {
  if (scope === 'launch') return LAUNCH_TOOLS;
  if (scope === 'sites') return SITES_TOOLS;
  return [...LAUNCH_TOOLS, ...SITES_TOOLS];
}

function getScopedResources(scope) {
  const launchRes = [
    {
      uri: 'temr://launch/catalog',
      name: 'Launch Videos Catalog (JSON)',
      description: 'Complete structured dataset of curated startup launch videos with 4-beat breakdowns and motion grammar.',
      mimeType: 'application/json',
    },
    {
      uri: 'temr://launch/skill',
      name: 'temr-launch Agent Skill (Markdown)',
      description: 'Installable Agent Skill instructions for scripting and producing launch videos.',
      mimeType: 'text/markdown',
    },
  ];
  const sitesRes = [
    {
      uri: 'temr://sites/catalog',
      name: 'Sites & Landings Catalog (JSON)',
      description: 'Complete structured dataset of benchmark websites with palettes, typography, grids, and section prompts.',
      mimeType: 'application/json',
    },
    {
      uri: 'temr://sites/skill',
      name: 'temr-sites Agent Skill (Markdown)',
      description: 'Installable Agent Skill instructions for designing and building websites from benchmark specs.',
      mimeType: 'text/markdown',
    },
  ];
  if (scope === 'launch') return launchRes;
  if (scope === 'sites') return sitesRes;
  return [...launchRes, ...sitesRes];
}

function getScopedPrompts(scope) {
  const launchPrompts = [
    {
      name: 'script_launch_video',
      description: 'Draft a 4-beat product launch video script and motion spec modeled after a reference from temr.dev/launch.',
      arguments: [
        { name: 'productName', description: 'Product or feature name', required: true },
        { name: 'productPitch', description: 'What the product does in 1-2 sentences', required: true },
        { name: 'referenceId', description: 'Optional video id (e.g. linear-new, raycast-glaze)', required: false },
      ],
    },
  ];
  const sitesPrompts = [
    {
      name: 'design_landing_page',
      description: 'Generate a token-first architecture and section plan for a landing page modeled after a reference from temr.dev/sites.',
      arguments: [
        { name: 'productName', description: 'Product or brand name', required: true },
        { name: 'referenceId', description: 'Reference site id (e.g. stripe, linear, mintlify, paper)', required: true },
      ],
    },
  ];
  if (scope === 'launch') return launchPrompts;
  if (scope === 'sites') return sitesPrompts;
  return [...launchPrompts, ...sitesPrompts];
}

function normalize(str) {
  return String(str || '').toLowerCase().trim();
}

function findVideo(videos, idOrQuery) {
  const q = normalize(idOrQuery);
  if (!q) return null;
  return (
    videos.find((v) => normalize(v.id) === q) ||
    videos.find((v) => normalize(v.brand) === q) ||
    videos.find(
      (v) =>
        normalize(v.id).includes(q) ||
        normalize(v.title).includes(q) ||
        normalize(v.brand).includes(q)
    ) ||
    null
  );
}

function findSite(sites, idOrQuery) {
  const q = normalize(idOrQuery);
  if (!q) return null;
  return (
    sites.find((s) => normalize(s.id) === q) ||
    sites.find((s) => normalize(s.name) === q || normalize(s.domain) === q) ||
    sites.find(
      (s) =>
        normalize(s.id).includes(q) ||
        normalize(s.name).includes(q) ||
        normalize(s.domain).includes(q)
    ) ||
    null
  );
}

function paletteToCss(site) {
  const lines = (site.palette || []).map((c) => `  --${c.role}: ${c.hex};`);
  return `:root {\n${lines.join('\n')}\n}`;
}

function buildLaunchBlueprint(video, productName, productPitch) {
  return {
    productName,
    productPitch,
    reference: {
      id: video.id,
      brand: video.brand,
      title: video.title,
      style: video.style,
      url: video.url,
    },
    targetDuration: '50-60s',
    beats: [
      {
        window: '0:00-0:04',
        beat: 'hook',
        referencePattern: video.beats.hook,
        direction: `Open immediately on ${productName}'s sharpest visual tension or real output frame (no logo intro). Communicate the core promise: ${productPitch}`,
      },
      {
        window: '0:04-0:14',
        beat: 'setup',
        referencePattern: video.whyItWorks,
        direction: `Contrast the old slow workflow in 1-2 clean visual cuts so the viewer feels why ${productName} exists before seeing UI details.`,
      },
      {
        window: '0:14-0:46',
        beat: 'demo_and_proof',
        referencePattern: `${video.beats.demo} | Proof: ${video.beats.proof}`,
        direction: `Walk through one uninterrupted end-to-end workflow inside ${productName} with legible real UI states and a concrete finished result.`,
      },
      {
        window: '0:46-0:56',
        beat: 'cta',
        referencePattern: video.beats.cta,
        direction: `End on a calm wordmark lockup for ${productName} + short URL and generous visual breathing room.`,
      },
    ],
    motionGrammar: video.motionGrammar,
    directorPrompt: `Create a 55s launch video for ${productName} (${productPitch}), modeled on the pacing and motion grammar of ${video.brand}'s "${video.title}" (${video.style}). Camera: ${video.motionGrammar.camera} Pacing: ${video.motionGrammar.pacing} Typography: ${video.motionGrammar.typography} Sound: ${video.motionGrammar.sound} Structure strictly into 4 beats: (1) 0:00-0:04 cold-open hook on real tension/output, (2) 0:04-0:14 concise friction contrast, (3) 0:14-0:46 single continuous real product demo with visible proof, (4) 0:46-0:56 clean wordmark + URL hold. Use original copy and ${productName}'s own design tokens.`,
  };
}

function executeTool(name, args = {}, scope) {
  const { launch, sites } = getCatalogs();
  const allowed = new Set(getScopedTools(scope).map((t) => t.name));

  if (!allowed.has(name)) {
    return {
      isError: true,
      content: [
        {
          type: 'text',
          text: `Tool "${name}" is not available on scope "${scope}". Available tools: ${[...allowed].join(', ')}`,
        },
      ],
    };
  }

  if (name === 'search_launch_videos') {
    const q = normalize(args.query);
    const style = normalize(args.style);
    const category = normalize(args.category);
    const limit = Math.min(Math.max(Number(args.limit) || 10, 1), 30);

    let results = launch.videos;
    if (style) results = results.filter((v) => normalize(v.style) === style);
    if (category) results = results.filter((v) => normalize(v.category) === category);
    if (q) {
      const terms = q.split(/\s+/).filter(Boolean);
      results = results.filter((v) => {
        const hay = [
          v.id,
          v.brand,
          v.title,
          v.style,
          v.category,
          ...(v.tags || []),
          v.beats?.hook,
          v.beats?.demo,
          v.whyItWorks,
        ]
          .join(' ')
          .toLowerCase();
        return terms.every((t) => hay.includes(t));
      });
    }

    const items = results.slice(0, limit).map((v) => ({
      id: v.id,
      brand: v.brand,
      title: v.title,
      year: v.year,
      duration: v.duration,
      style: v.style,
      category: v.category,
      tags: v.tags,
      url: v.url,
      hook: v.beats?.hook,
      whyItWorks: v.whyItWorks,
    }));

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            {
              source: `${BASE_URL}/launch`,
              totalMatches: results.length,
              returned: items.length,
              videos: items,
            },
            null,
            2
          ),
        },
      ],
    };
  }

  if (name === 'get_launch_video') {
    const video = findVideo(launch.videos, args.id);
    if (!video) {
      return {
        isError: true,
        content: [
          {
            type: 'text',
            text: `Launch video "${args.id}" not found. Valid IDs: ${launch.videos.map((v) => v.id).join(', ')}`,
          },
        ],
      };
    }
    return {
      content: [{ type: 'text', text: JSON.stringify(video, null, 2) }],
    };
  }

  if (name === 'get_launch_blueprint') {
    const productName = String(args.productName || '').trim();
    const productPitch = String(args.productPitch || '').trim();
    if (!productName || !productPitch) {
      return {
        isError: true,
        content: [
          {
            type: 'text',
            text: 'Both productName and productPitch are required.',
          },
        ],
      };
    }

    let ref = args.referenceId ? findVideo(launch.videos, args.referenceId) : null;
    if (!ref && args.style) {
      ref = launch.videos.find((v) => normalize(v.style) === normalize(args.style));
    }
    if (!ref) {
      const pitchTerms = normalize(productPitch).split(/\s+/).filter((w) => w.length > 3);
      let bestScore = -1;
      for (const v of launch.videos) {
        const hay = `${v.brand} ${v.title} ${v.category} ${v.style} ${(v.tags || []).join(' ')}`.toLowerCase();
        const score = pitchTerms.reduce((acc, w) => acc + (hay.includes(w) ? 1 : 0), 0);
        if (score > bestScore) {
          bestScore = score;
          ref = v;
        }
      }
    }
    ref = ref || launch.videos[0];
    const blueprint = buildLaunchBlueprint(ref, productName, productPitch);
    return {
      content: [{ type: 'text', text: JSON.stringify(blueprint, null, 2) }],
    };
  }

  if (name === 'search_sites') {
    const q = normalize(args.query);
    const theme = normalize(args.theme);
    const style = normalize(args.style);
    const category = normalize(args.category);
    const limit = Math.min(Math.max(Number(args.limit) || 10, 1), 30);

    let results = sites.sites;
    if (theme) results = results.filter((s) => normalize(s.theme) === theme);
    if (style) results = results.filter((s) => normalize(s.style) === style);
    if (category) results = results.filter((s) => normalize(s.category) === category);
    if (q) {
      const terms = q.split(/\s+/).filter(Boolean);
      results = results.filter((s) => {
        const hay = [
          s.id,
          s.name,
          s.domain,
          s.theme,
          s.style,
          s.category,
          ...(s.tags || []),
          s.typography?.display,
          s.typography?.body,
          s.grid,
          s.whyItWorks,
        ]
          .join(' ')
          .toLowerCase();
        return terms.every((t) => hay.includes(t));
      });
    }

    const items = results.slice(0, limit).map((s) => ({
      id: s.id,
      name: s.name,
      domain: s.domain,
      url: s.url,
      theme: s.theme,
      style: s.style,
      category: s.category,
      palette: s.palette,
      sections: (s.sections || []).map((sec) => sec.name),
      whyItWorks: s.whyItWorks,
    }));

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            {
              source: `${BASE_URL}/sites`,
              totalMatches: results.length,
              returned: items.length,
              sites: items,
            },
            null,
            2
          ),
        },
      ],
    };
  }

  if (name === 'get_site_spec') {
    const site = findSite(sites.sites, args.id);
    if (!site) {
      return {
        isError: true,
        content: [
          {
            type: 'text',
            text: `Site "${args.id}" not found. Valid IDs: ${sites.sites.map((s) => s.id).join(', ')}`,
          },
        ],
      };
    }
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            {
              ...site,
              cssTokens: paletteToCss(site),
            },
            null,
            2
          ),
        },
      ],
    };
  }

  if (name === 'get_site_section') {
    const site = findSite(sites.sites, args.id);
    if (!site) {
      return {
        isError: true,
        content: [
          {
            type: 'text',
            text: `Site "${args.id}" not found. Valid IDs: ${sites.sites.map((s) => s.id).join(', ')}`,
          },
        ],
      };
    }

    const secQuery = normalize(args.section);
    const sections = site.sections || [];
    const matched = secQuery
      ? sections.find((sec) => normalize(sec.name) === secQuery) ||
        sections.find((sec) => normalize(sec.name).includes(secQuery))
      : null;

    if (secQuery && !matched) {
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(
              {
                site: { id: site.id, name: site.name, domain: site.domain },
                note: `Section "${args.section}" not found on ${site.name}. Returning all available sections.`,
                cssTokens: paletteToCss(site),
                typography: site.typography,
                grid: site.grid,
                sections,
              },
              null,
              2
            ),
          },
        ],
      };
    }

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            {
              site: {
                id: site.id,
                name: site.name,
                domain: site.domain,
                url: site.url,
                theme: site.theme,
                style: site.style,
              },
              cssTokens: paletteToCss(site),
              typography: site.typography,
              grid: site.grid,
              signatureMotion: site.signatureMotion,
              ...(matched ? { section: matched } : { sections }),
            },
            null,
            2
          ),
        },
      ],
    };
  }

  return {
    isError: true,
    content: [{ type: 'text', text: `Unhandled tool: ${name}` }],
  };
}

function readResource(uri, scope) {
  const { launchRaw, sitesRaw, launchSkill, sitesSkill } = getCatalogs();
  const allowed = new Set(getScopedResources(scope).map((r) => r.uri));
  if (!allowed.has(uri)) {
    return null;
  }

  const map = {
    'temr://launch/catalog': { mimeType: 'application/json', text: launchRaw },
    'temr://launch/skill': { mimeType: 'text/markdown', text: launchSkill },
    'temr://sites/catalog': { mimeType: 'application/json', text: sitesRaw },
    'temr://sites/skill': { mimeType: 'text/markdown', text: sitesSkill },
  };
  const entry = map[uri];
  if (!entry) return null;
  return {
    contents: [{ uri, mimeType: entry.mimeType, text: entry.text }],
  };
}

function getPrompt(name, args = {}, scope) {
  const { launch, sites } = getCatalogs();
  const allowed = new Set(getScopedPrompts(scope).map((p) => p.name));
  if (!allowed.has(name)) return null;

  if (name === 'script_launch_video') {
    const productName = args.productName || 'My Product';
    const productPitch = args.productPitch || 'Describe your product value in one clear sentence.';
    const ref = (args.referenceId && findVideo(launch.videos, args.referenceId)) || launch.videos[0];
    const bp = buildLaunchBlueprint(ref, productName, productPitch);
    return {
      description: `4-beat launch video script for ${productName} inspired by ${ref.brand}.`,
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: `${bp.directorPrompt}\n\nReference breakdown:\n${JSON.stringify(bp.beats, null, 2)}`,
          },
        },
      ],
    };
  }

  if (name === 'design_landing_page') {
    const productName = args.productName || 'My Product';
    const site = findSite(sites.sites, args.referenceId) || sites.sites[0];
    return {
      description: `Token-first landing page architecture for ${productName} inspired by ${site.name}.`,
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: `Design and build a landing page for ${productName} adapting the structural craft of ${site.name} (${site.domain}) without copying brand IP.\n\nCSS Tokens:\n${paletteToCss(site)}\n\nTypography: ${JSON.stringify(site.typography)}\nGrid: ${site.grid}\nSignature Motion: ${site.signatureMotion}\n\nPrompt:\n${site.agentPrompt}\n\nSections:\n${JSON.stringify(site.sections, null, 2)}`,
          },
        },
      ],
    };
  }

  return null;
}

function handleJsonRpcMessage(msg, scope) {
  if (!msg || typeof msg !== 'object' || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') {
    return {
      jsonrpc: '2.0',
      id: msg && 'id' in msg ? msg.id : null,
      error: { code: -32600, message: 'Invalid Request' },
    };
  }

  const hasId = Object.prototype.hasOwnProperty.call(msg, 'id') && msg.id !== undefined;
  const { id, method, params = {} } = msg;

  // Notifications receive no JSON-RPC payload
  if (!hasId || method.startsWith('notifications/')) {
    return null;
  }

  const meta = scopeMeta(scope);

  try {
    switch (method) {
      case 'initialize': {
        const clientVersion =
          typeof params.protocolVersion === 'string' && params.protocolVersion
            ? params.protocolVersion
            : PROTOCOL_VERSION;
        return {
          jsonrpc: '2.0',
          id,
          result: {
            protocolVersion: clientVersion,
            capabilities: {
              tools: { listChanged: false },
              resources: { subscribe: false, listChanged: false },
              prompts: { listChanged: false },
            },
            serverInfo: {
              name: meta.name,
              title: meta.title,
              version: SERVER_VERSION,
            },
            instructions: meta.instructions,
          },
        };
      }

      case 'ping':
        return { jsonrpc: '2.0', id, result: {} };

      case 'tools/list':
        return {
          jsonrpc: '2.0',
          id,
          result: { tools: getScopedTools(scope) },
        };

      case 'tools/call': {
        const toolName = params?.name;
        const toolArgs = params?.arguments || {};
        if (!toolName || typeof toolName !== 'string') {
          return {
            jsonrpc: '2.0',
            id,
            error: { code: -32602, message: 'Missing required parameter: name' },
          };
        }
        return {
          jsonrpc: '2.0',
          id,
          result: executeTool(toolName, toolArgs, scope),
        };
      }

      case 'resources/list':
        return {
          jsonrpc: '2.0',
          id,
          result: { resources: getScopedResources(scope) },
        };

      case 'resources/read': {
        const uri = params?.uri;
        if (!uri || typeof uri !== 'string') {
          return {
            jsonrpc: '2.0',
            id,
            error: { code: -32602, message: 'Missing required parameter: uri' },
          };
        }
        const res = readResource(uri, scope);
        if (!res) {
          return {
            jsonrpc: '2.0',
            id,
            error: { code: -32002, message: `Resource not found: ${uri}` },
          };
        }
        return { jsonrpc: '2.0', id, result: res };
      }

      case 'prompts/list':
        return {
          jsonrpc: '2.0',
          id,
          result: { prompts: getScopedPrompts(scope) },
        };

      case 'prompts/get': {
        const promptName = params?.name;
        const promptArgs = params?.arguments || {};
        if (!promptName || typeof promptName !== 'string') {
          return {
            jsonrpc: '2.0',
            id,
            error: { code: -32602, message: 'Missing required parameter: name' },
          };
        }
        const res = getPrompt(promptName, promptArgs, scope);
        if (!res) {
          return {
            jsonrpc: '2.0',
            id,
            error: { code: -32602, message: `Prompt not found: ${promptName}` },
          };
        }
        return { jsonrpc: '2.0', id, result: res };
      }

      default:
        return {
          jsonrpc: '2.0',
          id,
          error: { code: -32601, message: `Method not found: ${method}` },
        };
    }
  } catch (err) {
    return {
      jsonrpc: '2.0',
      id,
      error: {
        code: -32603,
        message: err instanceof Error ? err.message : 'Internal server error',
      },
    };
  }
}

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload, null, 2), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...CORS_HEADERS,
    },
  });
}

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(request) {
  const scope = resolveScope(request);
  const meta = scopeMeta(scope);
  const { launch, sites } = getCatalogs();

  return jsonResponse({
    server: meta.name,
    title: meta.title,
    version: SERVER_VERSION,
    transport: 'streamable-http',
    protocolVersion: PROTOCOL_VERSION,
    scope,
    endpoint: meta.endpoint,
    skill: meta.skillUrl,
    catalog: meta.catalogUrl,
    counts:
      scope === 'launch'
        ? { videos: launch.videos.length }
        : scope === 'sites'
          ? { sites: sites.sites.length }
          : { videos: launch.videos.length, sites: sites.sites.length },
    tools: getScopedTools(scope).map((t) => t.name),
    resources: getScopedResources(scope).map((r) => r.uri),
    prompts: getScopedPrompts(scope).map((p) => p.name),
    connect: {
      claudeCode: `claude mcp add --transport http ${meta.name} ${meta.endpoint}`,
      mcpServers: {
        [meta.name]: {
          url: meta.endpoint,
        },
      },
    },
  });
}

export async function POST(request) {
  const scope = resolveScope(request);

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse(
      {
        jsonrpc: '2.0',
        id: null,
        error: { code: -32700, message: 'Parse error: invalid JSON payload' },
      },
      400
    );
  }

  if (Array.isArray(body)) {
    if (body.length === 0) {
      return jsonResponse(
        {
          jsonrpc: '2.0',
          id: null,
          error: { code: -32600, message: 'Invalid Request: empty batch' },
        },
        400
      );
    }
    const responses = body
      .map((item) => handleJsonRpcMessage(item, scope))
      .filter((item) => item !== null);
    if (responses.length === 0) {
      return new Response(null, { status: 202, headers: CORS_HEADERS });
    }
    return jsonResponse(responses, 200);
  }

  const response = handleJsonRpcMessage(body, scope);
  if (response === null) {
    return new Response(null, { status: 202, headers: CORS_HEADERS });
  }
  return jsonResponse(response, 200);
}
