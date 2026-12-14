export const PAIRS=[[1,2],[1,3],[1,4],[2,3],[2,4],[3,4]];
export const IDS=PAIRS.map(([a,b])=>a*2147483647+b);
export function replay(scores,threshold,fault,mode){
 if(scores.length!==6||scores.some(x=>![2,5,8].includes(x))||![2,5,8].includes(threshold)||!['none','matches','two_view_geometries'].includes(fault)||!['baseline','atomic'].includes(mode))throw Error('Choose six fixture scores, a supported cutoff, failure condition and mode.');
 const removed=IDS.filter((_,i)=>scores[i]<threshold),faultFires=removed.length>0&&fault!=='none';
 const kept=IDS.filter(x=>!removed.includes(x));
 const tables=Object.fromEntries(['matches','two_view_geometries'].map(t=>[t,(mode==='atomic'&&faultFires||mode==='baseline'&&faultFires&&fault===t)?[...IDS]:[...kept]]));
 return {removed,...tables,consistent:JSON.stringify(tables.matches)===JSON.stringify(tables.two_view_geometries),operation:mode==='atomic'&&faultFires?'rolled_back':mode==='baseline'&&faultFires?'error_printed_then_returned':'committed',faultFires};
}
