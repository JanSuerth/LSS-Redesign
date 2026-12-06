# UI review checklist

- **MUST** complete this checklist after each UI implementation and review the integrated result after combining changes. Use `PASS`, `FAIL`, `NOT RUN`, or `N/A` per applicable check in the task or PR record. Give a reason and identify the gap for `NOT RUN` or `N/A`. Record the evidence for `PASS`, findings for `FAIL`, and the reason for any departure from an applicable SHOULD.
- **MUST** resolve known MUST violations introduced by the change before approval. Record any remaining verification gaps and existing game or extension barriers with their impact and a linked issue when follow-up is needed. A fixture result covers only the fixture.
- **MUST** use synthetic or anonymized evidence. Redact player, account, mission and location details from any live evidence before sharing. Gameplay actions remain with the player.

## Required review

- [ ] **MUST** trace the affected task through its normal entry point. Check hierarchy, grouping, dense content, long localized values, labels and access to the primary native action.
- [ ] **MUST** check native integration. Verify optional or edition-specific markup, the affected native nodes and handlers, and restoration when disabling the feature or changing mode. If applicable, observe countdown ticking, counter updates, map resize/pop-out, and selection persistence. Exercise game actions only through safe synthetic handlers during automation.
- [ ] **MUST** check affected Light, Dark and Automatic modes, including OS scheme changes for Automatic where supported. Verify semantic tokens, rendered contrast pairs, and meaningful statuses without color.
- [ ] **MUST** check a representative wide and narrow layout (the existing fixtures use 1280 and 390 CSS px; 390 px stands in for a 1280 px desktop at about 330% zoom and for narrow split windows), accessibility reflow and text resizing, and each affected breakpoint boundary. Check 991/992 CSS px for the overview and 1199/1200 CSS px of inner width for the AAO/vehicle split. For missions test standalone and same-origin frames, including opening at narrow width and resizing while open. Inspect the frame bounds as well as root overflow.
- [ ] **MUST** complete the changed flow with the keyboard. Use Tab and Shift+Tab, activation keys and pattern-specific keys. Check accessible names and states, focus order, unobscured focus, and focus retention or return across resize, filtering, updates and dialog close. Apply all relevant [accessibility checks](ACCESSIBILITY.md) and [component rules](COMPONENTS.md).
- [ ] **MUST** test applicable loading, populated, zero, filtered-empty and error states. Exercise rapid input, updates while focused, recovery and pending actions where applicable. Verify that announcements avoid repeated live ticks.
- [ ] **MUST** verify relevant LSSM v4 interactions when available, including the fixed mission header, focus and jumps, scroll offsets and frame resize. Record fixture simulation and real LSSM v4 evidence separately.
- [ ] **MUST** run `node scripts/check.mjs`, `node scripts/build-dev.mjs`, and the existing [browser behavior suite](testing.md) for UI changes. Record the command and actual outcome, including setup or runtime blockers. Use the signed bridge fixtures where installer or version selection behavior is involved.
- [ ] **MUST** check preference persistence and origin isolation when affected. Check layout/installer ownership and recovery if a change touches settings, version choice, or fallback.

## Additional evidence

- [ ] **SHOULD** capture matched before/after browser screenshots of the changed view, with the same fixture, dimensions, browser, theme and state. Include representative dense content and relevant focus, empty, error or dialog states. Keep timestamps and changing values deterministic in screenshots where feasible.
- [ ] **SHOULD** run an automated accessibility scan such as axe-core on the affected view and relevant interactive states. For frames, ensure the scan covers the document containing the changed UI. Record tool, states, violations and any unresolved findings. Verify keyboard interaction, focus and contrast manually where needed.
- [ ] **SHOULD** run a visual regression comparison using a trusted baseline and repeatable browser, viewport, font and fixture settings. Inspect each changed region. Stabilize or mask only incidental nondeterminism, and exercise changing content in separate behavior tests. Record the baseline, method and intentional differences. Record `NOT RUN` if no baseline or visual comparison is available.
- [ ] **SHOULD** do a screen reader pass for changed complex interactions, and compare performance with a representative dense fixture for rendering-sensitive work. Record the environment, task, and observed result.
- [ ] **MAY** attach additional synthetic screenshots or traces when they clarify a finding.

## Review record

- **MUST** record the changed surface and task, issue or PR, game edition/hostname or synthetic fixture, browser, viewport and frame context, theme, relevant layout/installer versions, and Tampermonkey and LSSM v4 state when applicable. Include outcomes and evidence for the checks, known issues and missing coverage. Screenshots, automated scans and fixture passes each support only what they measure.

| Scenario or command | Status | Environment and evidence, or reason |
| --- | --- | --- |
|  |  |  |
