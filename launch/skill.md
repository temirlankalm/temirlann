---
name: temr-launch
description: Curated startup launch video & motion graphics archive from temr.dev/launch. Use when scripting, storyboarding, pacing, or building a product launch video (e.g. in Remotion or motion tools) and you want proven 4-beat structures (hook, demo, proof, CTA), motion grammar, and real brand references.
---

# temr.dev/launch — Launch Videos Skill

Use this skill whenever the user wants to study, script, storyboard, or build a product launch video, feature teaser, or kinetic UI demo.

## 1. Connect via MCP (recommended)

Point any MCP-compatible agent (Cursor, Claude Code, Antigravity, Codex) at the live Streamable HTTP endpoint:

- **Launch-only MCP:** `https://temr.dev/launch/mcp`
- **Unified MCP (launch + sites):** `https://temr.dev/mcp`

```json
{
  "mcpServers": {
    "temr-launch": {
      "url": "https://temr.dev/launch/mcp"
    }
  }
}
```

### Available MCP Tools

1. `search_launch_videos({ query?, style?, category?, limit? })`
   - Styles: `kinetic-ui`, `editorial`, `cinema-3d`, `founder-keynote`, `typography`
   - Categories: `dev-tools`, `ai-agents`, `creative-ai`, `design`, `workspace`
2. `get_launch_video({ id })`
   - Returns full 4-beat anatomy (`hook`, `demo`, `proof`, `cta`), `motionGrammar` (camera, pacing, typography, sound), `whyItWorks`, verified YouTube URL, and a copy-ready `agentPrompt`.
3. `get_launch_blueprint({ productName, productPitch, style?, referenceId? })`
   - Generates a tailored 4-beat launch video storyboard and pacing spec grounded in the selected reference.

### Fallback (no MCP)

If MCP is unavailable, fetch the full structured catalog directly:

```bash
curl -s https://temr.dev/data/launch.json
```

## 2. How to Use References Effectively

1. **Pick 1–2 references matching the product's energy** (never mash a high-speed Raycast cut with an unhurried Runway cinema piece).
2. **Enforce the 4-beat structure** (target 45–65s total):
   - **0:00–0:04 Hook**: Open directly on the core tension or most striking UI/output frame. Kill generic logo intros.
   - **0:04–0:14 Setup**: Show the old friction cleanly in 1–2 cuts.
   - **0:14–0:48 Demo + Proof**: Show one real end-to-end workflow at crisp speed with legible UI and concrete output.
   - **0:48–0:58 CTA Lockup**: Quiet brand wordmark + short URL + breathing room.
3. **Match motion grammar to the product**:
   - Dev tools / infra → locked orthographic grids, tabular mono badges, subtle tactile clicks (`Linear`, `Vercel`).
   - Speed / desktop tools → beat-synced cuts, floating keycaps, sharp spring snaps (`Raycast`).
   - Editorial / design / voice → warm paper surfaces, unhurried camera glides, product audio as soundtrack (`Claude Design`, `ElevenLabs`, `Notion`).
   - Creative AI → long confident shots, minimal chrome, match-cut transitions (`Runway`, `Sora`).
4. **Never copy brand IP or text verbatim** — adapt structure, camera rhythm, beat durations, and foley philosophy to the user's own design tokens and product.
