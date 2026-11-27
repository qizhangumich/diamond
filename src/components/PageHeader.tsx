export function PageHeader({ eyebrow, title, lead, children }: { eyebrow?: string; title: string; lead?: string; children?: React.ReactNode }) {
  return (
    <section className="border-b border-line bg-gradient-to-b from-pearl/70 to-ivory">
      <div className="container-lux py-12 md:py-16">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="mt-3 max-w-3xl font-serif text-4xl leading-[1.1] md:text-5xl">{title}</h1>
        {lead && <p className="mt-4 max-w-2xl text-base leading-relaxed text-graphite md:text-lg">{lead}</p>}
        {children}
      </div>
    </section>
  )
}
