"""Apply the selected pair deletion to both tables as a single transaction."""
import sqlite3

def prune_copy(path, pair_ids):
    db=sqlite3.connect(path)
    try:
        db.execute('BEGIN IMMEDIATE')
        for table in ('matches','two_view_geometries'):
            db.executemany(f'DELETE FROM {table} WHERE pair_id = ?',[(x,) for x in pair_ids])
        db.commit()
        return {'committed':True,'error':None}
    except sqlite3.Error as error:
        db.rollback()
        return {'committed':False,'error':type(error).__name__}
    finally:
        db.close()
