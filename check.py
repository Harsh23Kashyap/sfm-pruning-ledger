"""Independent set-state oracle, without importing the runner or transaction code."""
from pathlib import Path
import json,itertools
root=Path(__file__).resolve().parent
rows=json.loads((root/'results/cases.json').read_text());pairs=[a*2147483647+b for a in range(1,5) for b in range(a+1,5)]
expected_grid=list(itertools.product(itertools.product((2,5,8),repeat=6),(2,5,8),('none','matches','two_view_geometries')))
assert len(rows)==len(expected_grid)==6561
counts={}
for row,(scores,threshold,fault) in zip(rows,expected_grid):
 assert row['scores_tenths']==list(scores) and row['threshold_tenths']==threshold and row['fault']==fault
 removed={pid for pid,s in zip(pairs,scores) if s<threshold};retained=sorted(set(pairs)-removed);triggered=bool(removed) and fault!='none'
 assert row['removed_pairs']==sorted(removed)
 for t in ('matches','two_view_geometries'):
  assert row['baseline'][t]==(pairs if triggered and fault==t else retained),(row['id'],'baseline',t)
  assert row['atomic'][t]==(pairs if triggered else retained),(row['id'],'atomic',t)
 assert row['atomic']['committed']==(not triggered)
 assert row['atomic']['error']==('IntegrityError' if triggered else None)
 assert row['baseline']['error_printed']==triggered
 assert row['baseline']['helper_propagated_error'] is False
 assert row['original_unchanged'] and row['baseline']['sentinel']==row['atomic']['sentinel']=='untouched'
 c=counts.setdefault(fault,{'fixtures':0,'baseline_cross_table_disagreements':0,'atomic_cross_table_disagreements':0,'atomic_reported_failures':0})
 c['fixtures']+=1;c['baseline_cross_table_disagreements']+=triggered;c['atomic_reported_failures']+=triggered
summary=json.loads((root/'results/summary.json').read_text());assert summary['by_fault']==counts and summary['fixtures']==6561
print('Independent oracle passed all6561 actual SQLite fixture states, summaries and original/sentinel observations.')
