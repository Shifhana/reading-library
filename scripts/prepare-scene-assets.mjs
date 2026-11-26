import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import ts from 'typescript'
import { readFile, writeFile, mkdir } from 'node:fs/promises'

const server = await createServer({server:{host:'127.0.0.1',port:5197}})
await server.listen()
const browser = await chromium.launch({channel:'chrome'})
try {
  const page = await browser.newPage({viewport:{width:1280,height:720}})
  await page.goto('http://127.0.0.1:5197/', {waitUntil:'networkidle'})
  const assets = ['reading-garden-complete-neutral-v22','reading-garden-clean-plate-v23','reading-garden-microcement-v24','shelf-reference-object-v1','reading-garden-soft-right-trees-v2','right-edge-vines-v2','reading-breeze/fine-lattice-v2','foliage-shadow-v2']
  for (const name of assets) {
    const encoded = await page.evaluate(async name => {
      const image = new Image()
      image.src = '/src/assets/'+name+'.png'
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width=image.naturalWidth; canvas.height=image.naturalHeight
      canvas.getContext('2d').drawImage(image,0,0)
      return canvas.toDataURL('image/webp',.96).split(',')[1]
    }, name)
    await writeFile('src/assets/'+name+'.webp', Buffer.from(encoded,'base64'))
  }
  const geometry = ts.transpileModule((await readFile('src/environment/solarGeometry.ts','utf8')).replace(/^import .*$/gm,'').replaceAll('export ',''),{compilerOptions:{target:ts.ScriptTarget.ES2023}}).outputText
  const source = ts.transpileModule((await readFile('scripts/sunlight-source.ts','utf8')).replace(/^import .*$/gm,'').replaceAll('export ',''),{compilerOptions:{target:ts.ScriptTarget.ES2023}}).outputText
  const masks = await page.evaluate(async ({geometry,source}) => {
    return await new Function('return (async () => {'+geometry+source+`;
      const foliageUrl="/src/assets/foliage-shadow-v2.png";
      await loadFoliage();
      const masks=[];
      for (const time of ["morning","afternoon","evening"]) {
        for (const surface of ["wall","floor","ledge"]) {
          for (const shadow of [false,true]) masks.push({name:time+"-"+surface+"-"+shadow,url:illumination(time,surface,true,shadow)});
        }
      }
      return masks;
    })()` )()
  },{geometry,source})
  await mkdir('src/assets/sunlight',{recursive:true})
  for (const mask of masks) await writeFile('src/assets/sunlight/'+mask.name+'.png',Buffer.from(mask.url.split(',')[1],'base64'))
} finally {await browser.close(); await server.close()}
