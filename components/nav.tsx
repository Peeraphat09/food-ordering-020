import Link from 'next/link';
import {ChefHat, Utensils} from 'lucide-react';
export function Nav({vendor=false}:{vendor?:boolean}) {
  return <header className="site-header"><div className="wrap nav-row"><Link className="brand" href="/"><span className="brand-icon"><ChefHat size={22}/></span><span>ครัวป้าศรีหน้ามอ <small>020</small></span></Link>
  <nav aria-label="สลับหน้าจอ"><Link href="/" aria-current={!vendor?'page':undefined}><Utensils size={16}/> สั่งอาหาร</Link><Link href="/vendor" aria-current={vendor?'page':undefined}><ChefHat size={17}/> หน้าจอครัว</Link></nav></div></header>;
}
