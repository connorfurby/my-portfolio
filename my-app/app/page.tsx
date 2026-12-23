import Flyover, { Leg } from "@/components/madison/Flyover"
import Boards from "@/components/madison/Boards"
import Links from "@/components/madison/Links"
import Panel from "@/components/madison/Panel"
import Interlude from "@/components/madison/Interlude"
import Credits from "@/components/madison/Credits"
import Explore from "@/components/madison/Explore"
import Eggs from "@/components/madison/Eggs"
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
      <Boards />
      <Eggs />
      <Explore />
      <Links />
      <Hero />
      <Leg to="work" />
      <Interlude
        title="Next ride: Langdon Street"
        line="My house, the hill, a garden, and last year’s dorm room."
      />
      <Leg to="skills" />
      <Interlude
        title="Last ride: out on the lake"
        line="It’s short, and somebody left a light on."
      />
      <Leg to="contact" />
      {/* Everything on the boards, in full. It opens over the city, or reads as
          a plain page when there is no city. */}
      <div className="plain">
        <Panel id="work" label="Internships">
          <div className="wide bodyWrap">
            <Work />
            <Trail who="badger" />
          </div>
        </Panel>
        <Panel id="experience" label="Experience">
          <div className="wide bodyWrap">
            <span id="leadership" />
            <Career />
            <Trail who="squirrel" />
          </div>
        </Panel>
        <Panel id="projects" label="Projects">
          <div className="wide bodyWrap">
            <Projects />
            <Trail who="robot" />
          </div>
        </Panel>
        <Panel id="education" label="Education">
          <div className="wide bodyWrap">
            <span id="honors" />
            <School />
            <Trail who="goose" />
          </div>
        </Panel>
        <Panel id="about" label="About me">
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
                    I grew up in Naperville, Illinois. I started out designing
                    game levels and interfaces, then got curious about what
                    happened behind the screen. That curiosity took me from a
                    Java skyline to building software for schools and law firms.
                  </p>
                  <p>
                    At UW–Madison I’m a junior and the president of Sigma Phi
                    Epsilon, where I live this year. I also lead a Software
                    Development Club team, and I’ve taught programming at
                    CodeBytes Camp.
                  </p>
                  <a className="caseLink" href={resume}>
                    Read my resume <ArrowUpRight />
                  </a>
                </div>
                <Photos />
              </div>
            </section>
          </div>
        </Panel>
        <Panel id="tools" label="Live tools">
          <div className="wide bodyWrap">
            <Tools />
            <Trail who="rabbit" />
          </div>
        </Panel>
        <Panel id="skills" label="Skills">
          <div className="wide bodyWrap">
            <Skills />
            <Trail who="turkey" />
          </div>
        </Panel>
        <Panel id="contact" label="Contact">
          <div className="wide bodyWrap">
            <Contact />
          </div>
        </Panel>
      </div>
      <Credits />
    </main>
  )
}
