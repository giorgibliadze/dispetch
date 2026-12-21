const base='http://localhost:3100';
const response=await fetch(base+'/api/workspace');
if(!response.ok)throw Error('Workspace not available');
const cookie=response.headers.getSetCookie().map(v=>v.split(';')[0]).join('; ');
const data=await response.json();
if(process.argv[2]==='write'){
 data['autoload-demo-v1'].find(l=>l.id===1008).note='Restart persistence verification';
 const r=await fetch(base+'/api/workspace',{method:'PUT',headers:{cookie,origin:base,'content-type':'application/json','x-workspace-version':response.headers.get('x-workspace-version')},body:JSON.stringify(data)});
 if(!r.ok)throw Error('Write failed: '+r.status);console.log('Persisted restart marker');
}else{
 if(data['autoload-demo-v1'].find(l=>l.id===1008).note!=='Restart persistence verification')throw Error('Restart marker missing');
 console.log('Marker survived application and PostgreSQL restart');
 const reset=await fetch(base+'/api/demo-reset',{method:'POST',headers:{cookie,origin:base}});if(!reset.ok)throw Error('Fixture reset failed');
}
