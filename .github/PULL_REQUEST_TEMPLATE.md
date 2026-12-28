## Summary
- Describe what changed and why.

## Provenance & Claim Discipline
- [ ] All simulated values (`16/20`, `13/20`, bypass scenario, monsoon corridor) remain explicitly labeled **Simulation** or **Illustrative**.
- [ ] Public camera/motion numbers match `data/research-evidence.json` (`node scripts/validate-research.mjs --check` passes).
- [ ] No hardcoded API keys, passwords, tokens, local filesystem paths, or confidential files added.

## Verification
- [ ] `node scripts/validate-research.mjs --check`
- [ ] `node scripts/check-links.mjs`
- [ ] `python3 -m unittest discover -s tests -v`
- [ ] `node --import ./tests/node-loader.mjs --experimental-strip-types --test tests/workbench.test.mjs`
- [ ] `npm --prefix frontend run lint && npm --prefix frontend run build`
- [ ] `npm run lint && npm run build`
