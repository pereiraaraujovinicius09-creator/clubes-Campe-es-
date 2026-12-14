import {readFileSync,writeFileSync,mkdirSync,rmSync,existsSync} from 'node:fs';
import path from 'node:path';
import {inflateRawSync} from 'node:zlib';
import {createHash} from 'node:crypto';
const source=path.resolve('data/official-world.zip');
const parts=['01','02','03'].map(n=>path.resolve('data/official-world.part'+n));
const manifest=path.resolve('data/official-world-chunks.json');
const zip=existsSync(source)?readFileSync(source):existsSync(manifest)?Buffer.concat(JSON.parse(readFileSync(manifest,'utf8')).map(p=>readFileSync(path.resolve(p)))):Buffer.concat(parts.map(p=>readFileSync(p)));
const expected='0a16e304b2e97e6f781f07170330ae73dd822fd00707f7d0bdfc213356fd3ecb';
if(createHash('sha256').update(zip).digest('hex')!==expected)throw Error('Official world SHA256 mismatch');
const endMin=Math.max(0,zip.length-65557);
let end=-1;
for(let i=zip.length-22;i>=endMin;i--)if(zip.readUInt32LE(i)===0x06054b50){end=i;break;}
if(end<0)throw Error('Invalid ZIP');
const count=zip.readUInt16LE(end+10);
let cursor=zip.readUInt32LE(end+16);
const entries=new Map();
for(let i=0;i<count;i++){
 if(zip.readUInt32LE(cursor)!==0x02014b50)throw Error('Invalid central directory');
 const nameLen=zip.readUInt16LE(cursor+28),extra=zip.readUInt16LE(cursor+30),comment=zip.readUInt16LE(cursor+32);
 const name=zip.subarray(cursor+46,cursor+46+nameLen).toString('utf8');
 entries.set(name,{method:zip.readUInt16LE(cursor+10),size:zip.readUInt32LE(cursor+20),offset:zip.readUInt32LE(cursor+42)});
 cursor+=46+nameLen+extra+comment;
}
function read(name){
 const e=entries.get(name);if(!e)throw Error('Missing '+name);
 if(zip.readUInt32LE(e.offset)!==0x04034b50)throw Error('Invalid local header');
 const start=e.offset+30+zip.readUInt16LE(e.offset+26)+zip.readUInt16LE(e.offset+28);
 const bytes=zip.subarray(start,start+e.size);
 if(e.method===0)return bytes;
 if(e.method===8)return inflateRawSync(bytes);
 throw Error('Unsupported compression');
}
const catalog=JSON.parse(read('assets/catalog.json').toString('utf8'));
for(const key of ['clubs','players','countries','competitions','stages','members'])if(!Array.isArray(catalog[key])||!catalog[key].length)throw Error('Missing catalog '+key);
const cor=catalog.players.filter(p=>p.club===428);
for(const [name,rating,potential] of [['Hugo Souza',80,81],['Kaio César',80,76],['Memphis Depay',75,81],['Matheus Bidu',77,82]]){
 const p=cor.find(p=>p.name===name);
 if(!p||p.rating!==rating||p.potential!==potential)throw Error('Approved Corinthians rating missing: '+name);
}
const out=path.resolve('public/world');
rmSync(out,{recursive:true,force:true});
mkdirSync(path.join(out,'logos'),{recursive:true});
const logos=new Map();
for(const name of entries.keys()){
 const m=name.match(/^assets\/logos\/(\d+)\.(webp|png|jpg|jpeg)$/i);
 if(m&&!logos.has(m[1]))logos.set(m[1],name);
}
for(const club of catalog.clubs){
 const file=logos.get(String(club.logo));if(!file)continue;
 const base=path.basename(file);
 const destination=path.join(out,'logos',base);
 if(!existsSync(destination))writeFileSync(destination,read(file));
 club.logoPath='/world/logos/'+base;
}
writeFileSync(path.join(out,'catalog.json'),JSON.stringify(catalog));
console.log('Official world:',catalog.clubs.length,'clubs;',catalog.players.length,'players;',catalog.competitions.length,'competitions.');
