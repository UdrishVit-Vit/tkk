import fs from 'node:fs';
import assert from 'node:assert/strict';
import { DND55E_BACKGROUNDS as backgrounds } from '../app/data/dnd55e/backgrounds.js';
import { DND55E_FEATS as feats } from '../app/data/dnd55e/feats.js';
import { FEATS_5E as legacy } from '../app/data/feats5e.js';
import { ENOA_AUTHORED_FEATS_2014_V4 as authored2014 } from '../app/data/enoa-authored-feats-v4.js';
const root='reports/enoa-backgrounds/batch-02/';
// These author-approved publications supersede the V4 assignment snapshot.
const publishedRevisions = new Map(['baraskus-foot', 'steppe-tiger'].map(id => [
 id,
 JSON.parse(fs.readFileSync(`proposals/enoa-backgrounds/${id}/proposal.json`, 'utf8'))
]));
const beforeText=fs.readFileSync(root+'backgrounds.js.before','utf8').replace(/\r\n/g,'\n');
const marker='export const DND55E_BACKGROUNDS = ';
const start=beforeText.indexOf(marker);
const end=beforeText.indexOf('\n\nexport const DND55E_BACKGROUND_FEATS',start+marker.length);
assert.ok(start>=0&&end>=0,'Background snapshot exports are missing');
const before=JSON.parse(beforeText.slice(start+marker.length,end).trim());
const reviewedBackgrounds=backgrounds.filter(b=>before.some(old=>old.id===b.id));
// Author requested these complete revisions after the V4 assignment snapshot.
const revised=new Map(['great-game-player','cradle-born','spiral-runner'].map(id=>{
 const folder=id==='spiral-runner'?'spiral-runner-yondani':id;
 const b=JSON.parse(fs.readFileSync(`proposals/enoa-backgrounds/${folder}/proposal.json`,'utf8')).background;
 return [id,{glossary:[],ties:[],...b,equipment:{...b.equipment,items:b.equipment.items.map(x=>({...x,label:x.title,note:x.note??''}))}}];
}));
for (const [id, publication] of publishedRevisions) revised.set(id, publication.background);
assert.deepEqual(reviewedBackgrounds.map(b=>b.id),before.filter(b=>!['lifestone-wright','knot-scribe','sarban-drover'].includes(b.id)).map(b=>b.id));
for(const b of reviewedBackgrounds){
 const old=before.find(x=>x.id===b.id);
 const withoutFeat=({feat,...rest})=>rest;
 assert.deepEqual(withoutFeat(b),withoutFeat(revised.get(b.id)||old),b.id+': background differs from its approved revision or historical snapshot');
 const f=feats.find(f=>f.id===b.feat.id);
 assert.equal(f.category,'origin');assert.equal(f.source,'TVV');assert.equal(f.status,'Approved');
 assert.equal(f.title,b.feat.title);assert.deepEqual(f.relatedBackgrounds,[b.id]);assert.deepEqual(f.abilities,[]);
 const f14=authored2014.find(f=>f.relatedBackgrounds.includes(b.id));assert(f14,b.id+': missing 2014');
 const publication = publishedRevisions.get(b.id);
 if (publication) {
  assert.deepEqual(f, publication.origin2024);
  assert.deepEqual(f14, publication.feat2014);
  assert.deepEqual(legacy.find(feat => feat.id === publication.feat2014.id), publication.feat2014);
  continue;
 }
 assert(f14.benefits.some(x=>x.includes('Максимум — 20')));
 assert(f14.intro.includes('Предыстория 2014 не выдаёт её автоматически'));
 if(['nagbo','norbu'].includes(b.id))assert.equal(f14.requirement,'Вирморожденные');
}
for(const catalogue of [feats,legacy])assert.equal(new Set(catalogue.map(f=>f.id)).size,catalogue.length);
assert.equal(authored2014.length,53);assert.equal(new Set(backgrounds.map(b=>b.feat.id)).size,54);
assert.ok(!legacy.some(f=>f.id==='enoa-lifestone-wright-feat-2014'));
assert.ok(!feats.some(f=>f.id==='enoa-lifestone-wright-origin'));
const oldLegacy=await import('data:text/javascript;base64,'+Buffer.from(fs.readFileSync(root+'feats5e.js.before','utf8')).toString('base64'));
for(const f of oldLegacy.FEATS_5E)assert.deepEqual(legacy.find(x=>x.id===f.id),f,'Existing 2014 feat changed');
const result={status:'PASS',date:'2026-10-31',originAssignments:backgrounds.length,uniqueOriginFeats:new Set(backgrounds.map(b=>b.feat.id)).size,legacyBackgroundsReviewed:reviewedBackgrounds.length,authored2014Feats:authored2014.length,feats2024:feats.length,feats2014:legacy.length,old2014FeatsPreserved:oldLegacy.FEATS_5E.length,backgroundRulesOtherThanFeat:'unchanged except author-approved revisions',revisedBackgrounds:[...revised.keys()],remoteDeployment:false};
fs.writeFileSync('reports/enoa-backgrounds/house-of-knots-publication/legacy-preservation.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
