import {api,query} from '@/server/platform/routes';
import {analyticsData} from '@/server/analytics/data';
export const GET=api(req=>analyticsData(query(req)));
