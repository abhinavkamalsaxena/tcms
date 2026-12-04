import {Router} from 'express';import {pool,cacheGet,cacheSet} from '../db.js';import {auth} from '../middleware/auth.js';const r=Router();r.use(auth);
r.get('/',async(req,res,next)=>{try{const projectId=req.query.project_id||null,key=`analytics:${projectId||'all'}`,cached=await cacheGet(key);if(cached)return res.json({...cached,cached:true});const [status,priority,trends,testers,inventory,defects,coverage]=await Promise.all([
pool.query("SELECT status,count(*)::int count FROM (SELECT DISTINCT ON(test_case_id) test_case_id,status FROM executions WHERE ($1::int IS NULL OR project_id=$1) ORDER BY test_case_id,created_at DESC) latest GROUP BY status",[projectId]),
pool.query('SELECT priority,count(*)::int count FROM test_cases WHERE ($1::int IS NULL OR project_id=$1) GROUP BY priority ORDER BY priority',[projectId]),
pool.query(`
  SELECT
    date_trunc('day', created_at)::date AS execution_day,
    count(*)::int AS total,
    count(*) FILTER (WHERE status = 'Pass')::int AS passed,
    count(*) FILTER (WHERE status = 'Fail')::int AS failed
  FROM executions
  WHERE created_at > now() - interval '30 days'
    AND ($1::int IS NULL OR project_id = $1)
  GROUP BY date_trunc('day', created_at)::date
  ORDER BY execution_day
`, [projectId]),
pool.query("SELECT u.name,count(*)::int total,count(*) FILTER(WHERE e.status='Pass')::int passed,count(*) FILTER(WHERE e.status='Fail')::int failed FROM executions e JOIN users u ON u.id=e.executed_by WHERE ($1::int IS NULL OR e.project_id=$1) GROUP BY u.name ORDER BY total DESC",[projectId]),
pool.query('SELECT count(*)::int total FROM test_cases WHERE ($1::int IS NULL OR project_id=$1)',[projectId]),
pool.query("SELECT count(*)::int total,count(*) FILTER(WHERE status='Open')::int open FROM defects WHERE ($1::int IS NULL OR project_id=$1)",[projectId]),
pool.query("SELECT count(*)::int covered FROM (SELECT DISTINCT test_case_id FROM executions WHERE ($1::int IS NULL OR project_id=$1)) x",[projectId])
]);const counts=Object.fromEntries(status.rows.map(x=>[x.status,x.count]));const total=Object.values(counts).reduce((a,b)=>a+b,0);const out={status:['Pass','Fail','Blocked','Skipped'].map(s=>({status:s,count:counts[s]||0})),priority:priority.rows,trends:trends.rows,testers:testers.rows,coverage:inventory.rows[0].total,covered:coverage.rows[0].covered,pending:Math.max(0,inventory.rows[0].total-coverage.rows[0].covered),executed:total,pass_rate:total?Math.round((counts.Pass||0)/total*100):0,defects:defects.rows[0],defect_density:inventory.rows[0].total?Number((defects.rows[0].total/inventory.rows[0].total).toFixed(2)):0};await cacheSet(key,out,900);res.json({...out,cached:false});}catch(e){next(e);}});export default r;
