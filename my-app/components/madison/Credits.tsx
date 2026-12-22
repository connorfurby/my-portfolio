import { ArrowUp } from "./icons"
export default function Credits() {
  return (
    <footer className="wide credits">
      <div className="end">
        <a href="https://github.com/connorfurby">GitHub ↗</a>
        <a href="https://www.linkedin.com/in/connorfurby/">LinkedIn ↗</a>
        <a href="https://www.openstreetmap.org/copyright">
          Map © OpenStreetMap contributors
        </a>
        <a href="https://open-meteo.com/">Weather by Open-Meteo</a>
        <a href="https://github.com/remvze/moodist">
          City sounds from Moodist
        </a>
        <a href="#home">
          Back to top <ArrowUp size={16} />
        </a>
      </div>
    </footer>
  )
}
