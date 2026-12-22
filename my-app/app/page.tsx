import { Vista } from "@/components/madison/World"
import LastTrain from "@/components/madison/LastTrain"
import Flyover, { Leg } from "@/components/madison/Flyover"
import Coast from "@/components/madison/Coast"
import Hero from "@/components/madison/Hero"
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
      <Hero />
      <Leg to="work" skip="Skip to internships" />
      <div className="wide bodyWrap">
        <Work />
      </div>
      <div className="wide bodyWrap">
        <Career />
      </div>
      <div className="wide bodyWrap">
        <School />
      </div>
      <div className="wide bodyWrap">
        <Projects />
      </div>
      <Leg to="skills" skip="Skip to skills" />
      <div className="wide bodyWrap">
        <Skills />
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
      </div>
      <Leg to="contact" />
      <div className="wide bodyWrap">
        <Contact />
      </div>
      <LastTrain />
    </main>
  )
}
