import {cookies} from 'next/headers';
import {Nav} from '@/components/nav';
import Vendor from '@/components/vendor';
import VendorLogin from '@/components/vendor-login';
import {VENDOR_COOKIE,pinConfigured,validToken} from '@/lib/vendor-auth';
export const dynamic = 'force-dynamic';
export default async function VendorPage() {
  const authed = validToken((await cookies()).get(VENDOR_COOKIE)?.value);
  return <div className="kitchen"><Nav vendor/>{authed?<Vendor/>:<VendorLogin configured={pinConfigured()}/>}</div>;
}
