# Pair Ledger

A source-bound transactional pruning extension for the released Doppelgangers integration.

**Application:** https://harsh23kashyap.github.io/sfm-pruning-ledger/

Cai et al.'s ICCV2023 Doppelgangers method filters visually misleading image pairs before structure-from-motion reconstruction. At upstream commit `b372942bd2ba05cbda7d251ecb36ceb2fb28c07c`, its database pruning function calls a deletion helper separately for `matches` and `two_view_geometries`. Each call commits separately and prints a SQLite exception rather than propagating it.

This diagnostic executes that exact deletion helper under authored SQLite trigger failures, then compares an extension that performs the two deletes in one transaction and explicitly reports rollback. It is an integration improvement, not a new classifier or reproduction of the paper's reconstruction results. No published experiment is alleged to have encountered these faults.

## What ran

All729 score assignments to six fictional camera pairs ×3cutoffs ×3fault conditions =6,561fixtures. Both modes produce intended pair sets in all2,187clean fixtures. Under each injected-fault condition, the released helper leaves inconsistent table sets in1,393/2,187fixtures; the transactional extension has zero cross-table disagreements and explicitly fails/rolls back those1,393operations. Rollback is not successful pruning. The original database file and unrelated metadata sentinel remain unchanged throughout.

The harness AST-extracts the unmodified upstream `deleteMultipleRecords` and uses the pinned upstream `COLMAPDatabase` connection class. Selected IDs are supplied directly, bypassing the network, score-file loader and softmax. Fixtures have sufficient pair tables for this helper but are not geometrically valid reconstructions. Full source acquisition and hashes are recorded in `SOURCE_LEDGER.json`; the original source is acquired rather than bundled. Applicable MIT and COLMAP BSD notices are in `third_party/`.

## Reproduce

Python3.12 and Node24:

```sh
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python acquire.py
.venv/bin/python verify_release.py
node check_browser_math.mjs
python3 -m http.server 8000 --directory site
```

`verify_release.py` invokes the current Python interpreter for subprocesses. A fresh actual-SQLite run must match both first result JSON files byte-for-byte; all scientific files and website assets are hash checked. `check.py` independently derives final pair sets without importing the runner/extension. Browser replay matches both observed modes for every fixture.

## Practical use and limits

The application previews an authored removal plan, shows final table disagreement or rollback, and exports a review receipt. It runs no SQL or model in the browser. Changing a score or cutoff changes the fictional plan; graph connectivity is not reconstruction correctness. The transaction implementation is deliberately small and has no production compatibility guarantee. Test full schemas, WAL/concurrency, process crashes, source/score identity bindings and downstream behavior before deployment. No camera-pose, classifier accuracy, crash-durability or real failure incidence claim is made.

Paper: https://arxiv.org/abs/2309.02420v1 . Released implementation: https://github.com/RuojinCai/doppelgangers . All website diagrams here are original; source PDF, photos and model weights are not redistributed. No author affiliation or recruiting availability is implied.
