import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import swaggerUi from 'swagger-ui-express';
import {pool,connectRedis,initDb} from './db.js';
import authRoutes from './routes/auth.js';
import projects from './routes/projects.js';
import cases from './routes/testcases.js';
import suites from './routes/suites.js';
import executions from './routes/executions.js';
import analytics from './routes/analytics.js';
import users from './routes/users.js';
import defects from './routes/defects.js';
import audit from './routes/audit.js';
const app=express();app.set('trust proxy',1);
app.use(helmet({crossOriginResourcePolicy:{policy:'cross-origin'}}));
app.use(cors({origin:(process.env.CLIENT_ORIGIN||'').split(',').filter(Boolean).length?(origin,cb)=>{if(!origin||process.env.CLIENT_ORIGIN.split(',').map(x=>x.trim()).includes(origin))cb(null,true);else cb(new Error('Origin not allowed'));}:true,credentials:false}));app.use(express.json({limit:'1mb'}));
const limiter=(max)=>rateLimit({windowMs:900000,max,standardHeaders:true,legacyHeaders:false});app.use('/api/auth',limiter(5));app.use('/api/testcases',rateLimit({windowMs:3600000,max:100,standardHeaders:true,legacyHeaders:false}));app.use('/api/executions',rateLimit({windowMs:3600000,max:200,standardHeaders:true,legacyHeaders:false}));app.use('/api/analytics',rateLimit({windowMs:3600000,max:50,standardHeaders:true,legacyHeaders:false}));
const spec={openapi:'3.0.3',info:{title:'TestFlow TCMS API',version:'1.0.0',description:'Test case management, suites, execution, defects and analytics API.'},servers:[{url:'/api'}],components:{securitySchemes:{bearer:{type:'http',scheme:'bearer',bearerFormat:'JWT'}}},security:[{bearer:[]}],paths:{'/auth/register':{post:{security:[],summary:'Register a tester account'}},'/auth/login':{post:{security:[],summary:'Login and receive JWT'}},'/auth/me':{get:{summary:'Get current user'}},'/projects':{get:{summary:'List accessible projects'},post:{summary:'Create project'}},'/testcases':{get:{summary:'Search and paginate test cases'},post:{summary:'Create test case'}},'/testcases/{id}':{get:{summary:'Get test case details'},put:{summary:'Update test case'},delete:{summary:'Delete test case'}},'/testcases/bulk':{post:{summary:'Bulk update, delete or add to suite'}},'/suites':{get:{summary:'List suites'},post:{summary:'Create suite'}},'/executions':{get:{summary:'Execution history'},post:{summary:'Record execution result'}},'/executions/suite/{suiteId}/run':{post:{summary:'Initialize suite run'}},'/analytics':{get:{summary:'Dashboard metrics'}},'/defects':{get:{summary:'List defects'},post:{summary:'Create defect'}},'/audit':{get:{summary:'Audit trail'}},'/users':{get:{summary:'Admin user management'}}}};
app.get('/health',async(_,res)=>{try{await pool.query('SELECT 1');res.json({status:'ok',database:'connected'});}catch{res.status(503).json({status:'degraded',database:'unavailable'});}});app.use('/api-docs',swaggerUi.serve,swaggerUi.setup(spec));app.use('/api/auth',authRoutes);app.use('/api/projects',projects);app.use('/api/testcases',cases);app.use('/api/suites',suites);app.use('/api/executions',executions);app.use('/api/analytics',analytics);app.use('/api/users',users);app.use('/api/defects',defects);app.use('/api/audit',audit);
app.use((err,req,res,next)=>{
	console.error(err);
	if(res.headersSent)return next(err);
	if(err.name==='ZodError')return res.status(400).json({error:err.issues?.[0]?.message||'Invalid request'});
	res.status(err.status||500).json({error:process.env.NODE_ENV==='production'?'Request failed':err.message||'Internal server error'});
});
export default app;
if(process.env.VERCEL!=='1'){
	const port=process.env.PORT||4000;
	try{
		await initDb();
		await connectRedis();
	}catch(e){
		console.error('Startup error:',e);
		process.exit(1);
	}
	app.listen(port,()=>console.log(`TCMS API listening on ${port}`));
}
