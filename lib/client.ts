"use client";
import {useEffect,useState} from 'react';
export const latestKey = 'food020.latestOrder';
export async function request<T>(url:string,init?:RequestInit):Promise<T> {
  const r = await fetch(url,{...init,cache:'no-store'});
  const data = await r.json().catch(()=>null);
  if (!r.ok || data === null) throw Object.assign(Error(data?.error ?? 'โหลดข้อมูลไม่สำเร็จ'),{status:r.status});
  return data;
}
export function usePoll<T>(url:string,revision=0) {
  const [data,setData] = useState<T>();
  const [error,setError] = useState('');
  useEffect(()=>{
    const controller = new AbortController();
    let timer:ReturnType<typeof setTimeout>;
    async function load() {
      try {
        const value = await request<T>(url,{signal:controller.signal});
        if (!controller.signal.aborted) { setData(value); setError(''); }
      } catch (e) {
        if (!controller.signal.aborted) setError((e as Error).message);
      } finally {
        if (!controller.signal.aborted) timer=setTimeout(load,4000);
      }
    }
    void load();
    return ()=>{controller.abort();clearTimeout(timer);};
  },[url,revision]);
  return {data,error};
}
