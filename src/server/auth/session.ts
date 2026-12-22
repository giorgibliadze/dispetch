import {currentUser} from '@/server/platform/access';
export async function session(_create=false){void _create;const user=await currentUser();return user?.role==='OWNER'?{id:user.id,role:'admin' as const,driver:""}:null;}
