import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {SearchIndex} from '../search/index.js';

test('FTS5 index backfills resources and ranks source-linked records',()=>{
  const db=new DatabaseSync(':memory:');
  db.exec(`CREATE TABLE resources(
    id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT NOT NULL,url TEXT NOT NULL UNIQUE,
    description TEXT NOT NULL,category TEXT NOT NULL,tags TEXT NOT NULL DEFAULT '',
    source TEXT NOT NULL DEFAULT 'editorial',approved_at TEXT NOT NULL DEFAULT (datetime('now'))
  );`);
  db.prepare('INSERT INTO resources(name,url,description,category,tags,source) VALUES(?,?,?,?,?,?)')
    .run('Agent Search Toolkit','https://example.org/agent-search','Semantic search infrastructure for AI agents and retrieval workflows.','Agent Infrastructure','agents,search,retrieval','editorial');
  db.prepare('INSERT INTO resources(name,url,description,category,tags,source) VALUES(?,?,?,?,?,?)')
    .run('Ethereum','https://ethereum.org/','Public blockchain documentation and developer ecosystem.','Protocols','blockchain,developers','editorial');

  const index=new SearchIndex(db);
  const results=index.search('agent retrieval');
  assert.equal(results.length,1);
  assert.equal(results[0].title,'Agent Search Toolkit');
  assert.equal(results[0].retrieval.method,'fts5_bm25');
  assert.equal(results[0].evidenceStatus,'editorial_seed');
  assert.equal(index.stats().documents,2);
  assert.deepEqual(index.search('!!!'),[]);
  const restartedIndex=new SearchIndex(db);
  assert.equal(restartedIndex.search('agent retrieval').length,1);

  db.prepare('INSERT INTO resources(name,url,description,category,tags,source) VALUES(?,?,?,?,?,?)')
    .run('Community Agent Directory','https://example.org/community-agents','A community reviewed directory for useful AI agents.','Agent Infrastructure','community,agents','community');
  const added=index.search('community directory');
  assert.equal(added.length,1);
  assert.equal(added[0].evidenceStatus,'human_reviewed_listing');

  const filtered=index.search('developer', {category:'Protocols'});
  assert.equal(filtered.length,1);
  assert.equal(filtered[0].title,'Ethereum');
  db.close();
});

test('POST /api/v1/search exposes the lexical baseline without breaking the existing app',async t=>{
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'seekmesh-search-'));
  const port=36000+Math.floor(Math.random()*15000);
  const base=`http://127.0.0.1:${port}`;
  const proc=spawn(process.execPath,['server.js'],{
    cwd:path.resolve(import.meta.dirname,'..'),
    env:{...process.env,PORT:String(port),DATA_DIR:temp,ADMIN_KEY:'search-test-admin',AUTONOMY_ENABLED:'false',REALM_OS_ENABLED:'false',PUBLIC_URL:base},
    stdio:'ignore'
  });
  t.after(()=>{proc.kill();fs.rmSync(temp,{recursive:true,force:true});});
  let ready=false;
  for(let i=0;i<80;i++){
    try{const r=await fetch(base+'/api/health');if(r.ok){ready=true;break;}}catch{}
    await new Promise(resolve=>setTimeout(resolve,100));
  }
  assert.equal(ready,true,'server must start');
  const response=await fetch(base+'/api/v1/search',{
    method:'POST',headers:{'content-type':'application/json'},
    body:JSON.stringify({query:'MCP registry',limit:5})
  });
  assert.equal(response.status,200);
  const data=await response.json();
  assert.equal(data.schema,'seekmesh.search.v1');
  assert.ok(data.results.some(x=>x.title==='MCP Registry'));
  assert.equal(data.index.index,'sqlite_fts5');
  assert.equal(data.index.semanticEnabled,false);
  assert.match(data.disclaimer,/Semantic\/vector retrieval/);

  const invalid=await fetch(base+'/api/v1/search',{
    method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({query:'   '})
  });
  assert.equal(invalid.status,422);

  const legacy=await fetch(base+'/api/resources?q=MCP');
  assert.equal(legacy.status,200);
  const old=await legacy.json();
  assert.ok(old.resources.some(x=>x.name==='MCP Registry'));
});
