function s(o){const r=Array.isArray(o)?[...o]:[];for(let t=r.length-1;t>0;t--){const n=Math.floor(Math.random()*(t+1));[r[t],r[n]]=[r[n],r[t]]}return r}export{s};
