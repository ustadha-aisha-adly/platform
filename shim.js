(function(){
var PREFIX='instinct-local:';
function readLocal(key){try{var v=localStorage.getItem(PREFIX+key);return v===null?{status:'memory'}:{status:'saved',value:v};}catch(e){return {status:'memory'};}}
function writeLocal(key,value){try{localStorage.setItem(PREFIX+key,value);return {status:'saved'};}catch(e){return {status:'memory'};}}
if(!window.instinctFile)window.instinctFile=Object.freeze({
initialRoute:decodeURIComponent(location.hash.slice(1)||'/'),
route:function(p){if(typeof p==='string'&&p.startsWith('/')&&!p.startsWith('//')&&p.length<=2048){try{history.replaceState(null,'','#'+encodeURIComponent(p));}catch(e){}}},
asset:function(name){return './'+String(name).replace(/^\/+/,'');},
request:function(method,params){
try{
if(method==='context')return Promise.resolve({isOwnerUser:false});
if(method==='local.read')return Promise.resolve(readLocal(params&&params.key));
if(method==='local.write')return Promise.resolve(writeLocal(params&&params.key,params&&params.value));
if(method==='wake')return Promise.resolve({status:'unavailable'});
if(method==='live.read')return Promise.resolve({status:'memory'});
if(method==='live.write')return Promise.resolve({status:'memory'});
}catch(e){}
return Promise.resolve({status:'memory'});
},
live:{subscribe:function(){return function(){};}}
});
})();
