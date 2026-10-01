import test from 'node:test';
import assert from 'node:assert/strict';
import {toKana,candidates,matches,normalize} from '../src/engine.js';
import {data} from '../src/data.js';
test('every sample romanization matches reading',()=>{for(const d of data)assert.equal(toKana(d.romaji,true),d.reading,d.id);});
test('nasal, doubled consonants and contracted sounds',()=>{for(const [a,b] of [['konnichiha','こんにちは'],['konnichiwa','こんにちわ'],['shinbun','しんぶん'],["kan'i",'かんい'],['kitte','きって'],['gakkou','がっこう'],['ryokou','りょこう'],['nn','ん'],['pan','ぱん']])assert.equal(toKana(a,true),b);assert.equal(toKana('n'),'n');});
test('candidate alternatives',()=>{assert.deepEqual(candidates('はし',data),['橋','箸','端','はし']);assert.ok(candidates('のみます',data).includes('飲みます'));});
test('answers allow kana and kanji but reject incorrect conjugation',()=>{assert.ok(matches('飲みます',data[0]));assert.ok(matches('のみます',data[0]));assert.ok(matches('ノミマス',data[0]));assert.equal(matches('飲む',data[0]),false);assert.equal(normalize(' のみます '),'のみます');});
test('unique IDs and complete fields',()=>{assert.equal(new Set(data.map(d=>d.id)).size,data.length);for(const d of data)for(const v of Object.values(d))assert.ok(v);});
