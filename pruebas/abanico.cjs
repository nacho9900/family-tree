// Prueba opcional con Node, Chrome y playwright-core. Desde el repositorio:
// node pruebas/abanico.cjs [ruta/al/index.html]
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');

async function test(browser){
 const file=process.argv[2]||path.join(__dirname,'../negro-caino/index.html');
 const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:2});
 const errors=[];
 page.on('pageerror',err=>errors.push(err.message));
 await page.route(/^https?:/,route=>route.abort());
 await page.goto(pathToFileURL(path.resolve(file)).href);
 const wait=()=>page.waitForFunction(()=>textureReady&&!restTimer&&!frameId);
 const state=()=>page.evaluate(()=>[offsetX,offsetY,fanZoom,$('panel').hidden,pointers.size]);
 const fit=async()=>{await page.locator('#fit').click();await wait()};
 await wait();
 const [x,y]=await page.evaluate(()=>{
  const box=chart.querySelector('circle.sector').getBoundingClientRect();
  return [Math.round(box.x+box.width/2),Math.round(box.y+box.height/2)];
 });
 const mouse=page.mouse;
 await mouse.move(x,y);
 await mouse.down();
 await mouse.move(x+85,y-43,{steps:12});
 // Una pausa sin soltar el botón debe conservar la capa en movimiento.
 await page.waitForTimeout(230);
 assert.deepEqual(await state(),[85,-43,1,true,1]);
 assert.ok(await page.evaluate(()=>viewport.classList.contains('fanCached')&&motion.style.transform!==surface.style.transform));
 await mouse.up();
 await wait();
 assert.deepEqual(await state(),[85,-43,1,true,0]);
 await mouse.click(x+85,y-43);
 assert.ok(await page.evaluate(()=>!$('panel').hidden&&chart.querySelector('[aria-pressed=true]').dataset.person===fanRoot));
 await fit();
 await mouse.move(x,y);
 await mouse.wheel(0,-120);
 await page.waitForFunction(()=>fanZoom>1);
 await wait();
 const zoom=(await state())[2];
 await mouse.down();
 await mouse.move(x+60,y+34,{steps:10});
 await mouse.up();
 await wait();
 assert.equal((await state())[2],zoom);
 assert.equal((await state())[3],false);
 await page.locator('#back').click();
 await fit();
 assert.deepEqual(await state(),[0,0,1,true,0]);
 // Una diagonal con inercia debe conservar ambos ejes y el mismo modo.
 await page.evaluate(()=>{
  for(const [deltaX,deltaY] of [[5,4],[3,7],[8,2],[6,8],[0,67]]){
   viewport.dispatchEvent(new WheelEvent('wheel',{deltaX,deltaY,cancelable:true,bubbles:true}));
  }
 });
 await wait();
 assert.deepEqual(await state(),[-22,-88,1,true,0]);
 await page.locator('#viewport').press('0');
 await wait();
 assert.deepEqual(await state(),[0,0,1,true,0]);
 await page.keyboard.press('Tab');
 assert.ok(await page.evaluate(()=>document.activeElement.matches('#chart g[data-person]')&&!!accent.querySelector('.focus')));
 await page.keyboard.press('Enter');
 assert.equal((await state())[3],false);
 assert.deepEqual(errors,[]);
 console.log('OK · arrastre, selección, rueda, trackpad y encuadre');
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{await test(browser)}finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
