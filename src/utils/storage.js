export const readStore=(key,fallback)=>{try{const value=localStorage.getItem(key);return value?JSON.parse(value):fallback}catch{return fallback}};
export const writeStore=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value))}catch(error){console.warn('LocalStorage unavailable',error)}};
export const money=(value)=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(value);
