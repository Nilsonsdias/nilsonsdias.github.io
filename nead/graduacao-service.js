import {normalizeRequest} from './graduacao-filters.js?v=20261216-graduacao-1';
import {assertReport} from './graduacao-model.js?v=20261216-graduacao-1';
export function graduationService(client){return async input=>{
 const request=normalizeRequest(input),{data,error}=await client.functions.invoke('nead-dashboard-graduacao',{body:request});
 if(error){let message='Não foi possível consultar os dados. Tente de novo.';try{message=(await error.context.json()).error||message;}catch{}throw Error(message);}
 if(request.acao==='exportar')return data instanceof Blob?data:new Blob([data],{type:'text/csv;charset=utf-8'});
 return assertReport(data);
};}
