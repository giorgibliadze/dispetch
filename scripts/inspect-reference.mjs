import {chromium} from '@playwright/test';
import fs from 'node:fs/promises';
const browser=await chromium.launch();const page=await browser.newPage();await page.goto('https://autoload-ge.affablefoxglove64.chatgpt.site');await page.waitForSelector('.load');const inventory=[];
for(const width of [1440,1280,1024,768,390]){await page.setViewportSize({width,height:1000});await page.screenshot({path:`docs/screenshots/reference-${width}.png`,fullPage:true,animations:"disabled"});}
await page.setViewportSize({width:1440,height:1000});
for(const role of ['customer','driver','admin','terminal']){await page.locator(`[data-role="${role}"]`).click();const views=await page.locator('[data-view]').evaluateAll(es=>es.map(e=>({id:e.dataset.view,label:e.textContent})));for(const view of views){await page.locator(`[data-view="${view.id}"]`).click();inventory.push({role,...view,heading:await page.locator('#heading').innerText(),buttons:await page.locator('main button:visible').allTextContents()});await page.screenshot({path:`docs/screenshots/${role}-${view.id.replace(':','-')}.png`,fullPage:true,animations:"disabled"});}}
await fs.writeFile('docs/reference/browser-inventory.json',JSON.stringify(inventory,null,2));await browser.close();
