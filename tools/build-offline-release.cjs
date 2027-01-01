/* Published Pages is the root. Include every existing runtime art, legacy
 * full-detail option, and recording/fallback; keep the superseded unreferenced
 * nightingale.glb and source cover.png in the repo, but out of downloads. */
'use strict';
const path=require('node:path'),{spawnSync}=require('node:child_process');
const site=path.resolve(__dirname,'..');
const run=spawnSync(process.execPath,[path.join(__dirname,'generate-offline-manifest.cjs'),site,'clockwork-nightingale','index.html','engine.js','story.js','story.css','hub.config.json','favicon.svg','cover.webp','CREDITS.txt','LICENSE','art','packs','stills','nightingale-lite-v2.glb','nightingale-quick.v1.glb','nightingale-song.flac','nightingale-song.wav'],{stdio:'inherit'});
if(run.error)throw run.error;
process.exitCode=run.status??1;
