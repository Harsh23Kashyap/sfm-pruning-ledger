import ast,contextlib,hashlib,importlib.util,io,itertools,json,pathlib,shutil,sqlite3,tempfile
from atomic_prune import prune_copy
ROOT=pathlib.Path(__file__).resolve().parent
SOURCE=ROOT/'sources/upstream/doppelgangers/utils'

def load_helper():
    spec=importlib.util.spec_from_file_location('pinned_database',SOURCE/'database.py')
    module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
    tree=ast.parse((SOURCE/'process_database.py').read_text())
    helper=next(n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name=='deleteMultipleRecords')
    namespace={'sqlite3':sqlite3,'COLMAPDatabase':module.COLMAPDatabase}
    exec(compile(ast.Module(body=[helper],type_ignores=[]),str(SOURCE/'process_database.py'),'exec'),namespace)
    return namespace['deleteMultipleRecords']

def observe(path):
    with sqlite3.connect(path) as db:
        return {**{t:[x[0] for x in db.execute(f'SELECT pair_id FROM {t} ORDER BY pair_id')] for t in ('matches','two_view_geometries')},'sentinel':db.execute('SELECT value FROM metadata').fetchone()[0]}

def main():
    helper=load_helper();pairs=[a*(2**31-1)+b for a,b in itertools.combinations(range(1,5),2)];rows=[]
    with tempfile.TemporaryDirectory() as folder:
        folder=pathlib.Path(folder)
        for scores in itertools.product([2,5,8],repeat=6):
            for threshold in [2,5,8]:
                remove=[pair for pair,score in zip(pairs,scores) if score<threshold]
                for fault in ['none','matches','two_view_geometries']:
                    base=folder/'base.db'
                    if base.exists():base.unlink()
                    with sqlite3.connect(base) as db:
                        for t in ('matches','two_view_geometries'):
                            db.execute(f'CREATE TABLE {t}(pair_id INTEGER PRIMARY KEY, data TEXT)')
                            db.executemany(f'INSERT INTO {t} VALUES (?,?)',[(pair,'fixture') for pair in pairs])
                        db.execute('CREATE TABLE metadata(value TEXT)');db.execute("INSERT INTO metadata VALUES ('untouched')")
                        if remove and fault!='none':db.execute(f"CREATE TRIGGER injected_failure BEFORE DELETE ON {fault} WHEN OLD.pair_id={remove[0]} BEGIN SELECT RAISE(ABORT,'injected deletion failure'); END")
                    before=hashlib.sha256(base.read_bytes()).hexdigest();bpath=folder/'baseline.db';apath=folder/'atomic.db'
                    shutil.copyfile(base,bpath);shutil.copyfile(base,apath)
                    with contextlib.redirect_stdout(io.StringIO()) as log:
                        helper(str(bpath),remove,table='matches');helper(str(bpath),remove,table='two_view_geometries')
                    baseline=observe(bpath);baseline['error_printed']='Failed to delete' in log.getvalue();baseline['helper_propagated_error']=False
                    status=prune_copy(apath,remove);atomic=observe(apath);atomic.update(status)
                    assert before==hashlib.sha256(base.read_bytes()).hexdigest()
                    rows.append({'id':len(rows),'scores_tenths':list(scores),'threshold_tenths':threshold,'fault':fault,'removed_pairs':remove,'original_unchanged':True,'baseline':baseline,'atomic':atomic})
    counts={}
    for fault in ['none','matches','two_view_geometries']:
        subset=[r for r in rows if r['fault']==fault]
        counts[fault]={'fixtures':len(subset),'baseline_cross_table_disagreements':sum(r['baseline']['matches']!=r['baseline']['two_view_geometries'] for r in subset),'atomic_cross_table_disagreements':sum(r['atomic']['matches']!=r['atomic']['two_view_geometries'] for r in subset),'atomic_reported_failures':sum(not r['atomic']['committed'] for r in subset)}
    result={'fixtures':len(rows),'pairs':pairs,'by_fault':counts,'scope':'Authored SQLite deletion fault model; no classifier inference, COLMAP reconstruction or real failure incidence.'}
    (ROOT/'results').mkdir(exist_ok=True)
    (ROOT/'results/cases.json').write_text(json.dumps(rows,separators=(',',':'))+'\n')
    (ROOT/'results/summary.json').write_text(json.dumps(result,indent=2)+'\n')
    print(json.dumps(result,indent=2))
if __name__=='__main__':main()
