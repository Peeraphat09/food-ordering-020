import {Nav} from '@/components/nav';
import Tracker from '@/components/tracker';
export default async function OrderPage({params}:{params:Promise<{code:string}>}) {
  const {code}=await params;
  return <><Nav/><Tracker key={code} code={code}/></>;
}
