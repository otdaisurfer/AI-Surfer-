// Parse all application TypeScript/JavaScript sources, including files that
// are not currently imported by Vite. Fail closed on syntax diagnostics.
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

function files(dir) {
  return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e => {
    const p=path.join(dir,e.name);
    return e.isDirectory() ? files(p) : /\.(?:[cm]?[jt]s|[jt]sx)$/.test(p) ? [p] : [];
  });
}
let failed=0;
const sources=[...files('src'),...files('supabase/functions'),...files('functions')];
for(const file of sources) {
  const source=ts.createSourceFile(file,fs.readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true);
  for(const diagnostic of source.parseDiagnostics) {
    const {line,character}=source.getLineAndCharacterOfPosition(diagnostic.start??0);
    console.error(file+':'+(line+1)+':'+(character+1)+' '+ts.flattenDiagnosticMessageText(diagnostic.messageText,'\n'));
    failed++;
  }
}
console.log(sources.length+' source files parsed; '+failed+' syntax diagnostics');
if(failed) process.exitCode=1;
