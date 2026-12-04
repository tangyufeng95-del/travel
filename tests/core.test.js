import test from 'node:test';
import assert from 'node:assert/strict';
import {LocalTripRepository,MockAIService,moneyGroups,validateSchedule,validateTripForSave} from '../src/services.js';
import {seedTrips,demoPlaces} from '../src/data.js';

class MemoryStorage{data=new Map();getItem(k){return this.data.get(k)??null}setItem(k,v){this.data.set(k,String(v))}removeItem(k){this.data.delete(k)}}
globalThis.localStorage=new MemoryStorage();

test('公開價格只在金額、幣別與 HTTPS 來源齊備時列入各幣別加總',()=>{
  assert.deepEqual(moneyGroups([
    {priceAmount:1500,currency:'JPY',priceSourceUrl:'https://example.test/price'},
    {priceAmount:700,currency:'JPY',priceSourceUrl:null},
    {priceAmount:10,currency:'USD',priceSourceUrl:'http://example.test/price'},
    {priceAmount:null,currency:'TWD',priceSourceUrl:'https://example.test/price'}
  ]),{JPY:1500});
});

test('模擬 AI 排程涵蓋每日天數並驗證景點與 24 小時時間格式',async()=>{
  const trip={daysCount:3,pacePreference:'balanced'};
  const chosen=demoPlaces.slice(0,2);
  const result=await new MockAIService().schedule(trip,chosen);
  assert.equal(result.days.length,3);
  assert.ok(result.days.flatMap(d=>d.items).every(i=>i.startTime<i.endTime&&i.aiReason));
  assert.throws(()=>validateSchedule({days:[{dayNumber:1,items:[{placeName:'外部景點',startTime:'25:90',endTime:'26:00',aiReason:'x'}]},{dayNumber:2,items:[]},{dayNumber:3,items:[]}]},trip,chosen),/內容或時間格式不正確/);
});

test('個人行程儲存、讀取、更新與刪除可完成',async()=>{
  const storage=new MemoryStorage();globalThis.localStorage=storage;
  const repo=new LocalTripRepository();
  const trip={...structuredClone(seedTrips[0]),id:'trip-test',title:'測試行程'};
  const saved=await repo.save(trip);
  assert.equal((await repo.get('trip-test')).title,'測試行程');
  assert.ok(saved.updatedAt);
  await repo.save({...saved,title:'更新後行程'});
  assert.equal((await repo.get('trip-test')).title,'更新後行程');
  await repo.remove('trip-test');
  assert.equal(await repo.get('trip-test'),null);
});

test('儲存後健檢最多回傳五項提醒',async()=>{
  const result=await new MockAIService().review({items:[]});
  assert.ok(result.warnings.length<=5);
  assert.ok(result.warnings.some(x=>x.includes('路線')));
});

test('行程保存驗證限制 1–30 天並拒絕沒有 HTTPS 來源的價格',()=>{
  const valid={destination:'京都',daysCount:3,preferredTransport:'transit',items:[{placeName:'寺院',dayNumber:1,sortOrder:0,startTime:'09:00',endTime:'10:00',priceAmount:null}]};
  assert.equal(validateTripForSave(valid),true);
  assert.throws(()=>validateTripForSave({...valid,daysCount:31}),/行程設定無效/);
  assert.throws(()=>validateTripForSave({...valid,items:[{...valid.items[0],priceAmount:100,currency:'JPY',priceSourceUrl:'http://example.test'}]}),/價格需為非負數/);
});
