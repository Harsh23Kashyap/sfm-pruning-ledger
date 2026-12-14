import fs from 'node:fs';import assert from 'node:assert/strict';import {replay} from './site/model.mjs';
const rows=JSON.parse(fs.readFileSync('results/cases.json'));
for(const row of rows)for(const mode of ['baseline','atomic']){const got=replay(row.scores_tenths,row.threshold_tenths,row.fault,mode);for(const t of ['matches','two_view_geometries'])assert.deepEqual(got[t],row[mode][t]);assert.deepEqual(got.removed,row.removed_pairs);assert.equal(got.faultFires,row.baseline.error_printed);}
assert.throws(()=>replay([2,5,8],5,'none','atomic'));assert.throws(()=>replay([2,2,2,2,2,2],9,'none','atomic'));
console.log('Browser replay matches both observed SQLite modes on all6561 fixtures.');
