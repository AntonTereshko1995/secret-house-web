interface SectionHeadingProps {
  title: string
  text?: string
}

function SectionHeading({ title, text }: SectionHeadingProps) {
  return (
    <div className="mb-8 sm:mb-12 max-w-2xl">
      <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl leading-none text-stone-100">{title}</h2>
      {text && <p className="mt-3 text-base text-stone-400 leading-relaxed">{text}</p>}
    </div>
  )
}

export default SectionHeading
