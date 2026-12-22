import { Vista } from "@/components/madison/World"
import LastTrain from "@/components/madison/LastTrain"
import Flyover, { Leg } from "@/components/madison/Flyover"
import Eggs from "@/components/madison/Eggs"
import Coast from "@/components/madison/Coast"
import Hero from "@/components/madison/Hero"
import Trail from "@/components/madison/Trail"
import Work from "@/components/madison/Work"
import { Career, Skills, School } from "@/components/madison/Career"
import Projects, { Photos, Tools } from "@/components/madison/Playground"
import Contact from "@/components/madison/Contact"
import { resume } from "@/components/madison/stories"
import { ArrowUpRight } from "@/components/madison/icons"
import Image from "next/image"

export const metadata = { alternates: { canonical: "/" } }
export default function Home() {
  return (
    <main id="main">
      <Flyover />
      <Eggs />
      <Hero />
      <Leg to="work" skip="Skip to internships" />
      <div className="wide bodyWrap">
        <Work />
        <Trail who="badger" />
      </div>
      <div className="wide bodyWrap">
        <Career />
        <Trail who="squirrel" />
      </div>
      <div className="wide bodyWrap">
        <School />
        <Trail who="goose" />
      </div>
      <div className="wide bodyWrap">
        <Projects />
        <Trail who="robot" />
      </div>
      <Leg to="skills" skip="Skip to skills" />
      <div className="wide bodyWrap">
        <Skills />
        <Trail who="turkey" />
      </div>
      <Coast />
      <div className="wide bodyWrap">
        <section className="chapter" id="about">
          <div className="aboutGrid">
            <div>
              <Image
                src="/imgs/pfp2.png"
                width={96}
                height={96}
                alt="Connor Furby"
                className="portrait"
              />
              <h2>
                Hi, I’m Connor<span>.</span>
              </h2>
              <p>
                I grew up in Naperville, Illinois. I started out designing game
                levels and interfaces, then got curious about what happened
                behind the screen. That curiosity took me from a Java skyline to
                building software for schools and law firms.
              </p>
              <p>
                At UW–Madison, I’ve led a Software Development Club team and
                organized events for Sigma Phi Epsilon. I’ve also taught
                programming at CodeBytes Camp.
              </p>
              <a className="caseLink" href={resume}>
                Read my resume <ArrowUpRight />
              </a>
            </div>
            <Photos />
          </div>
          <Vista scene="terrace" />
        </section>
      </div>
      <div className="wide bodyWrap">
        <Tools />
        <Trail who="rabbit" />
      </div>
      <Leg to="contact" />
      <div className="wide bodyWrap">
        <Contact />
      </div>
      <LastTrain />
    </main>
  )
}
