# Permanent development rules
- Follow the current approved phase. Require explicit approval before moving beyond Phase 1.
- Preserve src/world/layout.json as the metre-based source. X east, Y up, Z south. Derive geometry and actions from validated stable IDs, categories and shared rules.
- Keep strict TypeScript. Separate definitions, derived world coordinates, presentation transforms and versioned local state. No room-specific listeners or pretend controls.
- Use original or licensed local assets only. Record provenance, scale, bounds, material slots and fallback in the manifest. Optimize repeated meshes and profile before claiming performance.
- After every major change run npm test and npm run build. Run npm run smoke against the preview for UI changes. Inspect evidence, document failures and remaining risks in LOG.md, update CHECKLIST.md and commit each verified milestone. Never claim traversal from graph tests alone.
Phase 1 was approved. Phase 2 was approved. Stop at Phase 3 until explicitly approved.
Phase 3 approved. Stop after Phase 4 content and verification for approval.
Phase 4 approved. Stop after the Phase 5 design studio for approval.
Phase 5 approved. Stop at Phase 6 pending approval.
Phase 6 approved. Stop at Phase 7 pending approval.
Phase 7 approved. Scope is 1080p Medium optimization with visual fidelity preserved. Stop for approval.
