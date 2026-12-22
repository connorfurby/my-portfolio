"use client"
import { ChapterTitle } from "./Sprite"
import { Rink } from "./Stages"
import { useState } from "react"
import { motion, AnimatePresence, useReducedMotion } from "framer-motion"
import Encore from "./Encore"
import { ArrowUpRight, ArrowUp, Copy, Check, Mail } from "./icons"
export default function Contact() {
  const [compose, open] = useState(false),
    [feedback, status] = useState(""),
    reduce = useReducedMotion()
  return (
    <footer id="contact" className="chapter">
      <ChapterTitle title="Let’s talk" tile="mail" />
      <Rink />
      <p className="roleIntro">
        I’m looking for software engineering internships and collaborators. I’m
        especially interested in building full-stack products and applying AI to
        everyday work.
      </p>
      <div className="contactRow">
        <a className="address" href="mailto:cfurby@wisc.edu">
          cfurby@wisc.edu <ArrowUpRight />
        </a>
        <button
          aria-label="Copy email address"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText("cfurby@wisc.edu")
              status("Copied")
            } catch {
              status("Select the email address to copy it.")
            }
            setTimeout(() => status(""), 3000)
          }}
        >
          {feedback === "Copied" ? <Check /> : <Copy />}
        </button>
        <span role="status">{feedback}</span>
      </div>
      <button
        onClick={() => open(!compose)}
        aria-expanded={compose}
        className="textControl"
      >
        <Mail />
        {compose ? "Close draft" : "Write a message"}
      </button>
      <AnimatePresence>
        {compose && (
          <motion.form
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.3 }}
            onSubmit={(e) => {
              e.preventDefault()
              const data = new FormData(e.currentTarget)
              location.href =
                "mailto:cfurby@wisc.edu?subject=" +
                encodeURIComponent(
                  "Portfolio inquiry from " + data.get("name"),
                ) +
                "&body=" +
                encodeURIComponent(
                  [
                    data.get("message"),
                    "",
                    data.get("name"),
                    data.get("organization"),
                    data.get("email"),
                  ].join("\n"),
                )
            }}
          >
            <label>
              Name
              <input required autoComplete="name" name="name" />
            </label>
            <label>
              Email
              <input required autoComplete="email" type="email" name="email" />
            </label>
            <label>
              Organization (optional)
              <input name="organization" autoComplete="organization" />
            </label>
            <label>
              Message
              <textarea name="message" required rows={4} />
            </label>
            <button className="primary">
              Open email draft <ArrowUpRight />
            </button>
          </motion.form>
        )}
      </AnimatePresence>
      <Encore title="One more ride" />
      <div className="end">
        <a href="https://github.com/connorfurby">GitHub ↗</a>
        <a href="https://www.linkedin.com/in/connorfurby/">LinkedIn ↗</a>
        <a href="https://www.openstreetmap.org/copyright">
          Map © OpenStreetMap contributors
        </a>
        <a href="https://open-meteo.com/">Weather by Open-Meteo</a>
        <a href="#home">
          Back to top <ArrowUp size={16} />
        </a>
      </div>
    </footer>
  )
}
