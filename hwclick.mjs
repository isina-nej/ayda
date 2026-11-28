import { chromium } from 'playwright-core'
import fs from 'fs'
const mocks = JSON.parse(fs.readFileSync('hwmock.json','utf8'))
const b = await chromium.launch({ channel:'chrome', headless:true })
const ctx = await b.newContext({ viewport:{width:1280,height:860}, locale:'fa-IR' })
await ctx.addInitScript(()=>{localStorage.setItem('accessToken','t');localStorage.setItem('userData',JSON.stringify({id:1,fullName:'مدیر',roles:['admin'],ability:[{action:'manage',subject:'all'}]}))})
await ctx.route('https://fe-api.hexorix.net/**', r=>{
  const u=new URL(r.request().url()).pathname
  if(r.request().method()!=='GET') return r.fulfill({json:{success:true,message:'ok'}})
  for(const k of Object.keys(mocks)) if(u===k) return r.fulfill({json:mocks[k]})
  return r.fulfill({json:[]})
})
const p = await ctx.newPage()
await p.goto('http://127.0.0.1:5199/schedules',{waitUntil:'networkidle'}).catch(()=>{})
await p.waitForTimeout(2500)
// click the event in the calendar
await p.locator('.fc-event, .fc-daygrid-event, .fc-list-event').first().click({timeout:8000}).catch(e=>console.log('event click:',e.message.split('\n')[0]))
await p.waitForTimeout(1200)
await p.screenshot({path:'../audit/sess_details.png'})
// switch to homework tab
await p.locator('.modal .nav-pills >> text=تکالیف').first().click({timeout:5000}).catch(e=>console.log('tab click:',e.message.split('\n')[0]))
await p.waitForTimeout(1200)
await p.screenshot({path:'../audit/sess_homework.png'})
// open add form
await p.locator('.modal >> text=تعریف تکلیف').first().click({timeout:5000}).catch(e=>console.log('add click:',e.message.split('\n')[0]))
await p.waitForTimeout(800)
await p.screenshot({path:'../audit/sess_hw_add.png'})
console.log('done')
await b.close()
