import type { Metadata } from 'next';
import { Kanit, Prompt } from 'next/font/google';
import './globals.css';
const heading = Kanit({weight:['500','600','700'],subsets:['thai','latin'],variable:'--font-kanit',display:'swap'});
const body = Prompt({weight:['400','500','600'],subsets:['thai','latin'],variable:'--font-prompt',display:'swap'});
export const metadata:Metadata = {title:'ครัวป้าศรีหน้ามอ 020',description:'สั่งอาหารหน้ามอและเช็กคิวได้จากมือถือ'};
export default function Layout({children}:{children:React.ReactNode}) {
  return <html lang="th" className={`${heading.variable} ${body.variable}`}><body>{children}</body></html>;
}
