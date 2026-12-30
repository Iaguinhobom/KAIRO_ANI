import { Router, type Request, type Response } from 'express';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import type { Archiver } from 'archiver';
const require=createRequire(import.meta.url);
const archiverPkg=require('archiver') as {ZipArchive?:new(options?:{zlib?:{level?:number}})=>Archiver};
export const exportRouter=Router();
const EXCLUDED_DIRS=new Set(['node_modules','dist','.git','.playwright-cli','.aistudio','tmp']);
const EXCLUDED_FILES=new Set(['.env','.env.local','.env.production','server.js']);
function walkProjectFiles(baseDir:string,currentDir:string,files:string[]=[]):string[]{const entries=fs.readdirSync(currentDir,{withFileTypes:true});for(const entry of entries){if(entry.name.startsWith('.env')&&entry.name!=='.env.example')continue;const fullPath=path.resolve(currentDir,entry.name);if(!fullPath.startsWith(baseDir+path.sep))continue;if(entry.isDirectory()){if(EXCLUDED_DIRS.has(entry.name))continue;walkProjectFiles(baseDir,fullPath,files);}else if(entry.isFile()){if(EXCLUDED_FILES.has(entry.name)||entry.name.endsWith('.log')||entry.name.endsWith('.zip'))continue;files.push(fullPath);}}return files;}
/** Download ZIP do projeto sem incluir segredos, node_modules ou artefatos temporários. */
exportRouter.get('/download',(_req:Request,res:Response)=>{
 const projectRoot=path.resolve(process.cwd());if(!archiverPkg.ZipArchive){res.status(500).json({error:'ZipArchive não disponível no servidor.'});return;}let archive:Archiver;try{archive=new archiverPkg.ZipArchive({zlib:{level:6}});}catch(err){console.error('[export/download] init error:',err instanceof Error?err.message:'unknown');res.status(500).json({error:'Falha ao inicializar compactador ZIP.'});return;}
 res.setHeader('Content-Type','application/zip');res.setHeader('Content-Disposition','attachment; filename="kairo-ani-source.zip"');res.setHeader('Cache-Control','no-store');archive.on('error',(err:Error)=>{console.error('[export/download] archive error:',err.message);if(!res.headersSent)res.status(500).json({error:'Falha ao gerar o arquivo ZIP do projeto.'});else res.end();});archive.pipe(res);
 try{for(const filePath of walkProjectFiles(projectRoot,projectRoot)){const relativeName=path.relative(projectRoot,filePath).replace(/\\/g,'/');if(relativeName.startsWith('public/assets/aistudio/'))continue;archive.file(filePath,{name:`KAIRO_ANI/${relativeName}`});}void archive.finalize();}catch(err){console.error('[export/download] walk error:',err instanceof Error?err.message:'unknown');if(!res.headersSent)res.status(500).json({error:'Não foi possível preparar o pacote de download.'});}
});
