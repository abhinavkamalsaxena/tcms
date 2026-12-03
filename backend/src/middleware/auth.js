import jwt from 'jsonwebtoken';
const roles = ['admin','test-lead','tester','read-only'];
export function auth(req,res,next) {
 const header = req.headers.authorization || '';
 if (!header.startsWith('Bearer ')) return res.status(401).json({error:'Authentication required'});
 try { const payload = jwt.verify(header.slice(7), process.env.JWT_SECRET); if (!roles.includes(payload.role)) throw new Error('Invalid role'); req.user = payload; next(); }
 catch { return res.status(401).json({error:'Invalid or expired token'}); }
}
export const allow = (...allowed) => (req,res,next) => allowed.includes(req.user?.role) ? next() : res.status(403).json({error:'Insufficient permissions'});
export async function audit(pool,{actorId,projectId,entityType,entityId,action,details={}}) {
 await pool.query('INSERT INTO audit_logs(actor_id,project_id,entity_type,entity_id,action,details) VALUES($1,$2,$3,$4,$5,$6)',[actorId||null,projectId||null,entityType,entityId||null,action,JSON.stringify(details)]);
}
