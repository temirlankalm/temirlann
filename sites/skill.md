---
name: temr-sites
description: Curated websites & landing pages library from temr.dev/sites (design tokens, typography pairings, grid anatomy, signature motion, and section-by-section blueprints). Use when designing or coding a landing page, portfolio, or marketing site and you want concrete architectural references.
---

# temr.dev/sites — Websites & Landings Skill

Use this skill whenever the user wants to design, architect, restyle, or build a website or landing page inspired by benchmark software sites.

## 1. Connect via MCP (recommended)

Point any MCP-compatible agent (Cursor, Claude Code, Antigravity, Codex) at the live Streamable HTTP endpoint:

- **Sites-only MCP:** `https://temr.dev/sites/mcp`
- **Unified MCP (launch + sites):** `https://temr.dev/mcp`

```json
{
  "mcpServers": {
    "temr-sites": {
      "url": "https://temr.dev/sites/mcp"
    }
  }
}
```

### Available MCP Tools

1. `search_sites({ query?, theme?, style?, category?, limit? })`
   - Themes: `light`, `dark`
   - Styles: `swiss-grid`, `editorial`, `tactile`, `cinema`, `brutalist-os`
   - Categories: `dev-tools`, `ai`, `design`, `infrastructure`, `consumer`, `registry`
2. `get_site_spec({ id })`
   - Returns exact `palette` hex tokens (`bg`, `surface`, `ink`, `muted`, `accent`), `typography` pairing, `grid` anatomy, `signatureMotion`, section-by-section blueprints, and full `agentPrompt`.
3. `get_site_section({ id, section? })`
   - Pulls a focused section blueprint (e.g. `hero`, `feature-grid`, `rail-grid`, `bento-grid`, `sdk-tabs`, `agent-bar`) with an implementation prompt ready to drop into code.

### Fallback (no MCP)

If MCP is unavailable, fetch the full structured catalog directly:

```bash
curl -s https://temr.dev/data/sites.json
```

## 2. Implementation Workflow

1. **Choose a single primary reference** matching the brand's tone (`light` editorial vs. `dark` Swiss grid vs. `tactile` consumer).
2. **Start from tokens, not arbitrary classes**: define `:root` variables for `--bg`, `--surface`, `--ink`, `--muted`, `--line`, and `--accent` before writing layout markup.
3. **Respect the grid structure**:
   - Hairline rail systems (`Stripe`, `Mintlify`, `Vercel`): use ONE consistent `1px` line weight and avoid doubled borders between adjacent cells.
   - Editorial / gallery systems (`Paper`, `Runway`, `Arc`): prioritize generous whitespace, comfortable reading measure (`560–640px`), and restrained accent usage.
   - Tactile / interactive systems (`Raycast`, `Clerk`, `Family`, `ElevenLabs`): put one real interactive product preview above the fold instead of generic marketing cards.
4. **Adapt — never clone**: borrow layout rhythm, typographic hierarchy, and interaction craft while writing original copy, original visuals, and the user's own brand identity.
