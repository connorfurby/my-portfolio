import { Vista } from "@/components/madison/World"
import { notFound } from "next/navigation"
import { ArrowLeft, ArrowRight } from "@/components/madison/icons"
import { stories } from "@/components/madison/stories"
import Demo from "@/components/madison/Demo"
export const generateStaticParams = () => stories.map(({ slug }) => ({ slug }))
type Props = { params: { slug: string } }
export function generateMetadata({ params }: Props) {
  const s = stories.find((s) => s.slug === params.slug)
  return {
    title: s?.name,
    description: s?.intro,
    alternates: { canonical: "/work/" + params.slug },
  }
}
export default function CaseStudy({ params }: Props) {
  const i = stories.findIndex((s) => s.slug === params.slug)
  if (i === -1) notFound()
  const s = stories[i],
    next = stories[(i + 1) % stories.length]
  return (
    <main className={"case wide f" + i} id="main">
      <a className="inlineLink" href={i === 2 ? "/#projects" : "/#work"}>
        <ArrowLeft size={18} /> {i === 2 ? "All projects" : "All internships"}
      </a>
      <div className="micro">
        <span style={{ display: "inline-block", viewTransitionName: s.slug }}>
          {s.name}
        </span>{" "}
        / {s.category}
      </div>
      <h1>
        {s.title}
        <span>.</span>
      </h1>
      <p>
        {s.role} · {s.date}
      </p>
      <div className="stack">
        {s.stack.map((t) => (
          <span key={t}>{t}</span>
        ))}
      </div>
      <article>
        <h2>The problem</h2>
        <p>{s.problem}</p>
        <h2>What I built</h2>
        <p>{s.build}</p>
      </article>
      <Vista scene={i === 0 ? "state" : i === 1 ? "observatory" : "carillon"} />
      <Demo project={i} />
      <article>
        <h2>Design tradeoff</h2>
        <p>{s.trade}</p>
        <h2>Outcome</h2>
        <p>{s.result}</p>
      </article>
      <a href={"/work/" + next.slug} className="nextCase">
        Next / {next.name}
        <ArrowRight />
      </a>
    </main>
  )
}
