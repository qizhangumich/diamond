import '../globals.css'
import { fontVars } from '../fonts'
import { site } from '@/config/site'

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fontVars}>
      <head>
        <link rel="icon" href={`${site.basePath}/favicon.svg`} />
      </head>
      <body className="min-h-screen">{children}</body>
    </html>
  )
}
