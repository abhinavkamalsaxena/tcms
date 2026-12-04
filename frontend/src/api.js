const API=(import.meta.env.VITE_API_URL||'').replace(/\/$/,'')+'/api';
export async function api(path,options={}){
	const token=localStorage.getItem('token');
	const headers={...(options.body instanceof FormData?{}:{'Content-Type':'application/json'}),...(token?{Authorization:`Bearer ${token}`} :{}),...(options.headers||{})};
	const res=await fetch(API+path,{...options,headers});
	if(!res.ok){
		const err=await res.json().catch(()=>({error:res.statusText}));
		if(res.status===401){
			localStorage.removeItem('token');
			localStorage.removeItem('user');
		}
		throw Error(err.error||'Request failed')
	}
	return res.status===204?null:res.json()
}
