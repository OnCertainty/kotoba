const rows = ['a あ i い u う e え o お','ka か ki き ku く ke け ko こ','sa さ shi し si し su す se せ so そ','ta た chi ち ti ち tsu つ tu つ te て to と','na な ni に nu ぬ ne ね no の','ha は hi ひ fu ふ hu ふ he へ ho ほ','ma ま mi み mu む me め mo も','ya や yu ゆ yo よ ra ら ri り ru る re れ ro ろ wa わ wo を','ga が gi ぎ gu ぐ ge げ go ご za ざ ji じ zi じ zu ず ze ぜ zo ぞ','da だ di ぢ du づ de で do ど ba ば bi び bu ぶ be べ bo ぼ pa ぱ pi ぴ pu ぷ pe ぺ po ぽ','kya きゃ kyu きゅ kyo きょ sha しゃ shu しゅ sho しょ sya しゃ syu しゅ syo しょ cha ちゃ chu ちゅ cho ちょ tya ちゃ tyu ちゅ tyo ちょ','nya にゃ nyu にゅ nyo にょ hya ひゃ hyu ひゅ hyo ひょ mya みゃ myu みゅ myo みょ rya りゃ ryu りゅ ryo りょ','gya ぎゃ gyu ぎゅ gyo ぎょ ja じゃ ju じゅ jo じょ bya びゃ byu びゅ byo びょ pya ぴゃ pyu ぴゅ pyo ぴょ','fa ふぁ fi ふぃ fe ふぇ fo ふぉ va ゔぁ vi ゔぃ vu ゔ ve ゔぇ vo ゔぉ','xa ぁ xi ぃ xu ぅ xe ぇ xo ぉ la ぁ li ぃ lu ぅ le ぇ lo ぉ xtsu っ ltsu っ xya ゃ xyu ゅ xyo ょ'];
const map = Object.fromEntries(rows.flatMap(row=>{const p=row.split(' '); return Array.from({length:p.length/2},(_,i)=>[p[i*2],p[i*2+1]]);}));
export function toKana(value, finalize=false){
 const s=value.toLowerCase(); let out='';
 for(let i=0;i<s.length;){
  const c=s[i];
  if(c==='n'){
   if(s[i+1]==="'"){out+='ん';i+=2;continue;}
   if(s[i+1]==='n'){out+='ん';i+= (i+2<s.length && /[aiueoy]/.test(s[i+2]))?1:2;continue;}
   if((s[i+1]&&!/[aiueoy]/.test(s[i+1]))||(!s[i+1]&&finalize)){out+='ん';i++;continue;}
  }
  if(c===s[i+1]&&/[bcdfghjklmpqrstvwxyz]/.test(c)){out+='っ';i++;continue;}
  let found=false;
  for(let len=4;len>=1;len--){const key=s.slice(i,i+len);if(key.length===len&&map[key]){out+=map[key];i+=len;found=true;break;}}
  if(!found){out+=c==='-'?'ー':c;i++;}
 }
 return out;
}
export const normalize=s=>s.normalize('NFKC').trim().replace(/\s/g,'').replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
export function matches(value,item){const v=normalize(value);return [item.answer,item.reading,...(item.aliases||[])].some(a=>normalize(a)===v);}
const extra={'はし':['橋','箸','端'],'あめ':['雨','飴'],'かみ':['紙','神','髪'],'きく':['聞く','聴く','菊'],'かえる':['帰る','変える','買える','蛙'],'あう':['会う','合う','遭う'],'みる':['見る','観る'],'のむ':['飲む','呑む']};
export function candidates(reading,data){return [...new Set([...(extra[reading]||[]),...data.filter(d=>d.reading===reading).map(d=>d.answer),...data.filter(d=>d.baseReading===reading).map(d=>d.base),reading])];}
