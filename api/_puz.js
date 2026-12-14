const PZ=[{"in": "num", "h": "595c9b86143e2522"}, {"in": "num", "h": "bb4059b3776af405"}, {"in": "num", "h": "cacb4074bef900e1"}, {"in": "code", "h": "3db1930c523f0c6b"}, {"in": "num", "h": "818fbd2b67bcaa1a"}, {"in": "choice", "h": "86c971eb22afbcc8"}, {"in": "num", "h": "79f281ab2ea818de"}, {"in": "num", "h": "46b4d3fdde1549fc"}, {"in": "num", "h": "229116449657a598"}, {"in": "text", "h": "a0b4d63c6a8fbca7"}, {"in": "num", "h": "e5295ba9afb2cdc8"}, {"in": "num", "h": "8aadcbb1a896365a"}, {"in": "choice", "h": "68bb8fb9c91f998e"}, {"in": "num", "h": "7b0f435671c0168c"}, {"in": "num", "h": "d53020bd62d14885"}, {"in": "num", "h": "840021f37765ed9a"}, {"in": "num", "h": "a5949b2e42a07d30"}, {"in": "num", "h": "8140a28f8c0fda7f"}, {"in": "num", "h": "1d6dbcc4b695dee2"}, {"in": "code", "h": "5f7959bfdb25b233"}, {"in": "code", "h": "affb4dbcc8a51e92"}];
const gcd=(a,b)=>b?gcd(b,a%b):a;
function canon(t,s){s=String(s).trim().replace(/\u2212/g,'-');
if(t=='num'){const n=Number(s);return s===''||isNaN(n)?null:String(n)}
if(t=='text'){return s.toLowerCase().replace(/[^a-z]/g,'')||null}
if(t=='choice'){const c=s.toLowerCase().charAt(0);return c||null}
if(t=='code'){return s.replace(/\D/g,'')||null}
if(t=='frac'){const m=s.match(/^(\d+)\s*\/\s*(\d+)$/);if(!m||+m[2]==0)return null;const g=gcd(+m[1],+m[2]);return m[1]/g+'/'+m[2]/g}
if(t=='dir'){const n=s.match(/\d+(\.\d+)?/);const d=s.toLowerCase().replace(/metres?|meters?/g,'').replace(/north/g,'n').replace(/south/g,'s').replace(/east/g,'e').replace(/west/g,'w').replace(/[^nsew]/g,'');return n&&d?Number(n[0])+d:null}}

module.exports={PZ,canon};
